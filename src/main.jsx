import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

const CHUNK_RELOAD_KEY = 'voltinha_chunk_reload_at_v1';
const CHUNK_RELOAD_COOLDOWN_MS = 15000;

function isChunkLoadError(err) {
  const msg = String(err?.message || err || '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk|ChunkLoadError|Unable to preload CSS/i.test(
    msg
  );
}

function triggerOneTimeChunkReload() {
  try {
    const now = Date.now();
    const last = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
    if (last && now - last < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
  } catch {
    // ignore storage errors
  }
  window.location.reload();
  return true;
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event?.preventDefault?.();
    triggerOneTimeChunkReload();
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (isChunkLoadError(event?.reason)) {
      event?.preventDefault?.();
      triggerOneTimeChunkReload();
    }
  });
}

class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (isChunkLoadError(error)) {
      triggerOneTimeChunkReload();
    }
  }

  handleReload = () => {
    try {
      window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
    } catch {
      // ignore
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100dvh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
            background: 'var(--bg, #fffbf4)',
            color: 'var(--ink, #16161d)',
            fontFamily: 'var(--font-sans, system-ui, -apple-system, sans-serif)',
          }}
        >
          <div
            style={{
              maxWidth: '380px',
              width: '100%',
              textAlign: 'center',
              padding: '1.5rem',
              borderRadius: '16px',
              border: '1px solid var(--border, rgba(22, 22, 29, 0.12))',
              background: 'var(--surface, #ffffff)',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
            }}
          >
            <h1 style={{ fontSize: '1.25rem', margin: '0 0 0.5rem' }}>
              Atualizamos a Voltinha Brasil!
            </h1>
            <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted, #5a646e)', margin: '0 0 1.15rem', lineHeight: 1.45 }}>
              Algo ficou desatualizado no navegador. Recarregue a página para continuar jogando normalmente.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                width: '100%',
                minHeight: '46px',
                borderRadius: '12px',
                border: 'none',
                background: 'var(--br-primary, #12677e)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.96rem',
                cursor: 'pointer',
              }}
            >
              Recarregar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>
);
