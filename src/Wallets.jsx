import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from './api.js';
import { formatRupiah } from './rupiah.js';
import WalletForm from './WalletForm.jsx';
import {
    Loading,
    ErrorMessage,
    SuccessMessage
} from './Feedback.jsx';

function getWalletStyle(type) {
    const styles = {
        cash: {
            icon: 'bi-cash-stack',
            color: 'icon-green',
            label: 'Cash'
        },
        bank: {
            icon: 'bi-bank',
            color: 'icon-blue',
            label: 'Bank'
        },
        ewallet: {
            icon: 'bi-phone',
            color: 'icon-purple',
            label: 'E-wallet'
        }
    };

    return styles[type] || styles.cash;
}

function Wallets({ onBalanceChange, refreshKey = 0, showActions = true, onDataChange }) {
    const [wallets, setWallets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [showForm, setShowForm] = useState(false);
    const [selectedWallet, setSelectedWallet] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const loadWallets = useCallback(() => {
        return apiRequest('/wallets.php')
            .then(response => {
                const data = response.wallets || [];

                setError('');
                setWallets(data);

                onBalanceChange(
                    data.reduce(
                        (total, wallet) =>
                            total + Number(wallet.balance),
                        0
                    )
                );
            })
            .catch(err => {
                setError(err.message);
            })
            .finally(() => {
                setLoading(false);
            });
    }, [onBalanceChange]);

    useEffect(() => {
        loadWallets();
    }, [loadWallets, refreshKey]);

    function openAddForm() {
        setSelectedWallet(null);
        setShowForm(true);
        setError('');
        setSuccess('');
    }

    function openEditForm(wallet) {
        setSelectedWallet(wallet);
        setShowForm(true);
        setError('');
        setSuccess('');
    }

    function closeForm() {
        if (saving) return;

        setShowForm(false);
        setSelectedWallet(null);
    }

    async function handleSave(formData) {
        setSaving(true);
        setError('');
        setSuccess('');

        try {
            if (selectedWallet) {
                await apiRequest('/wallets.php', {
                    method: 'PUT',
                    params: { id: selectedWallet.id },
                    body: formData
                });
                setSuccess('Wallet updated successfully.');
            } else {
                await apiRequest('/wallets.php', {
                    method: 'POST',
                    body: formData
                });
                setSuccess('Wallet created successfully.');
            }

            setShowForm(false);
            setSelectedWallet(null);

            if (onDataChange) {
                onDataChange();
            } else {
                await loadWallets();
            }

        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        if (!deleteTarget) return;

        setSaving(true);
        setError('');
        setSuccess('');

        try {
            await apiRequest('/wallets.php', {
                method: 'DELETE',
                params: { id: deleteTarget.id }
            });

            setSuccess('Wallet deleted successfully.');
            setDeleteTarget(null);

            if (onDataChange) {
                onDataChange(deleteTarget.id);
            } else {
                await loadWallets();
            }

        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return <Loading message="Loading wallets..." />;
    }

    return (
        <section id="wallets" className="finance-card">

            <div className="wallet-section-header">
                <h2 className="section-heading mb-0">
                    My Wallets
                </h2>

                <button
                    type="button"
                    className="btn wallet-add-btn"
                    onClick={openAddForm}
                >
                    <i className="bi bi-plus-lg me-1"></i>
                    Add Wallet
                </button>
            </div>

            {error && (
                <ErrorMessage message={error} />
            )}

            {success && (
                <SuccessMessage message={success} />
            )}

            {wallets.length === 0 ? (
                <div className="text-center py-4">
                    <i className="bi bi-wallet2 fs-1 text-secondary"></i>

                    <h3 className="h6 mt-3">
                        No wallets yet
                    </h3>

                    <p className="text-secondary small">
                        Add your first wallet to get started.
                    </p>
                </div>
            ) : (
                <div className="wallet-list dashboard-list">
                    {wallets.map(wallet => {
                        const style = getWalletStyle(wallet.type);

                        return (
                            <div
                                className="finance-item wallet-item"
                                key={wallet.id}
                            >
                                <div
                                    className={`item-icon ${style.color}`}
                                >
                                    <i
                                        className={`bi ${style.icon}`}
                                        aria-hidden="true"
                                    ></i>
                                </div>

                                <div className="item-details">
                                    <div className="item-name">
                                        {wallet.name}
                                    </div>

                                    <div className="item-description">
                                        {style.label}
                                    </div>
                                </div>

                                <div className="wallet-item-right">
                                    <div className="item-amount">
                                        {formatRupiah(
                                            Number(wallet.balance)
                                        )}
                                    </div>

                                    {showActions && (
                                        <div className="wallet-actions">

                                            <button
                                                type="button"
                                                className="wallet-action-btn"
                                                onClick={() => openEditForm(wallet)}
                                                aria-label={`Edit ${wallet.name}`}
                                                title="Edit wallet"
                                            >
                                                <i className="bi bi-pencil"></i>
                                            </button>

                                            <button
                                                type="button"
                                                className="wallet-action-btn wallet-delete-btn"
                                                onClick={() => setDeleteTarget(wallet)}
                                                aria-label={`Delete ${wallet.name}`}
                                                title="Delete wallet"
                                            >
                                                <i className="bi bi-trash"></i>
                                            </button>

                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {showForm && (
                <div className="wallet-modal-backdrop">
                    <div
                        className="wallet-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="wallet-form-title"
                    >
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h2
                                className="h5 mb-0"
                                id="wallet-form-title"
                            >
                                {selectedWallet
                                    ? 'Edit Wallet'
                                    : 'Add New Wallet'}
                            </h2>

                            <button
                                type="button"
                                className="btn-close"
                                onClick={closeForm}
                                disabled={saving}
                                aria-label="Close"
                            ></button>
                        </div>

                        <WalletForm
                            key={selectedWallet?.id ?? 'new'}
                            wallet={selectedWallet}
                            onSubmit={handleSave}
                            onCancel={closeForm}
                            saving={saving}
                        />
                    </div>
                </div>
            )}

            {deleteTarget && (
                <div className="wallet-modal-backdrop">
                    <div
                        className="wallet-modal wallet-confirm"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-wallet-title"
                    >
                        <h2 className="h5" id="delete-wallet-title">
                            Delete Wallet?
                        </h2>

                        <p className="text-secondary">
                            Are you sure you want to delete
                            {' '}
                            <strong>{deleteTarget.name}</strong>?
                            This action cannot be undone.
                        </p>
                    
                        {error && (
                            <ErrorMessage message={error} />
                        )}
                        
                        <div className="d-flex justify-content-end gap-2">
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() => setDeleteTarget(null)}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="btn btn-danger"
                                onClick={handleDelete}
                                disabled={saving}
                            >
                                {saving ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
export default Wallets;