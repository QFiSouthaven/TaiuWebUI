import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    // Load env file based on `mode` in the current working directory.
    // Use path.resolve('.') instead of process.cwd() to avoid TS errors about 'cwd' missing on Process type.
    const rootPath = path.resolve('.');
    // The '' argument tells Vite to load all variables, not just those with VITE_ prefix.
    const env = loadEnv(mode, rootPath, '');
    
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      // CRITICAL FOR GOOGLE AI STUDIO BUILD:
      // This maps the environment variable to 'process.env' so the Proxy can inject it.
      define: {
        'process.env': {
            API_KEY: JSON.stringify(env.API_KEY || env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY || process.env.API_KEY || ''),
        }
      },
      resolve: {
        alias: {
          // Use rootPath instead of __dirname to avoid ESM errors
          '@': rootPath,
        }
      }
    };
});