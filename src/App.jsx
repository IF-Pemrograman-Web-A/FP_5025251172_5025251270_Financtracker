import Layout from './Layout.jsx';

const wallets = [
  {
    id: 1,
    name: 'Cash',
    description: 'Cash wallet',
    balance: 500000,
    icon: 'bi-cash-stack',
    color: 'icon-green'
  },
  {
    id: 2,
    name: 'Bank Account',
    description: 'Bank wallet',
    balance: 136000,
    icon: 'bi-bank',
    color: 'icon-blue'
  },
  {
    id: 3,
    name: 'E-wallet',
    description: 'Digital wallet',
    balance: 0,
    icon: 'bi-phone',
    color: 'icon-purple'
  }
];

const transactions = [
  {
    id: 1,
    name: 'Groceries',
    wallet: 'Bank Account',
    amount: 364000,
    kind: 'expense',
    icon: 'bi-cart3',
    color: 'icon-yellow'
  },
  {
    id: 2,
    name: 'Salary',
    wallet: 'Bank Account',
    amount: 500000,
    kind: 'income',
    icon: 'bi-briefcase',
    color: 'icon-pink'
  }
];

function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
}

function App() {
  const totalBalance = wallets.reduce(
    (total, wallet) => total + wallet.balance, 0
  );

  const totalIncome = transactions
    .filter(item => item.kind === 'income')
    .reduce((total, item) => total + item.amount, 0);

  const totalExpenses = transactions
    .filter(item => item.kind === 'expense')
    .reduce((total, item) => total + item.amount, 0);

  return (
    <Layout>
      <section id="overview">
        <h1 className="page-heading">Overview</h1>

        <p className="page-description">
          Track your finances in one place.
        </p>

        <div className="row g-3 mt-2 mb-4">

          <div className="col-12 col-md-4">
            <div className="finance-card balance-card">
              <p className="card-label">Total Balance</p>

              <p className="card-amount">
                {formatRupiah(totalBalance)}
              </p>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="finance-card">
              <p className="card-label">Income</p>

              <p className="card-amount income-text">
                {formatRupiah(totalIncome)}
              </p>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="finance-card">
              <p className="card-label">Expenses</p>

              <p className="card-amount expense-text">
                {formatRupiah(totalExpenses)}
              </p>
            </div>
          </div>

        </div>
      </section>

      <div className="row g-4">

        <section
          id="transactions"
          className="col-12 col-lg-7"
        >
          <div className="finance-card">
            <h2 className="section-heading">
              Recent Transactions
            </h2>

            {transactions.map(transaction => (
              <div
                className="finance-item"
                key={transaction.id}
              >
                <div
                  className={`item-icon ${transaction.color}`}
                >
                  <i
                    className={`bi ${transaction.icon}`}
                    aria-hidden="true"
                  ></i>
                </div>

                <div className="item-details">
                  <div className="item-name">
                    {transaction.name}
                  </div>

                  <div className="item-description">
                    {transaction.wallet}
                  </div>
                </div>

                <div className="item-amount">
                  {transaction.kind === 'income' ? '+' : '-'}
                  {formatRupiah(transaction.amount)}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          id="wallets"
          className="col-12 col-lg-5"
        >
          <div className="finance-card">
            <h2 className="section-heading">
              My Wallets
            </h2>

            {wallets.map(wallet => (
              <div
                className="finance-item"
                key={wallet.id}
              >
                <div
                  className={`item-icon ${wallet.color}`}
                >
                  <i
                    className={`bi ${wallet.icon}`}
                    aria-hidden="true"
                  ></i>
                </div>

                <div className="item-details">
                  <div className="item-name">
                    {wallet.name}
                  </div>

                  <div className="item-description">
                    {wallet.description}
                  </div>
                </div>

                <div className="item-amount">
                  {formatRupiah(wallet.balance)}
                </div>
              </div>
            ))}
          </div>
        </section>

      </div>
    </Layout>
  );
}

export default App;
