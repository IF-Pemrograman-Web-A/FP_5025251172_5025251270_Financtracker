import { useState, useRef } from 'react';
import Receipt from './Receipt.jsx';

function getToday() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

export default function TxForm({
    wallets = [],
    categories = [],
    transaction = null,
    onSave,
    onCancel
}) {
    const [form, setForm] = useState({
        kind: transaction?.kind ?? 'expense',
        wallet_id: transaction?.wallet_id ?? '',
        category_id: transaction?.category_id ?? '',
        amount: transaction?.amount ?? '',
        tx_date: transaction?.tx_date ?? getToday(),
        note: transaction?.note ?? ''
    });

    const [receipt, setReceipt] = useState({
        file: null,
        remove: false
    });

    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const submitting = useRef(false);

    const filteredCategories = categories.filter(
        category => category.kind === form.kind
    );

    function handleChange(event) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));
    }

    function changeKind(kind) {
        setForm(previous => ({
            ...previous,
            kind,
            category_id: ''
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (submitting.current) return;

        setError('');

        const amount = Number(form.amount);

        if (!Number.isSafeInteger(amount) || amount <= 0) {
            setError('Please enter a valid amount.');
            return;
        }

        const validWallet = wallets.some(
            wallet => String(wallet.id) === String(form.wallet_id)
        );

        const validCategory = filteredCategories.some(
            category => String(category.id) === String(form.category_id)
        );

        if (!validWallet || !validCategory || !form.tx_date) {
            setError('Please complete all required fields.');
            return;
        }

        submitting.current = true;
        setSaving(true);

        try {
            await onSave({
                ...form,
                wallet_id: Number(form.wallet_id),
                category_id: Number(form.category_id),
                amount,
                note: form.note.trim()
            }, receipt);
        } catch (err) {
            setError(err.message || 'Failed to save transaction.');
        } finally {
            submitting.current = false;
            setSaving(false);
        }
    }

    return (
        <form onSubmit={handleSubmit}>

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                </div>
            )}

            <div className="mb-3">
                <label className="form-label">
                    Transaction Type
                </label>

                <div
                    className="tx-type-group"
                    role="group"
                    aria-label="Transaction type"
                >
                    <button
                        type="button"
                        aria-pressed={form.kind === 'expense'}
                        className={
                            form.kind === 'expense'
                                ? 'tx-type-btn active-expense'
                                : 'tx-type-btn'
                        }
                        onClick={() => changeKind('expense')}
                    >
                        <i className="bi bi-arrow-up-right me-2"></i>
                        Expense
                    </button>

                    <button
                        type="button"
                        aria-pressed={form.kind === 'income'}
                        className={
                            form.kind === 'income'
                                ? 'tx-type-btn active-income'
                                : 'tx-type-btn'
                        }
                        onClick={() => changeKind('income')}
                    >
                        <i className="bi bi-arrow-down-left me-2"></i>
                        Income
                    </button>
                </div>
            </div>

            <div className="row">

                <div className="col-md-6 mb-3">
                    <label
                        htmlFor="wallet_id"
                        className="form-label"
                    >
                        Wallet
                    </label>

                    <select
                        id="wallet_id"
                        name="wallet_id"
                        className="form-select"
                        value={form.wallet_id}
                        onChange={handleChange}
                        required
                    >
                        <option value="">Select wallet</option>

                        {wallets.map(wallet => (
                            <option
                                key={wallet.id}
                                value={wallet.id}
                            >
                                {wallet.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="col-md-6 mb-3">
                    <label
                        htmlFor="category_id"
                        className="form-label"
                    >
                        Category
                    </label>

                    <select
                        id="category_id"
                        name="category_id"
                        className="form-select"
                        value={form.category_id}
                        onChange={handleChange}
                        required
                    >
                        <option value="">Select category</option>

                        {filteredCategories.map(category => (
                            <option
                                key={category.id}
                                value={category.id}
                            >
                                {category.name}
                            </option>
                        ))}
                    </select>
                </div>

            </div>

            <div className="mb-3">
                <label htmlFor="amount" className="form-label">
                    Amount (Rp)
                </label>

                <input
                    id="amount"
                    name="amount"
                    type="number"
                    className="form-control"
                    placeholder="0"
                    min="1"
                    step="1"
                    value={form.amount}
                    onChange={handleChange}
                    required
                />
            </div>

            <div className="mb-3">
                <label htmlFor="tx_date" className="form-label">
                    Date
                </label>

                <input
                    id="tx_date"
                    name="tx_date"
                    type="date"
                    className="form-control"
                    value={form.tx_date}
                    onChange={handleChange}
                    required
                />
            </div>

            <div className="mb-4">
                <label htmlFor="note" className="form-label">
                    Note
                </label>

                <textarea
                    id="note"
                    name="note"
                    className="form-control"
                    rows="3"
                    placeholder="Add a note (optional)"
                    value={form.note}
                    onChange={handleChange}
                />
            </div>

            <Receipt
                transaction={transaction}
                value={receipt}
                onChange={setReceipt}
                disabled={saving}
            />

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
                    className="btn tx-save-btn"
                    disabled={saving}
                >
                    {saving ? 'Saving...' : 'Save Transaction'}
                </button>
            </div>

        </form>
    );
}
