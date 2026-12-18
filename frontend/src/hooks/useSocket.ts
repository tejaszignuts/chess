import { useCallback, useEffect, useState } from "react";

const WS_URL = import.meta.env.VITE_WS_URL ?? "ws://localhost:8080";

interface UseSocketResult {
  socket: WebSocket | null;
  isConnected: boolean;
  connectionError: string | null;
  reconnect: () => void;
}

/**
 * Manages a WebSocket connection to the chess backend server.
 */
export function useSocket(): UseSocketResult {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const reconnect = useCallback(() => {
    setAttempt((prev) => prev + 1);
  }, []);

  useEffect(() => {
    setConnectionError(null);
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      setSocket(ws);
      setIsConnected(true);
      setConnectionError(null);
    };

    ws.onclose = () => {
      setSocket(null);
      setIsConnected(false);
    };

    ws.onerror = () => {
      setConnectionError("Unable to reach chess server at " + WS_URL);
    };

    return () => {
      ws.onopen = null;
      ws.onclose = null;
      ws.onerror = null;
      ws.close();
    };
  }, [attempt]);

  return { socket, isConnected, connectionError, reconnect };
}
