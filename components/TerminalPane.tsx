import React, { useEffect, useRef, useState } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { Terminal as TerminalIcon, Maximize2, XCircle } from 'lucide-react';

interface TerminalPaneProps {
  height: number;
}

const TerminalPane: React.FC<TerminalPaneProps> = ({ height }) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const xtermRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  // Initialize Terminal
  useEffect(() => {
    if (!terminalRef.current) return;

    // Instantiate xterm.js
    const term = new Terminal({
      cursorBlink: true,
      fontSize: 12,
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      theme: {
        background: '#0a0a0a',
        foreground: '#cccccc',
        cursor: '#ffffff',
        selectionBackground: '#5da5d533',
        black: '#000000',
        red: '#cd3131',
        green: '#0dbc79',
        yellow: '#e5e510',
        blue: '#2472c8',
        magenta: '#bc3fbc',
        cyan: '#11a8cd',
        white: '#e5e5e5',
        brightBlack: '#666666',
        brightRed: '#f14c4c',
        brightGreen: '#23d18b',
        brightYellow: '#f5f543',
        brightBlue: '#3b8eea',
        brightMagenta: '#d670d6',
        brightCyan: '#29b8db',
        brightWhite: '#e5e5e5',
      },
      convertEol: true, // Handle \n as \r\n
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalRef.current);
    fitAddon.fit();

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    term.writeln('\x1b[1;34mSwarm Terminal Socket Initializing...\x1b[0m');

    // Connect WebSocket
    const connect = () => {
        const ws = new WebSocket('ws://localhost:1234');
        wsRef.current = ws;

        ws.onopen = () => {
            setIsConnected(true);
            term.writeln('\x1b[1;32m[CONNECTED] Spawning local shell...\x1b[0m\r\n');
            ws.send(JSON.stringify({ type: 'TERM_INIT' }));
        };

        ws.onmessage = (event) => {
            try {
                const msg = JSON.parse(event.data);
                if (msg.type === 'TERM_DATA') {
                    term.write(msg.data);
                }
            } catch(e) {
                // If raw string (legacy bridge), ignore or log
                // console.log("Non-term msg", event.data);
            }
        };

        ws.onclose = () => {
            setIsConnected(false);
            term.writeln('\r\n\x1b[1;31m[DISCONNECTED] Proxy unavailable.\x1b[0m');
        };

        ws.onerror = () => {
            term.writeln('\r\n\x1b[1;31m[ERROR] Connection failed. Is `npm run proxy` running?\x1b[0m');
        };
    };

    connect();

    // Handle Input
    term.onData((data) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'TERM_INPUT', data }));
        }
    });

    return () => {
        if (wsRef.current) wsRef.current.close();
        term.dispose();
    };
  }, []);

  // Handle Resize
  useEffect(() => {
     if (fitAddonRef.current && height > 0) {
         try {
             fitAddonRef.current.fit();
         } catch(e) { /* ignore fit error on init */ }
     }
  }, [height]);

  return (
    <div className="flex flex-col h-full bg-black border-t border-gray-800" style={{ height }}>
       {/* Terminal Header */}
       <div className="flex items-center justify-between px-3 py-1 bg-[#1e1e1e] border-b border-gray-800 select-none">
          <div className="flex items-center gap-2 text-xs text-gray-400 font-mono">
             <TerminalIcon className="w-3 h-3" />
             <span>Powershell / Bash</span>
             <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></span>
          </div>
          <div className="flex gap-2">
             <button title="Clear" onClick={() => xtermRef.current?.clear()} className="text-gray-500 hover:text-white"><XCircle className="w-3 h-3" /></button>
          </div>
       </div>
       {/* xterm container */}
       <div className="flex-1 overflow-hidden pl-1 pt-1" ref={terminalRef}></div>
    </div>
  );
};

export default TerminalPane;