import TxRow from './TxRow.jsx';
import { Loading, ErrorMessage } from './Feedback.jsx';

function formatDate(date) {
    return new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    }).format(new Date(`${date}T00:00:00`));
}

function History({
    transactions = [],
    loading = false,
    error = '',
    onEdit,
    onDelete
}) {
    if (loading) {
        return <Loading message="Loading transactions..." />;
    }

    if (error) {
        return <ErrorMessage message={error} />;
    }

    if (transactions.length === 0) {
        return (
            <div className="text-center py-4">
                <i className="bi bi-receipt fs-1 text-secondary"></i>

                <h3 className="h6 mt-3">
                    No transactions yet
                </h3>

                <p className="text-secondary small">
                    Your transactions will appear here.
                </p>
            </div>
        );
    }

    const sortedTransactions = [...transactions].sort(
        (a, b) =>
            b.tx_date.localeCompare(a.tx_date) ||
            Number(b.id) - Number(a.id)
    );

    const groupedTransactions = sortedTransactions.reduce(
        (groups, transaction) => {
            const date = transaction.tx_date;

            if (!groups[date]) {
                groups[date] = [];
            }

            groups[date].push(transaction);

            return groups;
        }, {}
    );

    return (
        <div className="transaction-history">

            {Object.entries(groupedTransactions).map(
                ([date, items]) => (
                    <div className="history-group" key={date}>

                        <div className="history-date">
                            {formatDate(date)}
                        </div>

                        {items.map(transaction => (
                            <TxRow
                                key={transaction.id}
                                transaction={transaction}
                                onEdit={onEdit}
                                onDelete={onDelete}
                            />
                        ))}

                    </div>
                )
            )}

        </div>
    );
}

export default History;
