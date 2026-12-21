import { useEffect, useRef, useState } from 'react';
import { apiRequest } from './api.js';

const MAX_RECEIPT_SIZE = 2 * 1024 * 1024;

export default function Receipt({
    transaction = null,
    value,
    onChange,
    disabled = false
}) {
    const inputRef = useRef(null);
    const [preview, setPreview] = useState(null);
    const [error, setError] = useState('');

    const file = value.file;

    const hasSavedReceipt =
        Number(transaction?.has_receipt) === 1;

    const existingId =
        hasSavedReceipt && !value.remove && !file
            ? transaction.id
            : null;

    const previewKey = file || existingId;

    useEffect(() => {
        if (!previewKey) return;

        let active = true;
        let reader;

        function readPreview(blob) {
            if (!active) return;

            reader = new FileReader();

            reader.onload = () => {
                if (active) {
                    setPreview({
                        key: previewKey,
                        url: reader.result,
                        error: ''
                    });
                }
            };

            reader.onerror = () => {
                if (active) {
                    setPreview({
                        key: previewKey,
                        url: '',
                        error: 'Could not display receipt.'
                    });
                }
            };

            reader.readAsDataURL(blob);
        }

        if (file) {
            readPreview(file);
        } else {
            apiRequest('/receipt.php', {
                params: { transaction_id: existingId },
                responseType: 'blob'
            })
                .then(readPreview)
                .catch(err => {
                    if (active) {
                        setPreview({
                            key: previewKey,
                            url: '',
                            error: err.message
                        });
                    }
                });
        }

        return () => {
            active = false;

            if (reader?.readyState === FileReader.LOADING) {
                reader.abort();
            }
        };
    }, [file, existingId, previewKey]);

    function handleFileChange(event) {
        const selected = event.target.files?.[0];

        event.target.value = '';

        if (!selected) return;

        setError('');

        if (!['image/jpeg', 'image/png'].includes(selected.type)) {
            setError('Only JPG and PNG images are allowed.');
            return;
        }

        if (selected.size > MAX_RECEIPT_SIZE) {
            setError('Receipt must not exceed 2 MB.');
            return;
        }

        onChange({
            file: selected,
            remove: false
        });
    }

    function handleRemove() {
        setError('');

        onChange({
            file: null,
            remove: hasSavedReceipt
        });
    }

    const currentPreview =
        preview?.key === previewKey ? preview : null;

    return (
        <div className="mb-4">

            <label className="form-label">
                Receipt
                <span className="text-secondary ms-1">
                    (optional)
                </span>
            </label>

            <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleFileChange}
                disabled={disabled}
                hidden
            />

            {previewKey ? (
                <div className="receipt-preview">

                    {currentPreview?.url ? (
                        <img
                            src={currentPreview.url}
                            alt="Receipt preview"
                            className="receipt-image"
                        />
                    ) : (
                        <p className="small text-secondary m-3">
                            {currentPreview?.error ||
                                'Loading receipt...'}
                        </p>
                    )}

                    <div className="receipt-actions">
                        <button
                            type="button"
                            className="receipt-action-btn"
                            onClick={() => inputRef.current?.click()}
                            disabled={disabled}
                        >
                            <i className="bi bi-image me-1"></i>
                            Change
                        </button>

                        <button
                            type="button"
                            className="receipt-action-btn text-danger"
                            onClick={handleRemove}
                            disabled={disabled}
                        >
                            <i className="bi bi-trash me-1"></i>
                            Remove
                        </button>
                    </div>

                </div>
            ) : (
                <button
                    type="button"
                    className="receipt-upload-area"
                    onClick={() => inputRef.current?.click()}
                    disabled={disabled}
                >
                    <i className="bi bi-cloud-arrow-up"></i>

                    <span>Upload receipt</span>

                    <small>
                        JPG or PNG, maximum 2 MB
                    </small>
                </button>
            )}

            {value.remove && hasSavedReceipt && (
                <div className="small text-secondary mt-2">
                    Receipt will be removed when saved.

                    <button
                        type="button"
                        className="btn btn-link btn-sm"
                        disabled={disabled}
                        onClick={() => onChange({
                            file: null,
                            remove: false
                        })}
                    >
                        Undo
                    </button>
                </div>
            )}

            {error && (
                <p className="text-danger small mt-2 mb-0">
                    {error}
                </p>
            )}

        </div>
    );
}
