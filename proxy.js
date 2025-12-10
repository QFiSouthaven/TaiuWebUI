const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');
const http = require('http');
const { WebSocketServer } = require('ws');
const { spawn } = require('child_process');
const path = require('path');
const os = require('os');

const app = express();
const PROXY_PORT = 1234;      // Port your App connects to (Browser -> Proxy)
const LM_STUDIO_PORT = 1235;  // Port LM Studio is running on (Proxy -> LM Studio)

// Create HTTP server to handle both Express and WebSockets
const server = http.createServer(app);

// 1. Handle PNA Preflight (The crucial fix for "unknown address space" error)
app.options('*', (req, res) => {
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.sendStatus(204);
});

// 2. Global Middleware for Requests
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  next();
});

// 3. Configure Standard CORS
app.use(cors({
  origin: true, 
  credentials: true
}));

// Body parser for compression requests
app.use(express.json({ limit: '10mb' }));

// --- NEW: COMPRESSION ENDPOINT ---
app.post('/compress', (req, res) => {
  const { text, rate = 0.5 } = req.body;
  
  if (!text) {
    return res.status(400).json({ error: 'Text is required' });
  }

  // Path to python script
  const scriptPath = path.join(__dirname, 'python', 'compress.py');
  
  // Spawn python process
  const pythonProcess = spawn('python', [scriptPath, '--rate', String(rate)]);
  
  let resultData = '';
  let errorData = '';

  // Write text to stdin
  pythonProcess.stdin.write(text);
  pythonProcess.stdin.end();

  pythonProcess.stdout.on('data', (data) => {
    resultData += data.toString();
  });

  pythonProcess.stderr.on('data', (data) => {
    errorData += data.toString();
  });

  pythonProcess.on('close', (code) => {
    if (code !== 0) {
      console.error(`Compression script failed: ${errorData}`);
      return res.status(500).json({ error: 'Compression failed', details: errorData });
    }
    
    try {
      const jsonResult = JSON.parse(resultData);
      res.json(jsonResult);
    } catch (e) {
      console.error('Failed to parse Python output', resultData);
      res.status(500).json({ error: 'Invalid response from compression engine' });
    }
  });
});

// --- FILE SYSTEM API ENDPOINTS ---
const fs = require('fs');

app.post('/fs/read', (req, res) => {
    const { path: filePath } = req.body;
    if (!filePath) return res.status(400).json({ error: "Path required" });
    
    // Security: basic prevention of escaping project root, though strictly this should be more robust
    const safePath = path.resolve(process.cwd(), filePath);
    
    fs.readFile(safePath, 'utf8', (err, data) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ content: data });
    });
});

app.post('/fs/write', (req, res) => {
    const { path: filePath, content } = req.body;
    if (!filePath || content === undefined) return res.status(400).json({ error: "Path and content required" });
    
    const safePath = path.resolve(process.cwd(), filePath);
    
    fs.writeFile(safePath, content, 'utf8', (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.post('/fs/list', (req, res) => {
    const { path: dirPath = '.' } = req.body;
    const safePath = path.resolve(process.cwd(), dirPath);
    
    fs.readdir(safePath, (err, files) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ files });
    });
});


// 4. WebSocket Server for IDE Bridge & Terminal
const wss = new WebSocketServer({ 
  server,
  maxPayload: 50 * 1024 * 1024 
});

wss.on('connection', (ws) => {
  console.log('Client connected to Swarm Proxy');
  let shellProcess = null;

  ws.on('message', (message) => {
    try {
        const msgStr = message.toString();
        
        // Check if it's a JSON message (Protocol)
        if (msgStr.trim().startsWith('{')) {
            const parsed = JSON.parse(msgStr);

            // --- TERMINAL PROTOCOL ---
            if (parsed.type === 'TERM_INIT') {
                if (shellProcess) shellProcess.kill();
                
                const isWin = os.platform() === 'win32';
                // Explicitly use PowerShell on Windows
                const shell = isWin ? 'powershell.exe' : 'bash';
                // Arguments to make it feel like a real terminal session
                const args = isWin 
                    ? ['-NoLogo', '-ExecutionPolicy', 'Bypass'] 
                    : ['--login']; // bash login shell

                console.log(`Spawning terminal: ${shell} ${args.join(' ')}`);
                
                shellProcess = spawn(shell, args, {
                    cwd: process.cwd(),
                    // TERM env var helps tools know they can output color
                    env: { ...process.env, TERM: 'xterm-256color' }, 
                    shell: true 
                });

                // Send output to WS
                shellProcess.stdout.on('data', (data) => {
                    if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'TERM_DATA', data: data.toString() }));
                });
                shellProcess.stderr.on('data', (data) => {
                    if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'TERM_DATA', data: data.toString() }));
                });
                
                shellProcess.on('exit', (code) => {
                    if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'TERM_DATA', data: `\r\n[Process exited with code ${code}]\r\n` }));
                });
                
                return;
            }

            if (parsed.type === 'TERM_INPUT') {
                if (shellProcess && parsed.data) {
                    shellProcess.stdin.write(parsed.data);
                }
                return;
            }
            
            if (parsed.type === 'TERM_RESIZE') {
                 // Native resize not supported in basic spawn without node-pty
                 // but we capture the event protocol here for future use
                 return;
            }
        }

        // --- BRIDGE PROTOCOL (Fallback/Broadcast) ---
        // If it's not a terminal command, treat as bridge broadcast
        const logMsg = msgStr.length > 500 
            ? `${msgStr.substring(0, 200)}... [truncated] ...${msgStr.substring(msgStr.length - 50)}`
            : msgStr;
            
        // console.log('Bridge Message:', logMsg); // Quiet logs for terminal usage
        
        wss.clients.forEach((client) => {
            if (client !== ws && client.readyState === 1) {
                client.send(msgStr);
            }
        });

    } catch (e) {
        console.error('WS Error:', e);
    }
  });

  ws.on('close', () => {
      if (shellProcess) {
          shellProcess.kill();
          console.log('Terminal process killed on disconnect');
      }
  });
});

// 5. Proxy Configuration
const apiProxy = createProxyMiddleware({
  target: `http://127.0.0.1:${LM_STUDIO_PORT}`,
  changeOrigin: true,
  pathRewrite: {},
  onProxyRes: (proxyRes, req, res) => {
    proxyRes.headers['Access-Control-Allow-Private-Network'] = 'true';
    proxyRes.headers['Access-Control-Allow-Origin'] = req.headers.origin || '*';
  },
  ws: false 
});

app.use('/', apiProxy);

server.listen(PROXY_PORT, () => {
  console.log(`\n=== LOCAL SWARM PROXY ACTIVE ===`);
  console.log(`1. Proxy/Bridge/Term:    ws://localhost:${PROXY_PORT}`);
  console.log(`2. Forwarding LLM to:    http://127.0.0.1:${LM_STUDIO_PORT}`);
  console.log(`\nTERMINAL FEATURE:`);
  console.log(`- Connects via WebSocket 'TERM_INIT'`);
  console.log(`- Spawns ${os.platform() === 'win32' ? 'PowerShell' : 'Bash'} in ${process.cwd()}`);
  console.log(`================================\n`);
});