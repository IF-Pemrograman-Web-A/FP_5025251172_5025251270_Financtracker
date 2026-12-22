/**
 * Wallet Buddy - src/registerSW.js
 * Tugas 28 (Tim A, bonus) - Pendaftaran service worker, branch bonus/pwa
 *
 * Dipanggil sekali dari src/main.jsx (Tugas 2, Tim B):
 *
 *   import { registerSW } from './registerSW.js';
 *   registerSW();
 *
 * - Hanya aktif di build produksi (npm run build / vite preview / hosting).
 *   Di mode dev (npm run dev) service worker tidak dipakai, supaya tidak
 *   mengganggu hot reload Vite; jika ada service worker lama di origin dev,
 *   ia dilepas.
 * - Butuh HTTPS (atau localhost). Di HTTP biasa browser menolak diam-diam.
 * - Lokasi sw.js mengikuti base Vite, jadi tetap benar jika aplikasi dipasang
 *   di subfolder (vite.config.js: base: '/subfolder/').
 */
export function registerSW() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  if (!import.meta.env.PROD) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => registrations.forEach((registration) => registration.unregister()))
      .catch(() => {});
    return;
  }

  const base = import.meta.env.BASE_URL || '/';
  const register = () => {
    navigator.serviceWorker
      .register(`${base}sw.js`, { scope: base })
      .catch((error) => console.warn('Service worker could not be registered:', error));
  };

  // Daftarkan setelah halaman selesai dimuat supaya tidak memperlambat tampilan pertama.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
