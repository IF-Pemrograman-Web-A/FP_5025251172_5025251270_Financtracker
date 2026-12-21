import { formatRupiah } from './rupiah.js';

function getTransactionStyle(transaction) {
    const styles = {
        'shopping-cart': {
            icon: 'bi-cart3',
            color: 'icon-yellow'
        },

        wallet: {
            icon: 'bi-briefcase',
            color: 'icon-pink'
        },

        gift: {
            icon: 'bi-gift',
            color: 'icon-purple'
        },

        food: {
            icon: 'bi-cup-hot',
            color: 'icon-yellow'
        },

        transport: {
            icon: 'bi-bus-front',
            color: 'icon-blue'
        },

        home: {
            icon: 'bi-house',
            color: 'icon-brown'
        }
    };

    return styles[transaction.icon] || (
        transaction.kind === 'income'
            ? {
                icon: 'bi-arrow-down-left',
                color: 'icon-green'
            }
            : {
                icon: 'bi-arrow-up-right',
                color: 'icon-pink'
            }
    );
}

function TxRow({ transaction, onEdit, onDelete }) {
    const style = getTransactionStyle(transaction);

    return (
        <div className="finance-item">

            <div className={`item-icon ${style.color}`}>
                <i
                    className={`bi ${style.icon}`}
                    aria-hidden="true"
                ></i>
            </div>

            <div className="item-details">
                <div className="item-name">
                    {transaction.category_name}
                </div>

                <div className="item-description">
                    {transaction.wallet_name}
                </div>
            </div>

            <div className="wallet-item-right">

                <div className="item-amount">
                    {transaction.kind === 'income' ? '+' : '-'}
                    {formatRupiah(Number(transaction.amount))}
                </div>

                {(onEdit || onDelete) && (
                    <div className="wallet-actions">

                        {onEdit && (
                            <button
                                type="button"
                                className="wallet-action-btn"
                                onClick={() => onEdit(transaction)}
                                aria-label="Edit transaction"
                                title="Edit transaction"
                            >
                                <i className="bi bi-pencil"></i>
                            </button>
                        )}

                        {onDelete && (
                            <button
                                type="button"
                                className="wallet-action-btn wallet-delete-btn"
                                onClick={() => onDelete(transaction)}
                                aria-label="Delete transaction"
                                title="Delete transaction"
                            >
                                <i className="bi bi-trash"></i>
                            </button>
                        )}

                    </div>
                )}
            </div>

        </div>
    );
}

export default TxRow;
