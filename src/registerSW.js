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
