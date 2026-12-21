import { useEffect, useState } from 'react';
import Layout from './Layout.jsx';
import Login from './Login.jsx';
import { useSession } from './useSession.js';
import { Loading } from './Feedback.jsx';
import Wallets from './Wallets.jsx';
import { formatRupiah } from './rupiah.js';
import { apiRequest } from './api.js';
import Categories from './Categories.jsx';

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

function App() {
  const { user, loading, logout } = useSession();

  const [totalBalance, setTotalBalance] = useState(0);

  useEffect(() => {
    if (!user) return;

    apiRequest('/balance.php')
      .then(response => {
        setTotalBalance(Number(response.total_balance));
      })
      .catch(error => {
        console.error('Failed to load balance:', error);
      });
  }, [user]);

  if (loading) {
    return (
      <Loading message="Checking your session..." />
    );
  }

  if (!user) {
    return <Login />;
  }

  const totalIncome = transactions
    .filter(item => item.kind === 'income')
    .reduce((total, item) => total + item.amount, 0);

  const totalExpenses = transactions
    .filter(item => item.kind === 'expense')
    .reduce((total, item) => total + item.amount, 0);

  return (
    <Layout onLogout={logout} user={user}>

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

      <div className="row g-4 align-items-stretch">

        <section
          id="transactions"
          className="col-12 col-lg-7"
        >
          <div className="finance-card">

            <div className="dashboard-card-header">
              <h2 className="section-heading mb-0">
                Recent Transactions
              </h2>
            </div>

            <div className="dashboard-list">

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
          </div>
        </section>

        <section className="col-12 col-lg-5">
          <Wallets onBalanceChange={setTotalBalance} />
        </section>

      <section className="col-12">
          <Categories />
      </section>

      </div>

    </Layout>
  );
}

export default App;
