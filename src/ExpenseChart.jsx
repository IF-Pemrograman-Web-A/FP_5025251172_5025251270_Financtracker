import { formatRupiah } from './rupiah.js';

function ExpenseChart({ categories = [] }) {
    if (categories.length === 0) {
        return (
            <div className="finance-card">
                <h2 className="section-heading">
                    Expenses by Category
                </h2>

                <p className="text-secondary text-center py-4 mb-0">
                    No expense data for this period.
                </p>
            </div>
        );
    }

    const maxExpense = Math.max(
        ...categories.map(category => Number(category.total))
    );

    return (
        <section className="finance-card expense-chart">
            <h2 className="section-heading">
                Expenses by Category
            </h2>

            <div
                className="expense-chart-list"
                role="img"
                aria-label="Bar chart showing expenses by category"
            >
                {categories.map(category => {
                    const amount = Number(category.total);
                    const width = maxExpense > 0
                        ? (amount / maxExpense) * 100
                        : 0;

                    return (
                        <div
                            className="expense-chart-item"
                            key={category.category_id}
                        >
                            <div className="expense-chart-info">
                                <span className="expense-chart-name">
                                    {category.category_name}
                                </span>

                                <strong>
                                    {formatRupiah(amount)}
                                </strong>
                            </div>

                            <div className="expense-chart-track">
                                <div
                                    className="expense-chart-bar"
                                    style={{ width: `${width}%` }}
                                ></div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

export default ExpenseChart;
