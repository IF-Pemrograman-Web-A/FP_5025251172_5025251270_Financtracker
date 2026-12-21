import { useEffect, useState } from 'react';
import Layout from './Layout.jsx';
import Login from './Login.jsx';
import { useSession } from './useSession.js';
import { Loading } from './Feedback.jsx';
import Wallets from './Wallets.jsx';
import TxDialog from './TxDialog.jsx';
import History from './History.jsx';
import { formatRupiah } from './rupiah.js';
import { apiRequest } from './api.js';
import Categories from './Categories.jsx';

function App() {
  const { user, loading, logout } = useSession();

  const [totalBalance, setTotalBalance] = useState(0);
  const [history, setHistory] = useState(null);
  const [txDialog, setTxDialog] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [openingForm, setOpeningForm] = useState(false);
  const [actionError, setActionError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  // Load total balance
  useEffect(() => {
    if (!user) return;

    let active = true;

    apiRequest('/balance.php')
      .then(response => {
        if (active) {
          setTotalBalance(Number(response.total_balance));
        }
      })
      .catch(error => {
        console.error('Failed to load balance:', error);
      });

    return () => {
      active = false;
    };
  }, [user]);

  // Load transactions
  useEffect(() => {
    if (!user) return;

    let active = true;

    apiRequest('/transactions.php')
      .then(response => {
        if (active) {
          setHistory({
            userId: user.id,
            transactions: response.transactions || [],
            error: ''
          });
        }
      })
      .catch(error => {
        if (active) {
          setHistory({
            userId: user.id,
            transactions: [],
            error: error.message
          });
        }
      });

    return () => {
      active = false;
    };
  }, [user, refreshKey]);

  // Open add or edit transaction form
  async function openTransactionForm(transaction = null) {
    if (openingForm || deletingId !== null) return;

    setActionError('');
    setSuccessMessage('');
    setOpeningForm(true);

    try {
      const [walletResponse, categoryResponse] =
        await Promise.all([
          apiRequest('/wallets.php'),
          apiRequest('/categories.php')
        ]);

      setTxDialog({
        transaction: transaction,
        wallets: walletResponse.wallets || [],
        categories: categoryResponse.categories || []
      });
    } catch (error) {
      setActionError(error.message);
    } finally {
      setOpeningForm(false);
    }
  }

  // Add or update transaction
  async function handleSaveTransaction(data) {
    const transaction = txDialog?.transaction;

    if (transaction) {
      await apiRequest('/transactions.php', {
        method: 'PUT',
        params: { id: transaction.id },
        body: data
      });

      setSuccessMessage('Transaction updated successfully.');
    } else {
      await apiRequest('/transactions.php', {
        method: 'POST',
        body: data
      });

      setSuccessMessage(
        'Transaction added successfully.'
      );
    }

    setHistory(null);
    setRefreshKey(previous => previous + 1);
  }

  // Delete transaction
  async function handleDeleteTransaction(transaction) {
    if (deletingId !== null || openingForm) return;

    const confirmed = window.confirm('Are you sure you want to delete this transaction?');

    if (!confirmed) return;

    setActionError('');
    setSuccessMessage('');
    setDeletingId(transaction.id);

    try {
      await apiRequest('/transactions.php', {
        method: 'DELETE',
        params: { id: transaction.id }
      });

      setSuccessMessage(
        'Transaction deleted successfully.'
      );

      setHistory(null);
      setRefreshKey(previous => previous + 1);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setDeletingId(null);
    }
  }

  // Check user session
  if (loading) {
    return (
      <Loading message="Checking your session..." />
    );
  }

  if (!user) {
    return <Login />;
  }

  const currentHistory = history?.userId === user.id ? history : null;
  const transactions = currentHistory?.transactions || [];

  const historyLoading = currentHistory === null;
  const historyError = currentHistory?.error || '';

  const totalIncome = transactions
    .filter(item => item.kind === 'income')
    .reduce((total, item) => total + Number(item.amount), 0);

  const totalExpenses = transactions
    .filter(item => item.kind === 'expense')
    .reduce((total, item) => total + Number(item.amount), 0);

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
              <p className="card-label">
                Total Balance
              </p>

              <p className="card-amount">
                {formatRupiah(totalBalance)}
              </p>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="finance-card">
              <p className="card-label">
                Income
              </p>

              <p className="card-amount income-text">
                {historyLoading || historyError
                  ? '—'
                  : formatRupiah(totalIncome)}
              </p>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="finance-card">
              <p className="card-label">
                Expenses
              </p>

              <p className="card-amount expense-text">
                {historyLoading || historyError
                  ? '—'
                  : formatRupiah(totalExpenses)}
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

              <button
                type="button"
                className="btn wallet-add-btn"
                onClick={() => openTransactionForm()}
                disabled={
                  openingForm || deletingId !== null
                }
              >
                <i className="bi bi-plus-lg me-1"></i>

                {openingForm
                  ? 'Loading...'
                  : 'Add Transaction'}
              </button>
            </div>

            {actionError && (
              <div className="alert alert-danger mt-3">
                {actionError}
              </div>
            )}

            {successMessage && (
              <div className="alert alert-success mt-3">
                {successMessage}
              </div>
            )}

            <div className="dashboard-list">
              <History
                transactions={transactions}
                loading={historyLoading}
                error={historyError}
                onEdit={openTransactionForm}
                onDelete={handleDeleteTransaction}
              />
            </div>

            {txDialog && (
              <TxDialog
                wallets={txDialog.wallets}
                categories={txDialog.categories}
                transaction={txDialog.transaction}
                onSave={handleSaveTransaction}
                onClose={() => setTxDialog(null)}
              />
            )}

          </div>
        </section>

        <section className="col-12 col-lg-5">
          <Wallets
            onBalanceChange={setTotalBalance}
            refreshKey={refreshKey}
          />
        </section>

      <section className="col-12">
          <Categories />
      </section>

      </div>

    </Layout>
  );
}

export default App;
