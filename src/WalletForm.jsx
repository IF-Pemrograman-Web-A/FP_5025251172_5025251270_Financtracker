import { useState } from 'react';
function WalletForm({
    wallet,
    onSubmit,
    onCancel,
    saving
}) {
    const [name, setName] = useState(wallet?.name || '');
    const [type, setType] = useState(wallet?.type || 'cash');
    const [openingBalance, setOpeningBalance] = useState(
        wallet?.opening_balance ?? 0
    );

    function handleSubmit(event) {
        event.preventDefault();

        onSubmit({
            name: name.trim(),
            type,
            opening_balance: Number(openingBalance)
        });
    }

    return (
        <form onSubmit={handleSubmit}>
            <div className="mb-3">
                <label htmlFor="wallet-name" className="form-label">
                    Wallet Name
                </label>

                <input
                    id="wallet-name"
                    type="text"
                    className="form-control"
                    value={name}
                    onChange={event => setName(event.target.value)}
                    maxLength={100}
                    required
                />
            </div>

            <div className="mb-3">
                <label htmlFor="wallet-type" className="form-label">
                    Wallet Type
                </label>

                <select
                    id="wallet-type"
                    className="form-select"
                    value={type}
                    onChange={event => setType(event.target.value)}
                    required
                >
                    <option value="cash">Cash</option>
                    <option value="bank">Bank</option>
                    <option value="ewallet">E-wallet</option>
                </select>
            </div>

            <div className="mb-4">
                <label
                    htmlFor="wallet-balance"
                    className="form-label"
                >
                    Opening Balance (IDR)
                </label>

                <input
                    id="wallet-balance"
                    type="number"
                    className="form-control"
                    min="0"
                    step="1"
                    value={openingBalance}
                    onChange={event =>
                        setOpeningBalance(event.target.value)
                    }
                    required
                />
            </div>

            <div className="d-flex justify-content-end gap-2">
                <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={onCancel}
                    disabled={saving}
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    className="btn btn-success"
                    disabled={saving}
                >
                    {saving
                        ? 'Saving...'
                        : wallet
                            ? 'Save Changes'
                            : 'Add Wallet'}
                </button>
            </div>
        </form>
    );
}
export default WalletForm;