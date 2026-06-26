import React, { createContext, useContext, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';

interface SocketContextType {
  socket: WebSocket | null;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

interface SocketProviderProps {
  children: React.ReactNode;
  onMessageReceived?: (event: string, data: any) => void;
}

export const SocketProvider: React.FC<SocketProviderProps> = ({ children, onMessageReceived }) => {
  const { token } = useAuth();
  const socketRef = useRef<WebSocket | null>(null);
  
  // Use a ref for the callback to prevent WebSocket reconnections when the callback changes
  const callbackRef = useRef(onMessageReceived);
  useEffect(() => {
    callbackRef.current = onMessageReceived;
  }, [onMessageReceived]);

  useEffect(() => {
    if (!token) {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      return;
    }

    const wsUrl = `ws://localhost:5000/?token=${token}`;
    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => {
      console.log('[ZenTask WS] Connected to WebSocket server');
    };

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.event && callbackRef.current) {
          callbackRef.current(payload.event, payload.data);
        }
      } catch (err) {
        console.error('[ZenTask WS] Error parsing message:', err);
      }
    };

    ws.onerror = (error) => {
      console.error('[ZenTask WS] WebSocket error:', error);
    };

    ws.onclose = () => {
      console.log('[ZenTask WS] WebSocket connection closed');
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
      socketRef.current = null;
    };
  }, [token]);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
