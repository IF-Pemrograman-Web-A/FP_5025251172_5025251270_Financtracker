/**
 * Wallet Buddy - src/sync.js
 * Tugas 30 (bonus) - Sinkronisasi antrean offline, branch bonus/sync
 *
 * Mengirim catatan dari queue.js ke server saat koneksi tersedia:
 *   1. Cek sesi server (GET /session.php). Hanya catatan milik akun sesi itu
 *      yang dikirim, jadi catatan akun lain di perangkat yang sama tidak
 *      pernah terkirim ke akun yang salah.
 *   2. POST /transactions.php dengan client_id catatan. Jika koneksi putus
 *      setelah server menyimpan, kiriman ulang dengan client_id yang sama
 *      dijawab dengan transaksi yang sudah ada (tidak dibuat dua kali).
 *   3. id transaksi disimpan di catatan (status 'tx_saved') sebelum foto
 *      diunggah. Jika unggah foto gagal, percobaan berikutnya hanya
 *      mengunggah foto. Unggah ulang foto mengganti foto lama, jadi tetap
 *      satu foto.
 *   4. Catatan dihapus dari antrean HANYA setelah transaksi (dan fotonya,
 *      jika ada) sukses tersimpan.
 *
 * Galat jaringan / 5xx / 408 / 429: berhenti, dicoba lagi nanti.
 * 401: berhenti sampai pengguna login lagi.
 * Galat data lain (misalnya dompet sudah dihapus, 422): catatan ditandai
 * 'failed' dengan pesannya; pengguna bisa mencoba lagi atau membuangnya.
 *
 * Pemakaian (Dashboard):
 *   useEffect(() => startAutoSync({ onSynced: () => refresh() }), [user.id]);
 *   requestSync();   // minta sinkronisasi sekarang (misalnya setelah menambah catatan)
 */
import { apiRequest, ApiError } from './api.js';
import {
    hasQueuedItems,
    listQueue,
    removeQueueItem,
    updateQueueItem
} from './queue.js';

const RETRY_MS = 15000;
const SYNC_REQUEST_EVENT = 'wallet-buddy:sync-request';

let running = null;

function isTransient(error) {
    if (!(error instanceof ApiError)) return true;

    return error.status === 0 ||
        error.status === 408 ||
        error.status === 429 ||
        error.status >= 500;
}

// Satu tab saja yang mengirim pada satu waktu (Web Locks jika tersedia).
function withSyncLock(work) {
    if (typeof navigator !== 'undefined' && navigator.locks?.request) {
        return navigator.locks.request('wallet-buddy-sync', work);
    }

    return work();
}

async function uploadReceipt(item) {
    const fallbackName = item.receipt.type === 'image/png' ? 'receipt.png' : 'receipt.jpg';
    const formData = new FormData();

    formData.append('receipt', item.receipt, item.receiptName || fallbackName);

    await apiRequest('/receipt.php', {
        method: 'POST',
        params: { transaction_id: item.transactionId },
        body: formData
    });
}

async function sendItem(item) {
    let current = await updateQueueItem(item.client_id, previous => ({
        status: 'syncing',
        attempts: previous.attempts + 1,
        lastError: ''
    }));

    if (!current) return; // sudah dibuang pengguna

    if (!current.transactionId) {
        const response = await apiRequest('/transactions.php', {
            method: 'POST',
            body: { ...current.data, client_id: current.client_id }
        });

        current = await updateQueueItem(current.client_id, {
            transactionId: Number(response.id),
            status: current.receipt ? 'tx_saved' : 'syncing'
        });

        if (!current) return;
    }

    if (current.receipt) {
        await uploadReceipt(current);
    }

    await removeQueueItem(current.client_id, current.userId);
}

/**
 * Kirim semua catatan tertunda milik akun sesi saat ini.
 * @returns {Promise<{offline?: boolean, userId?: number, sent: number,
 *          failed: number, waiting: number}>}
 *          waiting = catatan yang masih akan dicoba lagi otomatis.
 */
export function syncQueue() {
    if (running) return running;

    running = withSyncLock(async () => {
        let session;

        try {
            session = await apiRequest('/session.php');
        } catch (error) {
            return { offline: isTransient(error), sent: 0, failed: 0, waiting: 0 };
        }

        const userId = Number(session?.user?.id);

        if (!userId) {
            return { sent: 0, failed: 0, waiting: 0 };
        }

        let sent = 0;
        let stoppedEarly = false;

        for (const item of await listQueue(userId)) {
            if (item.status === 'failed') continue;

            try {
                await sendItem(item);
                sent++;
            } catch (error) {
                const message = error?.message || 'Could not send this transaction.';

                if (error?.status === 401) {
                    await updateQueueItem(item.client_id, latest => ({
                        status: latest.transactionId ? 'tx_saved' : 'pending',
                        lastError: 'Sign in again to send this transaction.'
                    }));
                    stoppedEarly = true;
                    break;
                }

                if (isTransient(error)) {
                    await updateQueueItem(item.client_id, latest => ({
                        status: latest.transactionId ? 'tx_saved' : 'pending',
                        lastError: message
                    }));
                    stoppedEarly = true;
                    break;
                }

                await updateQueueItem(item.client_id, latest => ({
                    status: 'failed',
                    lastError: latest.transactionId
                        ? `Transaction saved, but the receipt was rejected: ${message}`
                        : message
                }));
            }
        }

        const remaining = await listQueue(userId);

        return {
            userId,
            sent,
            failed: remaining.filter(item => item.status === 'failed').length,
            waiting: remaining.filter(item => item.status !== 'failed').length,
            stoppedEarly
        };
    }).finally(() => {
        running = null;
    });

    return running;
}

/** Minta sinkronisasi segera (ditangani oleh startAutoSync yang aktif). */
export function requestSync() {
    window.dispatchEvent(new Event(SYNC_REQUEST_EVENT));
}

/**
 * Sinkronisasi otomatis: segera, saat 'online', saat tab aktif lagi,
 * saat requestSync(), dan dicoba ulang tiap 15 detik selama masih ada
 * catatan yang menunggu. Mengembalikan fungsi untuk berhenti.
 *
 * @param {object} [options]
 * @param {(result) => void} [options.onSynced] dipanggil jika ada catatan terkirim
 */
export function startAutoSync({ onSynced } = {}) {
    let stopped = false;
    let timer = null;
    let inFlight = false;
    let again = false;

    async function run() {
        if (stopped) return;

        // Permintaan saat sinkronisasi berjalan: ulangi segera setelah selesai.
        if (inFlight) {
            again = true;
            return;
        }

        inFlight = true;
        clearTimeout(timer);

        let result = null;

        try {
            result = await syncQueue();
        } catch (error) {
            console.warn('Offline sync failed:', error);
        }

        inFlight = false;

        if (stopped) return;

        if (again) {
            again = false;
            run();
            if (result?.sent > 0) onSynced?.(result);
            return;
        }

        if (result?.sent > 0) {
            onSynced?.(result);
        }

        const retry = !result || result.offline
            ? await hasQueuedItems().catch(() => false)
            : result.waiting > 0;

        if (retry && !stopped) {
            timer = setTimeout(run, RETRY_MS);
        }
    }

    function onVisible() {
        if (document.visibilityState === 'visible') run();
    }

    window.addEventListener('online', run);
    window.addEventListener(SYNC_REQUEST_EVENT, run);
    document.addEventListener('visibilitychange', onVisible);

    run();

    return () => {
        stopped = true;
        clearTimeout(timer);
        window.removeEventListener('online', run);
        window.removeEventListener(SYNC_REQUEST_EVENT, run);
        document.removeEventListener('visibilitychange', onVisible);
    };
}
