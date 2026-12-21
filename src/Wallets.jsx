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

function Wallets({ onBalanceChange }) {
    const [wallets, setWallets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [showForm, setShowForm] = useState(false);
    const [selectedWallet, setSelectedWallet] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const loadWallets = useCallback(async () => {
        try {
            const response = await apiRequest('/wallets.php');
            const data = response.wallets || [];

            setError('');
            setWallets(data);

            onBalanceChange(
                data.reduce((total, wallet) => total + Number(wallet.balance), 0)
            );
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [onBalanceChange]);

    useEffect(() => {
        loadWallets();
    }, [loadWallets]);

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
            await loadWallets();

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
            await loadWallets();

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
        <section id="wallets">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-3">
                <div>
                    <h2 className="section-heading mb-1">
                        My Wallets
                    </h2>

                    <p className="text-secondary small mb-0">
                        Manage your cash, bank and digital wallets.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn btn-success"
                    onClick={openAddForm}
                >
                    <i className="bi bi-plus-lg me-2"></i>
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
                <div className="finance-card text-center py-5">
                    <i className="bi bi-wallet2 fs-1 text-secondary"></i>

                    <h3 className="h5 mt-3">
                        No wallets yet
                    </h3>

                    <p className="text-secondary">
                        Add your first wallet to start tracking your money.
                    </p>

                    <button
                        type="button"
                        className="btn btn-success"
                        onClick={openAddForm}
                    >
                        Add Your First Wallet
                    </button>
                </div>
            ) : (
                <div className="row g-3">
                    {wallets.map(wallet => {
                        const style = getWalletStyle(wallet.type);

                        return (
                            <div
                                className="col-12 col-md-6 col-lg-4"
                                key={wallet.id}
                            >
                                <div className="finance-card wallet-card">
                                    <div className="d-flex justify-content-between align-items-start">
                                        <div className={`item-icon ${style.color}`}>
                                            <i
                                                className={`bi ${style.icon}`}
                                                aria-hidden="true"
                                            ></i>
                                        </div>

                                        <div className="dropdown">
                                            <button
                                                type="button"
                                                className="btn btn-light btn-sm"
                                                onClick={() =>
                                                    openEditForm(wallet)
                                                }
                                                aria-label={`Edit ${wallet.name}`}
                                            >
                                                <i className="bi bi-pencil"></i>
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-outline-danger btn-sm ms-2"
                                                onClick={() =>
                                                    setDeleteTarget(wallet)
                                                }
                                                aria-label={`Delete ${wallet.name}`}
                                            >
                                                <i className="bi bi-trash"></i>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="mt-4">
                                        <span className="wallet-type">
                                            {style.label}
                                        </span>

                                        <h3 className="wallet-name">
                                            {wallet.name}
                                        </h3>

                                        <p className="wallet-balance">
                                            {formatRupiah(Number(wallet.balance))}
                                        </p>

                                        <p className="wallet-opening">
                                            Opening balance: {formatRupiah(
                                                Number(wallet.opening_balance)
                                            )}
                                        </p>
                                    </div>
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