/**
 * Wallet Buddy - src/OfflineForm.jsx
 * Tugas 29 (bonus) - Form & daftar antrean offline, branch bonus/offline
 *
 *   <OfflineQueue userId={user.id} offline={user.offline} />
 *     Panel status: banner offline dan daftar catatan tertunda milik akun
 *     aktif saja (catatan akun lain di perangkat yang sama tidak tampil).
 *
 *   {open && <OfflineForm userId={user.id} onQueued={…} onClose={…} />}
 *     Dialog tambah transaksi saat offline. Memakai TxForm yang sama dengan
 *     form online, dengan pilihan dompet & kategori dari salinan terakhir
 *     akun aktif (queue.js). Catatan + foto struk disimpan ke IndexedDB dan
 *     dikirim otomatis oleh sync.js saat koneksi kembali.
 */
import { useEffect, useRef, useState } from 'react';
import TxForm from './TxForm.jsx';
import { formatRupiah } from './rupiah.js';
import {
    addToQueue,
    getRefs,
    listQueue,
    removeQueueItem,
    subscribeQueue,
    updateQueueItem
} from './queue.js';
import { requestSync } from './sync.js';

function formatSavedAt(timestamp) {
    return new Date(timestamp).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
    });
}

export default function OfflineForm({ userId, onQueued, onClose }) {
    const dialogRef = useRef(null);
    const [refs, setRefs] = useState({ loading: true, data: null, error: '' });

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog.open) dialog.showModal();

        return () => {
            if (dialog.open) dialog.close();
        };
    }, []);

    useEffect(() => {
        let active = true;

        getRefs(userId)
            .then(data => {
                if (active) setRefs({ loading: false, data, error: '' });
            })
            .catch(error => {
                if (active) setRefs({ loading: false, data: null, error: error.message });
            });

        return () => {
            active = false;
        };
    }, [userId]);

    async function handleSave(data, receipt) {
        const wallet = refs.data.wallets.find(w => w.id === Number(data.wallet_id));
        const category = refs.data.categories.find(c => c.id === Number(data.category_id));

        const item = await addToQueue(userId, data, {
            receipt: receipt?.file || null,
            labels: { wallet: wallet?.name, category: category?.name }
        });

        onQueued?.(item);
        onClose();
        requestSync(); // jika ternyata server sudah bisa dihubungi, langsung terkirim
    }

    const wallets = refs.data?.wallets || [];
    const categories = refs.data?.categories || [];
    const ready = !refs.loading && wallets.length > 0 && categories.length > 0;

    return (
        <dialog
            ref={dialogRef}
            className="tx-dialog"
            aria-labelledby="offline-dialog-title"
            onCancel={event => {
                event.preventDefault();
                onClose();
            }}
        >
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 id="offline-dialog-title" className="fw-bold mb-0">
                    Add Transaction (offline)
                </h4>

                <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={onClose}
                />
            </div>

            <div className="alert alert-warning small" role="status">
                <i className="bi bi-wifi-off me-1" aria-hidden="true"></i>
                You are offline. This transaction will be saved on this device and
                sent automatically when the connection returns.
            </div>

            {refs.loading && <p className="text-secondary">Loading saved wallets and categories...</p>}

            {!refs.loading && !ready && (
                <div className="alert alert-danger" role="alert">
                    {refs.error ||
                        'Wallets and categories are not available offline yet. ' +
                        'Connect to the internet once while signed in, then try again.'}
                </div>
            )}

            {ready && (
                <TxForm
                    wallets={wallets}
                    categories={categories}
                    onSave={handleSave}
                    onCancel={onClose}
                />
            )}
        </dialog>
    );
}

const STATUS_LABELS = {
    pending: { text: 'Waiting to send', className: 'text-bg-secondary' },
    syncing: { text: 'Sending...', className: 'text-bg-info' },
    tx_saved: { text: 'Receipt waiting', className: 'text-bg-warning' },
    failed: { text: 'Needs attention', className: 'text-bg-danger' }
};

export function OfflineQueue({ userId, offline = false }) {
    const [items, setItems] = useState([]);
    const [busyId, setBusyId] = useState(null);

    useEffect(() => {
        let active = true;

        function load() {
            listQueue(userId)
                .then(list => {
                    if (active) setItems(list);
                })
                .catch(() => {
                    if (active) setItems([]);
                });
        }

        load();
        const unsubscribe = subscribeQueue(load);

        return () => {
            active = false;
            unsubscribe();
        };
    }, [userId]);

    async function handleRetry(item) {
        setBusyId(item.client_id);

        try {
            await updateQueueItem(item.client_id, latest => ({
                status: latest.transactionId ? 'tx_saved' : 'pending',
                lastError: ''
            }));
            requestSync();
        } finally {
            setBusyId(null);
        }
    }

    async function handleDiscard(item) {
        const message = item.transactionId
            ? 'The transaction is already saved; only its receipt has not been uploaded. Discard the receipt upload?'
            : 'Discard this transaction? It has not been sent and will be lost.';

        if (!window.confirm(message)) return;

        setBusyId(item.client_id);

        try {
            await removeQueueItem(item.client_id, userId);
        } finally {
            setBusyId(null);
        }
    }

    if (!offline && items.length === 0) return null;

    return (
        <section className="finance-card mb-4" aria-labelledby="offline-queue-title" data-testid="offline-queue">
            {offline && (
                <div className="alert alert-warning d-flex align-items-center gap-2 mb-3" role="status">
                    <i className="bi bi-wifi-off" aria-hidden="true"></i>
                    <span>
                        You are offline. Balances and history cannot be loaded right now,
                        but you can still add transactions.
                    </span>
                </div>
            )}

            <div className="d-flex justify-content-between align-items-center gap-2">
                <h2 id="offline-queue-title" className="section-heading mb-0">
                    Waiting to sync
                    <span className="badge text-bg-light ms-2">{items.length}</span>
                </h2>

                {items.length > 0 && !offline && (
                    <button type="button" className="btn btn-sm tx-filter-btn" onClick={requestSync}>
                        <i className="bi bi-arrow-repeat me-1" aria-hidden="true"></i>
                        Send now
                    </button>
                )}
            </div>

            {items.length === 0 ? (
                <p className="small text-secondary mt-2 mb-0">No transactions waiting to be sent.</p>
            ) : (
                <ul className="list-unstyled mb-0 mt-3">
                    {items.map(item => {
                        const status = STATUS_LABELS[item.status] || STATUS_LABELS.pending;
                        const sign = item.data.kind === 'income' ? '+' : '−';

                        return (
                            <li
                                key={item.client_id}
                                className="d-flex flex-wrap align-items-center gap-2 py-2 border-top"
                                data-testid="offline-item"
                            >
                                <div className="flex-grow-1" style={{ minWidth: 0 }}>
                                    <div className="fw-semibold text-truncate">
                                        {item.labels.category || 'Transaction'}
                                        {item.data.note ? ` · ${item.data.note}` : ''}
                                    </div>
                                    <div className="small text-secondary">
                                        {item.labels.wallet} · {item.data.tx_date} · saved {formatSavedAt(item.createdAt)}
                                        {item.receipt && (
                                            <span className="ms-1">
                                                · <i className="bi bi-image" aria-hidden="true"></i> receipt
                                            </span>
                                        )}
                                    </div>
                                    {item.lastError && (
                                        <div className="small text-danger">{item.lastError}</div>
                                    )}
                                </div>

                                <div className="text-end">
                                    <div className="fw-semibold">
                                        {sign}{formatRupiah(item.data.amount)}
                                    </div>
                                    <span className={`badge ${status.className}`}>{status.text}</span>
                                </div>

                                {item.status === 'failed' && (
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-secondary"
                                        onClick={() => handleRetry(item)}
                                        disabled={busyId === item.client_id}
                                    >
                                        Retry
                                    </button>
                                )}

                                {item.status !== 'syncing' && (
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-danger"
                                        onClick={() => handleDiscard(item)}
                                        disabled={busyId === item.client_id}
                                    >
                                        Discard
                                    </button>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
