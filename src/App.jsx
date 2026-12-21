import { useEffect, useState } from 'react';
import Layout from './Layout.jsx';
import Login from './Login.jsx';
import { useSession } from './useSession.js';
import { Loading } from './Feedback.jsx';
import Wallets from './Wallets.jsx';
import TxDialog from './TxDialog.jsx';
import History from './History.jsx';
import { apiRequest } from './api.js';
import Categories from './Categories.jsx';
import TxFilters from './TxFilters.jsx';
import Summary from './Summary.jsx';
import ExpenseChart from './ExpenseChart.jsx';

const initialFilters = {
  kind: '',
  walletId: '',
  startDate: '',
  endDate: ''
};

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
  const [filters, setFilters] = useState(initialFilters);
  const [showFilters, setShowFilters] = useState(false);
  const [filterWallets, setFilterWallets] = useState([]);
  const [filterError, setFilterError] = useState('');
  const [summaryState, setSummaryState] = useState(null);
  const invalidDateRange =
    filters.startDate &&
    filters.endDate &&
    filters.startDate > filters.endDate;

  const summaryKey = JSON.stringify([
    user?.id,
    filters.walletId,
    filters.startDate,
    filters.endDate,
    refreshKey,
    totalBalance
  ]);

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

  // Load wallets for transaction filters
  useEffect(() => {
    if (!user || !showFilters) return;

    let active = true;

    apiRequest('/wallets.php')
      .then(response => {
        if (active) {
          setFilterWallets(response.wallets || []);
          setFilterError('');
        }
      })
      .catch(error => {
        if (active) {
          setFilterError(error.message);
        }
      });

    return () => {
      active = false;
    };
  }, [user, showFilters, refreshKey]);

  // Load financial summary
  useEffect(() => {
      if (!user || invalidDateRange) return;

      let active = true;

      apiRequest('/summary.php', {
          params: {
              wallet_id: filters.walletId,
              from: filters.startDate,
              to: filters.endDate
          }
      })
          .then(response => {
              if (active) {
                  setSummaryState({
                      key: summaryKey,
                      data: response
                  });
              }
          })
          .catch(error => {
              if (active) {
                  setSummaryState({
                      key: summaryKey,
                      error: error.message
                  });
              }
          });

    return () => {
        active = false;
    };
    }, [
      user?.id,
      filters.walletId,
      filters.startDate,
      filters.endDate,
      refreshKey,
      totalBalance,
      invalidDateRange
  ]);

  // Update transaction filters
  function handleFilterChange(field, value) {
    setFilters(previous => ({
      ...previous,
      ...(typeof field === 'string'
        ? { [field]: value }
        : field)
    }));
  }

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
  async function handleSaveTransaction(data, receipt) {
    const transaction = txDialog?.transaction;

    let transactionId;

    setActionError('');
    setSuccessMessage('');

    if (transaction) {
        await apiRequest('/transactions.php', {
            method: 'PUT',
            params: { id: transaction.id },
            body: data
        });

        transactionId = transaction.id;

        setSuccessMessage(
            'Transaction updated successfully.'
        );
    } else {
        const response = await apiRequest('/transactions.php', {
            method: 'POST',
            body: data
        });

        transactionId = response.id;

        setSuccessMessage('Transaction added successfully.');
    }

    try {
        if (receipt?.file) {
            const formData = new FormData();

            formData.append('receipt', receipt.file);

            await apiRequest('/receipt.php', {
                method: 'POST',
                params: {
                    transaction_id: transactionId
                },
                body: formData
            });
        } else if (receipt?.remove) {
            await apiRequest('/receipt.php', {
                method: 'DELETE',
                params: {
                    transaction_id: transactionId
                }
            });
        }
    } catch (error) {
        setActionError(
            `Transaction saved, but receipt update failed: ${
                error.message
            }. Open Edit Transaction to try again.`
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
  const currentSummary = summaryState?.key === summaryKey
    ? summaryState
    : null;

  const summaryLoading = currentSummary === null;
  const summaryError = currentSummary?.error || '';
  const summaryData = currentSummary?.data || null;

  const hasActiveFilters = Object.values(filters)
  .some(value => value !== '');

  const filteredTransactions = transactions.filter(transaction => {
    const matchesKind = !filters.kind || transaction.kind === filters.kind;
    const matchesWallet = !filters.walletId || String(transaction.wallet_id) === String(filters.walletId);
    const matchesStartDate = !filters.startDate || transaction.tx_date >= filters.startDate;
    const matchesEndDate = !filters.endDate || transaction.tx_date <= filters.endDate;

    return (
      matchesKind && matchesWallet && matchesStartDate && matchesEndDate
    );
  });

  return (
    <Layout onLogout={logout} user={user}>

      <section id="overview">
        <h1 className="page-heading">Overview</h1>

        <p className="page-description">
          Track your finances in one place.
        </p>

        {invalidDateRange ? (
          <div className="alert alert-warning">
            End date cannot be earlier than start date.
          </div>
        ) : summaryLoading ? (
            <div className="finance-card text-center py-4">
                Loading summary...
            </div>
        ) : summaryError ? (
            <div className="alert alert-danger">
                {summaryError}
            </div>
        ) : (
            <Summary data={summaryData} />
        )}
      </section>
      
      {!invalidDateRange &&
          !summaryLoading &&
          !summaryError &&
          summaryData && (
              <section className="mb-4">
                  <ExpenseChart
                      categories={summaryData.expenses_by_category}
                  />
              </section>
          )}
          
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

              <div className="transaction-header-actions">
                <button
                  type="button"
                  className={`btn tx-filter-btn ${
                    showFilters || hasActiveFilters ? 'active' : ''
                  }`}
                  onClick={() => setShowFilters(!showFilters)}
                  aria-expanded={showFilters}
                >
                  <i className="bi bi-sliders me-1"></i>
                  Filters

                  {hasActiveFilters && (
                    <span className="filter-indicator"></span>
                  )}
                </button>

                <button
                  type="button"
                  className="btn wallet-add-btn"
                  onClick={() => openTransactionForm()}
                  disabled={openingForm || deletingId !== null}
                >
                  <i className="bi bi-plus-lg me-1"></i>

                  {openingForm
                    ? 'Loading...'
                    : 'Add Transaction'}
                </button>
              </div>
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

            {showFilters && (
              <div className="transaction-filters">
                {filterError && (
                  <div className="alert alert-danger">
                    {filterError}
                  </div>
                )}

                <TxFilters
                  filters={filters}
                  wallets={filterWallets}
                  onChange={handleFilterChange}
                  onReset={() => setFilters(initialFilters)}
                />
              </div>
            )}

            <div className="dashboard-list">
              {invalidDateRange ? (
                <p className="text-danger small py-3">
                  End date cannot be earlier than start date.
                </p>
              ) : !historyLoading &&
                  !historyError &&
                  hasActiveFilters &&
                  filteredTransactions.length === 0 ? (
                <div className="text-center py-4">
                  <i className="bi bi-search fs-2 text-secondary"></i>

                  <h3 className="h6 mt-3">
                    No matching transactions
                  </h3>

                  <button
                    type="button"
                    className="btn tx-filter-btn"
                    onClick={() => setFilters(initialFilters)}
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <History
                  transactions={filteredTransactions}
                  loading={historyLoading}
                  error={historyError}
                  onEdit={openTransactionForm}
                  onDelete={handleDeleteTransaction}
                />
              )}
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
