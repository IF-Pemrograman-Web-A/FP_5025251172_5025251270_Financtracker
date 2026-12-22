/**
 * Wallet Buddy - src/queue.js
 * Tugas 29 (bonus) - Antrean offline di IndexedDB, branch bonus/offline
 *
 * Basis data "wallet-buddy-offline" berisi tiga store:
 *   queue  catatan transaksi baru yang belum terkirim, beserta foto struk
 *          (Blob). Kunci: client_id. Setiap catatan menyimpan userId pemiliknya.
 *   refs   salinan daftar dompet & kategori milik satu akun, supaya form
 *          offline tetap punya pilihan. Kunci: userId.
 *   meta   'lastUser' = akun terakhir yang login di perangkat ini, supaya
 *          aplikasi bisa dibuka dalam mode offline.
 *
 * Aturan pemisahan akun:
 *   - Semua fungsi baca menerima userId dan hanya mengembalikan milik akun itu,
 *     jadi pengguna lain di perangkat yang sama tidak melihat antrean tersebut.
 *   - Saat logout, lastUser dan salinan dompet/kategori dihapus; catatan yang
 *     belum terkirim TETAP disimpan dan dikirim saat pemiliknya login lagi.
 *   - Catatan dihapus dari antrean hanya oleh sync.js setelah transaksi dan
 *     fotonya sukses tersimpan di server (atau dibuang sendiri oleh pengguna).
 *
 * Bentuk satu catatan antrean:
 *   { client_id, userId, data: { kind, wallet_id, category_id, amount, tx_date, note },
 *     receipt: Blob | null, receiptName, labels: { wallet, category },
 *     status: 'pending' | 'syncing' | 'tx_saved' | 'failed',
 *     transactionId: number | null,   // terisi setelah transaksi tersimpan di server
 *     lastError, attempts, createdAt, updatedAt }
 */

const DB_NAME = 'wallet-buddy-offline';
const DB_VERSION = 1;
const CHANNEL_NAME = 'wallet-buddy-queue';

let dbPromise = null;

function openDb() {
    if (!dbPromise) {
        dbPromise = new Promise((resolve, reject) => {
            if (typeof indexedDB === 'undefined') {
                reject(new Error('This browser does not support offline storage.'));
                return;
            }

            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = () => {
                const db = request.result;

                if (!db.objectStoreNames.contains('queue')) {
                    const queue = db.createObjectStore('queue', { keyPath: 'client_id' });
                    queue.createIndex('userId', 'userId', { unique: false });
                }

                if (!db.objectStoreNames.contains('refs')) {
                    db.createObjectStore('refs', { keyPath: 'userId' });
                }

                if (!db.objectStoreNames.contains('meta')) {
                    db.createObjectStore('meta', { keyPath: 'key' });
                }
            };

            request.onsuccess = () => {
                const db = request.result;
                // Tab lain meminta versi baru: tutup supaya tidak memblokir.
                db.onversionchange = () => {
                    db.close();
                    dbPromise = null;
                };
                resolve(db);
            };

            request.onerror = () => {
                dbPromise = null;
                reject(request.error);
            };
        });
    }

    return dbPromise;
}

// Jalankan satu operasi pada store; selesai saat transaksi IndexedDB selesai.
async function withStore(storeName, mode, work) {
    const db = await openDb();

    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        let result;

        Promise.resolve(work(store))
            .then(value => {
                result = value;
            })
            .catch(reject);

        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('Offline storage was aborted.'));
    });
}

function requestValue(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// ---------- Pemberitahuan perubahan (tab ini & tab lain) ----------

const listeners = new Set();
const channel = typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel(CHANNEL_NAME)
    : null;

if (channel) {
    channel.onmessage = () => listeners.forEach(listener => listener());
}

function notifyChange() {
    listeners.forEach(listener => listener());
    channel?.postMessage('changed');
}

/** Dengarkan perubahan antrean. Mengembalikan fungsi untuk berhenti. */
export function subscribeQueue(listener) {
    listeners.add(listener);

    return () => listeners.delete(listener);
}

// ---------- Antrean ----------

/** ID unik untuk satu catatan (dikirim sebagai client_id ke server). */
export function newClientId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }

    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);

    return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Simpan catatan baru ke antrean.
 *
 * @param {number} userId pemilik catatan (akun yang sedang aktif)
 * @param {object} data   { kind, wallet_id, category_id, amount, tx_date, note }
 * @param {object} [options]
 * @param {Blob|null} [options.receipt]       foto struk (JPG/PNG)
 * @param {object} [options.labels]           { wallet, category } untuk tampilan
 * @param {string} [options.clientId]         pakai id yang sudah ada (kiriman online yang gagal)
 * @param {number|null} [options.transactionId] transaksi sudah tersimpan, tinggal fotonya
 */
export async function addToQueue(userId, data, {
    receipt = null,
    labels = {},
    clientId = null,
    transactionId = null
} = {}) {
    const now = Date.now();

    const item = {
        client_id: clientId || newClientId(),
        userId: Number(userId),
        data: {
            kind: data.kind,
            wallet_id: Number(data.wallet_id),
            category_id: Number(data.category_id),
            amount: Number(data.amount),
            tx_date: data.tx_date,
            note: data.note || ''
        },
        receipt: receipt || null,
        receiptName: receipt?.name || null,
        labels: {
            wallet: labels.wallet || '',
            category: labels.category || ''
        },
        status: transactionId ? 'tx_saved' : 'pending',
        transactionId: transactionId || null,
        lastError: '',
        attempts: 0,
        createdAt: now,
        updatedAt: now
    };

    await withStore('queue', 'readwrite', store => requestValue(store.put(item)));
    notifyChange();

    return item;
}

/** Apakah perangkat ini menyimpan catatan tertunda (akun mana pun). */
export async function hasQueuedItems() {
    const count = await withStore('queue', 'readonly', store => requestValue(store.count()));

    return count > 0;
}

/** Catatan milik satu akun, urut dari yang terlama. */
export async function listQueue(userId) {
    const items = await withStore('queue', 'readonly', store =>
        requestValue(store.index('userId').getAll(Number(userId)))
    );

    return items.sort((a, b) => a.createdAt - b.createdAt);
}

/**
 * Ubah sebagian isi satu catatan. changes boleh berupa objek, atau fungsi
 * (item) => objek supaya perubahan dihitung dari isi terbaru.
 * Mengembalikan catatan terbaru, atau null jika sudah tidak ada.
 */
export async function updateQueueItem(clientId, changes) {
    const updated = await withStore('queue', 'readwrite', async store => {
        const item = await requestValue(store.get(clientId));

        if (!item) return null;

        const patch = typeof changes === 'function' ? changes(item) : changes;
        const next = { ...item, ...patch, updatedAt: Date.now() };
        await requestValue(store.put(next));

        return next;
    });

    notifyChange();

    return updated;
}

/**
 * Hapus satu catatan dari antrean.
 * Dipakai sync.js setelah sukses, atau saat pengguna membuang catatannya sendiri
 * (userId wajib cocok supaya akun lain tidak bisa menghapus).
 */
export async function removeQueueItem(clientId, userId) {
    await withStore('queue', 'readwrite', async store => {
        const item = await requestValue(store.get(clientId));

        if (item && item.userId === Number(userId)) {
            await requestValue(store.delete(clientId));
        }
    });

    notifyChange();
}

// ---------- Salinan dompet & kategori ----------

/** Simpan pilihan dompet & kategori akun aktif (dipanggil saat online). */
export async function saveRefs(userId, wallets = [], categories = []) {
    await withStore('refs', 'readwrite', store => requestValue(store.put({
        userId: Number(userId),
        wallets: wallets.map(w => ({ id: Number(w.id), name: w.name, type: w.type })),
        categories: categories.map(c => ({ id: Number(c.id), name: c.name, kind: c.kind, icon: c.icon })),
        savedAt: Date.now()
    })));
}

/** Pilihan dompet & kategori tersimpan untuk satu akun, atau null. */
export async function getRefs(userId) {
    const refs = await withStore('refs', 'readonly', store => requestValue(store.get(Number(userId))));

    return refs || null;
}

// ---------- Akun terakhir (mode offline) ----------

export async function setLastUser(user) {
    if (!user?.id) return;

    await withStore('meta', 'readwrite', store => requestValue(store.put({
        key: 'lastUser',
        user: { id: Number(user.id), name: user.name, email: user.email }
    })));
}

export async function getLastUser() {
    const row = await withStore('meta', 'readonly', store => requestValue(store.get('lastUser')));

    return row?.user || null;
}

/**
 * Saat logout: lupakan akun terakhir dan salinan dompet/kategorinya.
 * Antrean yang belum terkirim tidak dihapus.
 */
export async function forgetUser(userId) {
    await withStore('meta', 'readwrite', store => requestValue(store.delete('lastUser')));

    if (userId) {
        await withStore('refs', 'readwrite', store => requestValue(store.delete(Number(userId))));
    }
}
