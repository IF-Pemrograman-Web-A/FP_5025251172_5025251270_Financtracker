import { formatRupiah } from './rupiah.js';

function Summary({ data }) {
    const cards = [
        {
            label: 'Total Balance',
            value: data.total_balance,
            className: 'balance-card'
        },
        {
            label: 'Income',
            value: data.total_income,
            className: 'income-text'
        },
        {
            label: 'Expenses',
            value: data.total_expenses,
            className: 'expense-text'
        }
    ];

    return (
        <div className="row g-3 mt-2 mb-4">
            {cards.map(card => (
                <div className="col-12 col-md-4" key={card.label}>
                    <div className={`finance-card ${card.className}`}>
                        <p className="card-label">
                            {card.label}
                        </p>

                        <p className="card-amount">
                            {formatRupiah(Number(card.value))}
                        </p>
                    </div>
                </div>
            ))}
        </div>
    );
}

export default Summary;
