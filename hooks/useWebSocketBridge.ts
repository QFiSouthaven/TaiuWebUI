import { useEffect, useRef } from 'react';

interface WebSocketBridgeProps {
  url: string;
  onMessage: (data: any) => void;
  enabled?: boolean;
}

export const useWebSocketBridge = ({ url, onMessage, enabled = true }: WebSocketBridgeProps) => {
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimeout = useRef<any>(null);
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const connect = () => {
      if (!isMounted.current) return;

      let wsUrl: string;
      try {
        wsUrl = url.replace(/^http/, 'ws');
      } catch (e) {
        console.warn('Swarm Bridge: Invalid URL', url);
        return;
      }

      const socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        console.log('Swarm Bridge: Connected');
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          onMessage(data);
        } catch (e) {
          console.warn('Swarm Bridge: Failed to parse message', e);
        }
      };

      socket.onclose = () => {
        if (ws.current === socket) {
          ws.current = null;
        }
        if (isMounted.current && enabled) {
          // Silent reconnect mechanism
          reconnectTimeout.current = setTimeout(connect, 3000);
        }
      };

      socket.onerror = () => {
        // Suppress verbose error logging. 
        // This typically occurs when the proxy is not running.
        console.debug('Swarm Bridge: Connection attempt failed. Is the proxy running?');
      };

      ws.current = socket;
    };

    connect();

    return () => {
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
      if (ws.current) {
        ws.current.close();
        ws.current = null;
      }
    };
  }, [url, enabled, onMessage]);

  const sendMessage = (type: string, payload: any) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type, ...payload }));
    }
  };

  return { sendMessage };
};