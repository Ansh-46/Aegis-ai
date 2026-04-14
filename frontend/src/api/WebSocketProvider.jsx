import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import './AlertToast.css';

const WebSocketContext = createContext(null);

export const useWebSocket = () => useContext(WebSocketContext);

export const WebSocketProvider = ({ children }) => {
  const [messages, setMessages] = useState([]);
  const [latestScan, setLatestScan] = useState(null);
  const ws = useRef(null);

  useEffect(() => {
    // Hardcoded for local dev. In production, read from env.
    ws.current = new WebSocket('ws://localhost:8000/api/ws/alerts');

    ws.current.onopen = () => {
      console.log('Connected to Aegis AI Alerts Stream');
    };

    ws.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log("WebSocket Push:", data);
        setLatestScan(data);
        
        // Trigger red toast only for dangerous things
        if (data.label === 'Malicious' || data.label === 'Phishing' || data.label === 'Critical') {
            setMessages(prev => [...prev, { id: Date.now(), ...data }]);
            // Auto remove toast after 5 seconds
            setTimeout(() => {
                setMessages(prev => prev.slice(1));
            }, 5000);
        }
      } catch (err) {
        console.error('Failed to parse websocket message', err);
      }
    };

    ws.current.onclose = () => {
      console.log('Disconnected from Alerts Stream.');
    };

    return () => {
      if (ws.current) ws.current.close();
    };
  }, []);

  return (
    <WebSocketContext.Provider value={{ latestScan }}>
      {children}
      {/* Global Toast Container */}
      <div className="toast-container">
        {messages.map(msg => (
          <div key={msg.id} className="toast-card threat-toast">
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
