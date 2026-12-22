/**
 * Wallet Buddy - public/sw.js
 * Tugas 28 (Tim A, bonus) - Service worker PWA, branch bonus/pwa
 *
 * Tujuan: aplikasi bisa diinstal dan kerangka halaman tetap terbuka tanpa
 * internet. Yang disimpan HANYA berkas statis yang sama untuk semua orang:
 * index.html, JS/CSS/font hasil build Vite (folder assets/), favicon, ikon
 * dan manifest.
 *
 * Yang TIDAK PERNAH disentuh service worker ini (langsung ke jaringan):
 *   - semua API: URL yang memuat /api/ atau berakhiran .php
 *     (data akun, sesi, ringkasan, transaksi, dll.),
 *   - foto struk (/api/receipt.php) dan folder unggahan,
 *   - request selain GET, request Range, dan request ke origin lain
 *     (misalnya VITE_API_BASE_URL di domain lain).
 * Jadi tidak ada data pribadi atau foto yang tersimpan di cache perangkat.
 *
 * Strategi:
 *   - Navigasi (membuka/refresh halaman): jaringan dulu, supaya versi baru
 *     langsung terpakai; jika gagal/lebih dari 4 detik, pakai index.html dari cache.
 *   - assets/ (nama berkas ber-hash, tidak pernah berubah): cache dulu.
 *   - Berkas statis lain (favicon, ikon, manifest): cache dulu lalu diperbarui
 *     di belakang (stale-while-revalidate).
 *
 * Saat install, index.html diambil lalu semua JS/CSS yang dirujuknya, termasuk
 * font di dalam CSS (Bootstrap Icons), ikut disimpan. Jadi kerangka halaman
 * sudah bisa dibuka offline sejak kunjungan pertama. Setiap index.html baru
 * diterima, aset build lama yang tidak dirujuk lagi dihapus dari cache.
 *
 * Naikkan CACHE_VERSION jika strategi di file ini diubah.
 */

const CACHE_VERSION = 'v2';
const CACHE_PREFIX = 'wallet-buddy-shell-';
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;
const NETWORK_TIMEOUT_MS = 4000;

// Abaikan header Vary saat mencocokkan cache. Server (misalnya vite preview,
// juga banyak hosting) mengirim "Vary: Origin", sedangkan JS/CSS Vite dimuat
// dengan atribut crossorigin, sehingga permintaan halaman membawa header Origin
// yang tidak ada pada permintaan saat menyimpan. Tanpa ini, berkas yang sudah
// tersimpan dianggap tidak cocok dan gagal dibuka saat offline. Aman karena
// cache ini hanya berisi berkas statis yang sama untuk semua orang.
const MATCH_OPTIONS = { ignoreVary: true };

// Scope menentukan folder aplikasi ('/' atau '/subfolder/'), mengikuti base Vite.
const SCOPE_URL = new URL(self.registration.scope);
const BASE_PATH = SCOPE_URL.pathname;
const SHELL_URL = new URL('index.html', SCOPE_URL).href;
const STATIC_FILES = ['manifest.webmanifest', 'favicon.svg', 'icons/192.png', 'icons/512.png'].map(
  (path) => new URL(path, SCOPE_URL).href,
);

const STATIC_EXTENSIONS = /\.(?:js|mjs|css|woff2?|ttf|otf|svg|png|jpe?g|gif|webp|ico|webmanifest)$/i;

/** URL yang tidak boleh disimpan atau dicegat sama sekali. */
function isPrivate(url) {
  const path = url.pathname.toLowerCase();
  return path.includes('/api/') || path.endsWith('.php') || path.includes('/uploads/');
}

function isBuildAsset(url) {
  return url.pathname.startsWith(`${BASE_PATH}assets/`);
}

function isStatic(url) {
  return url.pathname.startsWith(BASE_PATH) && STATIC_EXTENSIONS.test(url.pathname);
}

/** Hanya respons sukses dari origin sendiri yang tidak meminta no-store. */
function isCacheable(response) {
  if (!response || !response.ok || response.type !== 'basic') return false;
  const cacheControl = (response.headers.get('Cache-Control') || '').toLowerCase();
  return !cacheControl.includes('no-store') && !cacheControl.includes('private');
}

/** URL JS/CSS/ikon yang dirujuk index.html (src/href), terbatas di folder aplikasi. */
function assetsFromHtml(html) {
  const urls = new Set();
  for (const match of html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
    const url = new URL(match[1], SCOPE_URL);
    if (url.origin === SCOPE_URL.origin && !isPrivate(url) && isStatic(url)) urls.add(url.href);
  }
  return urls;
}

/** URL font/gambar di dalam CSS: url(...) */
function assetsFromCss(css, cssUrl) {
  const urls = new Set();
  for (const match of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi)) {
    if (match[2].startsWith('data:')) continue;
    const url = new URL(match[2], cssUrl);
    if (url.origin === SCOPE_URL.origin && !isPrivate(url) && isStatic(url)) urls.add(url.href);
  }
  return urls;
}

/**
 * Simpan kerangka: index.html + aset yang dirujuknya (+ font dari CSS),
 * lalu hapus aset build lama yang tidak dipakai index.html ini.
 */
async function cacheShell(cache, htmlResponse) {
  const html = await htmlResponse.clone().text();
  // Respons hasil redirect tidak boleh dipakai untuk navigasi; simpan salinan bersih.
  const shell = htmlResponse.redirected
    ? new Response(html, { status: 200, headers: htmlResponse.headers })
    : htmlResponse.clone();
  await cache.put(SHELL_URL, shell);

  const keep = new Set([SHELL_URL, ...STATIC_FILES]);
  const queue = [...assetsFromHtml(html)];
  while (queue.length) {
    const href = queue.shift();
    if (keep.has(href)) continue;
    keep.add(href);
    let response = await cache.match(href, MATCH_OPTIONS);
    if (!response) {
      try {
        response = await fetch(href, { cache: 'no-cache' });
      } catch {
        continue; // tetap lanjut; berkas ini akan disimpan saat dipakai berikutnya
      }
      if (!isCacheable(response)) continue;
      await cache.put(href, response.clone());
    }
    if (href.split('?')[0].endsWith('.css')) {
      for (const inner of assetsFromCss(await response.clone().text(), href)) queue.push(inner);
    }
  }

  // Bersihkan aset build lama (nama ber-hash dari versi sebelumnya).
  for (const request of await cache.keys()) {
    const url = new URL(request.url);
    if (isBuildAsset(url) && !keep.has(request.url)) await cache.delete(request);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.allSettled(
        STATIC_FILES.map(async (href) => {
          const response = await fetch(href, { cache: 'no-cache' });
          if (isCacheable(response)) await cache.put(href, response);
        }),
      );
      const html = await fetch(SCOPE_URL.href, { cache: 'no-cache' });
      if (html.ok) await cacheShell(cache, html);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

function fetchWithTimeout(request, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(request).then(
      (response) => {
        clearTimeout(timer);
        resolve(response);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

const OFFLINE_HTML =
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Wallet Buddy</title><body style="font-family:Segoe UI,Arial,sans-serif;background:#f5f6f3;color:#25332d;' +
  'display:grid;place-items:center;min-height:100vh;margin:0;text-align:center"><div><h1 style="font-size:1.4rem">' +
  'You are offline</h1><p>Connect to the internet and open Wallet Buddy again.</p></div></body></html>';

/** Navigasi: jaringan dulu, kerangka dari cache saat offline. */
async function handleNavigation(event) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetchWithTimeout(event.request, NETWORK_TIMEOUT_MS);
    const type = response.headers.get('Content-Type') || '';
    if (isCacheable(response) && type.includes('text/html')) {
      event.waitUntil(cacheShell(cache, response.clone()).catch(() => {}));
    }
    return response;
  } catch {
    const shell = await cache.match(SHELL_URL, MATCH_OPTIONS);
    return (
      shell ||
      new Response(OFFLINE_HTML, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
    );
  }
}

/** Aset build ber-hash: cache dulu. */
async function handleBuildAsset(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, MATCH_OPTIONS);
  if (cached) return cached;
  const response = await fetch(request);
  if (isCacheable(response)) await cache.put(request, response.clone());
  return response;
}

/** Berkas statis lain: cache dulu, diperbarui di belakang. */
async function handleStatic(event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(event.request, MATCH_OPTIONS);
  const update = fetch(event.request)
    .then(async (response) => {
      if (isCacheable(response)) await cache.put(event.request, response.clone());
      return response;
    })
    .catch(() => undefined);
  if (cached) {
    event.waitUntil(update);
    return cached;
  }
  return (await update) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;

  const url = new URL(request.url);
  // Origin lain, API dan foto struk: tidak dicegat, browser langsung ke jaringan.
  if (url.origin !== self.location.origin || isPrivate(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(event));
  } else if (isBuildAsset(url)) {
    event.respondWith(handleBuildAsset(request));
  } else if (isStatic(url)) {
    event.respondWith(handleStatic(event));
  }
  // Selain itu: tidak dicegat.
});
