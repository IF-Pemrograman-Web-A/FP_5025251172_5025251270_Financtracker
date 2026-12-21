import { useEffect, useRef, useState } from 'react';
import TxForm from './TxForm.jsx';

export default function TxDialog({
    wallets,
    categories,
    transaction = null,
    onSave,
    onClose
}) {
    const dialogRef = useRef(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog.open) {
                dialog.close();
            }
        };
    }, []);

    async function handleSave(data, receipt) {
        setBusy(true);

        try {
            await onSave(data, receipt);
            onClose();
        } finally {
            setBusy(false);
        }
    }

    function handleCancel(event) {
        event.preventDefault();

        if (!busy) {
            onClose();
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className="tx-dialog"
            aria-labelledby="tx-dialog-title"
            onCancel={handleCancel}
        >
            <div className="d-flex justify-content-between align-items-center mb-4">

                <h4
                    id="tx-dialog-title"
                    className="fw-bold mb-0"
                >
                    {transaction
                        ? 'Edit Transaction'
                        : 'Add Transaction'}
                </h4>

                <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={onClose}
                    disabled={busy}
                />
            </div>

            <TxForm
                wallets={wallets}
                categories={categories}
                transaction={transaction}
                onSave={handleSave}
                onCancel={onClose}
            />

        </dialog>
    );
}
