import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import App from './App.jsx';
import { SessionProvider } from './Session.jsx';
import { registerSW } from './registerSW.js';

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <SessionProvider>
            <App />
        </SessionProvider>
    </StrictMode>
);

// PWA (Tugas 28): hanya aktif di build produksi.
registerSW();