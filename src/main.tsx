import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Gracefully handle benign Vite HMR websocket rejections in sandboxed container environment
if (typeof window !== 'undefined') {
  const isWsError = (err: any) => {
    const str = typeof err === 'string' ? err : err?.message || String(err || '');
    return str.includes('WebSocket') || str.includes('websocket') || str.includes('vite');
  };

  window.addEventListener('unhandledrejection', (event) => {
    if (isWsError(event?.reason)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });

  window.addEventListener('error', (event) => {
    if (isWsError(event?.message) || isWsError(event?.error)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

