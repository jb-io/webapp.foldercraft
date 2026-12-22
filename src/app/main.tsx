import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';

import { StateProvider } from './state/StateProvider.tsx';
import App from './App.tsx';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <StateProvider>
        <App />
      </StateProvider>
    </HashRouter>
  </StrictMode>,
);

// Offline-Betrieb (Architecture.md, A18) — nur im Build, der Entwicklungsserver
// hat keinen Service Worker. Schlägt es fehl, läuft die App eben nur mit Netz.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => undefined);
}
