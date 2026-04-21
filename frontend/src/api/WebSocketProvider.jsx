import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import './AlertToast.css';

const WebSocketContext = createContext(null);

export const useWebSocket = () => useContext(WebSocketContext);

const WS_URL = 'ws://localhost:8000/api/ws/alerts';
const RECONNECT_DELAY_MS = 5000;

export const WebSocketProvider = ({ children }) => {
  const [messages, setMessages]     = useState([]);
  const [latestScan, setLatestScan] = useState(null);
  const ws          = useRef(null);
  const reconnectId = useRef(null);
  const unmounted   = useRef(false);

  const connect = useCallback(() => {
    if (unmounted.current) return;

    ws.current = new WebSocket(WS_URL);

    ws.current.onopen = () => {
      console.log('[Aegis] Connected to Alerts Stream');
    };

    ws.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setLatestScan(data);

        // Show red toast only for dangerous results
        if (data.label === 'Malicious' || data.label === 'Phishing' || data.label === 'Critical') {
          const id = Date.now();
          setMessages(prev => [...prev, { id, ...data }]);
          setTimeout(() => {
            setMessages(prev => prev.filter(m => m.id !== id));
          }, 5000);
        }
      } catch (err) {
        console.error('[Aegis] Failed to parse WebSocket message', err);
      }
    };

    ws.current.onerror = () => {
      console.warn('[Aegis] WebSocket error — will attempt reconnect');
    };

    ws.current.onclose = () => {
      console.log('[Aegis] Disconnected from Alerts Stream — reconnecting...');
      if (!unmounted.current) {
        reconnectId.current = setTimeout(connect, RECONNECT_DELAY_MS);
      }
    };
  }, []);

  useEffect(() => {
    unmounted.current = false;
    connect();

    return () => {
      unmounted.current = true;
      clearTimeout(reconnectId.current);
      if (ws.current) ws.current.close();
    };
  }, [connect]);

  const dismissToast = useCallback((id) => {
    setMessages(prev => prev.filter(m => m.id !== id));
  }, []);

  return (
    <WebSocketContext.Provider value={{ latestScan }}>
      {children}
      {/* Global Toast Container */}
      <div className="toast-container">
        {messages.map(msg => (
          <div
            key={msg.id}
            className="toast-card threat-toast"
            onClick={() => dismissToast(msg.id)}
            title="Click to dismiss"
          >
            <div className="toast-icon">⚡</div>
            <div className="toast-content">
              <strong>{msg.label} {msg.type} Detected</strong>
              <p>{msg.target}</p>
            </div>
            <div className="toast-score">{msg.score}/100</div>
          </div>
        ))}
      </div>
    </WebSocketContext.Provider>
  );
};
