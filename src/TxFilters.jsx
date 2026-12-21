function TxFilters({
    filters,
    wallets = [],
    onChange,
    onReset
}) {
    return (
        <div className="row g-3">

            <div className="col-12 col-sm-6">
                <span className="form-label d-block">
                    Transaction Type
                </span>

                <div className="tx-type-group d-flex p-1">
                    {[
                        { value: '', label: 'All' },
                        { value: 'income', label: 'Income' },
                        { value: 'expense', label: 'Expense' }
                    ].map(type => (
                        <button
                            key={type.label}
                            type="button"
                            className={`tx-type-btn btn btn-sm border-0 py-1 px-2 ${
                                filters.kind === type.value
                                    ? type.value
                                        ? `active-${type.value}`
                                        : 'bg-white text-dark shadow-sm'
                                    : ''
                            }`}
                            onClick={() =>
                                onChange('kind', type.value)
                            }
                            aria-pressed={
                                filters.kind === type.value
                            }
                        >
                            {type.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="col-12 col-sm-6">
                <label
                    className="form-label"
                    htmlFor="filter-wallet"
                >
                    Wallet
                </label>

                <select
                    id="filter-wallet"
                    className="form-select"
                    value={filters.walletId}
                    onChange={event =>
                        onChange('walletId', event.target.value)
                    }
                >
                    <option value="">All Wallets</option>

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

            <div className="col-12 col-sm-6">
                <label
                    className="form-label"
                    htmlFor="filter-start-date"
                >
                    Start Date
                </label>

                <input
                    id="filter-start-date"
                    type="date"
                    className="form-control"
                    value={filters.startDate}
                    onChange={event =>
                        onChange('startDate', event.target.value)
                    }
                />
            </div>

            <div className="col-12 col-sm-6">
                <label
                    className="form-label"
                    htmlFor="filter-end-date"
                >
                    End Date
                </label>

                <input
                    id="filter-end-date"
                    type="date"
                    className="form-control"
                    value={filters.endDate}
                    onChange={event =>
                        onChange('endDate', event.target.value)
                    }
                />
            </div>

            <div className="col-12 d-flex justify-content-end">
                <button
                    type="button"
                    className="btn btn-sm text-secondary border-0 p-0"
                    onClick={onReset}
                >
                    <i className="bi bi-arrow-counterclockwise me-1"></i>
                    Reset Filters
                </button>
            </div>

        </div>
    );
}

export default TxFilters;
