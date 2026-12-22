import { useEffect, useState } from 'react';
import Layout from './Layout.jsx';
import Wallets from './Wallets.jsx';
import TxDialog from './TxDialog.jsx';
import History from './History.jsx';
import { apiRequest } from './api.js';
import Categories from './Categories.jsx';
import TxFilters from './TxFilters.jsx';
import Summary from './Summary.jsx';
import ExpenseChart from './ExpenseChart.jsx';
import OfflineForm, { OfflineQueue } from './OfflineForm.jsx';
import { addToQueue, newClientId, saveRefs } from './queue.js';
import { requestSync, startAutoSync } from './sync.js';

const initialFilters = {
  kind: '',
  walletId: '',
  startDate: '',
  endDate: ''
};

function getCurrentPage() {
    const page = window.location.hash.replace(/^#\/?/, '');

    const validPages = [
        'overview',
        'wallets',
        'transactions',
        'categories'
    ];

    return validPages.includes(page) ? page : 'overview';
}

function Dashboard({ user, logout }) {
  const [page, setPage] = useState(getCurrentPage);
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
  const [offlineDialog, setOfflineDialog] = useState(false);
  const userId = user?.id;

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
    totalBalance,
    page
  ]);

  // Handle page navigation
  useEffect(() => {
      function handleHashChange() {
          setPage(getCurrentPage());
      }

      window.addEventListener('hashchange', handleHashChange);

      return () => {
          window.removeEventListener(
              'hashchange',
              handleHashChange
          );
      };
  }, []);

  useEffect(() => {
      window.scrollTo(0, 0);
  }, [page]);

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
  }, [user, refreshKey, page]);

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
  }, [user, showFilters, refreshKey, page]);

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
      user,
      filters.walletId,
      filters.startDate,
      filters.endDate,
      summaryKey,
      invalidDateRange
  ]);

  // Simpan salinan dompet & kategori untuk form offline (Tugas 29)
  useEffect(() => {
    if (!userId) return;

    let active = true;

    Promise.all([
      apiRequest('/wallets.php'),
      apiRequest('/categories.php')
    ])
      .then(([walletResponse, categoryResponse]) => {
        if (active) {
          return saveRefs(
            userId,
            walletResponse.wallets || [],
            categoryResponse.categories || []
          );
        }
      })
      .catch(() => {
        // Offline: pakai salinan terakhir yang sudah tersimpan.
      });

    return () => {
      active = false;
    };
  }, [userId, user?.offline, refreshKey]);

  // Kirim antrean offline saat koneksi tersedia (Tugas 30)
  useEffect(() => {
    if (!userId) return;

    return startAutoSync({
      onSynced: result => {
        setSuccessMessage(
          result.sent === 1
            ? '1 offline transaction was sent.'
            : `${result.sent} offline transactions were sent.`
        );
        setHistory(null);
        setRefreshKey(previous => previous + 1);
      }
    });
  }, [userId]);

  // Update transaction filters
  function handleFilterChange(field, value) {
    setFilters(previous => ({
      ...previous,
      ...(typeof field === 'string'
        ? { [field]: value }
        : field)
    }));
  }

  function handleDataChange(deletedWalletId = null) {
    if (deletedWalletId !== null) {
        setFilters(previous => ({
            ...previous,
            walletId:
                String(previous.walletId) ===
                String(deletedWalletId)
                    ? ''
                    : previous.walletId
        }));
    }

    setHistory(null);
    setRefreshKey(previous => previous + 1);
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
      if (error.status === 0 && !transaction) {
        // Offline: tambah transaksi lewat antrean offline.
        setOfflineDialog(true);
      } else if (error.status === 0) {
        setActionError(
          'Editing needs an internet connection. New transactions can still be added offline.'
        );
      } else {
        setActionError(error.message);
      }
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
        const clientId = newClientId();
        const labels = {
            wallet: txDialog?.wallets?.find(w => String(w.id) === String(data.wallet_id))?.name,
            category: txDialog?.categories?.find(c => String(c.id) === String(data.category_id))?.name
        };

        let response;

        try {
            response = await apiRequest('/transactions.php', {
                method: 'POST',
                body: { ...data, client_id: clientId }
            });
        } catch (error) {
            if (error.status !== 0) throw error;

            // Koneksi putus: simpan ke antrean offline dengan client_id yang sama,
            // jadi tetap satu transaksi walau server sempat menyimpannya.
            await addToQueue(user.id, data, {
                receipt: receipt?.file || null,
                labels,
                clientId
            });

            setSuccessMessage(
                'No connection. The transaction was saved on this device and will be sent automatically.'
            );
            requestSync(); // mulai percobaan ulang otomatis
            return;
        }

        transactionId = response.id;

        setSuccessMessage('Transaction added successfully.');

        if (receipt?.file) {
            try {
                const formData = new FormData();

                formData.append('receipt', receipt.file);

                await apiRequest('/receipt.php', {
                    method: 'POST',
                    params: { transaction_id: transactionId },
                    body: formData
                });
            } catch (error) {
                if (error.status === 0) {
                    // Transaksi sudah tersimpan; foto diunggah otomatis nanti.
                    await addToQueue(user.id, data, {
                        receipt: receipt.file,
                        labels,
                        clientId,
                        transactionId
                    });

                    setSuccessMessage(
                        'Transaction added. The receipt will be uploaded when the connection returns.'
                    );
                    requestSync(); // mulai percobaan ulang otomatis
                } else {
                    setActionError(
                        `Transaction saved, but receipt update failed: ${
                            error.message
                        }. Open Edit Transaction to try again.`
                    );
                }
            }

            setHistory(null);
            setRefreshKey(previous => previous + 1);
            return;
        }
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
    <Layout
      onLogout={logout}
      user={user}
      activePage={page}
    >

      <OfflineQueue userId={user.id} offline={Boolean(user.offline)} />

      {page === 'overview' && (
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
      )}

      {page === 'transactions' && (
        <>
          <h1 className="page-heading">Transactions</h1>

          <p className="page-description mb-4">
            Manage your income and expenses.
          </p>
        </>
      )}

      {page === 'wallets' && (
        <>
          <h1 className="page-heading">Wallets</h1>

          <p className="page-description mb-4">
            Manage your cash, bank and digital wallets.
          </p>
        </>
      )}

      {page === 'categories' && (
          <>
              <h1 className="page-heading">Categories</h1>

              <p className="page-description mb-4">
                  Organize your income and expenses.
              </p>
          </>
      )}

      <div className="row g-4 align-items-stretch">

        {(page === 'overview' ||
          page === 'transactions') && (

          <section
            id="transactions"
            className={
              page === 'overview'
                ? 'col-12 col-lg-7'
                : 'col-12 full-page-list'
            }
          >
            <div className="finance-card">

              <div className="dashboard-card-header">
                <h2 className="section-heading mb-0">
                  {page === 'overview'
                    ? 'Recent Transactions'
                    : 'Transaction History'}
                </h2>

                <div className="transaction-header-actions">

                  <button
                    type="button"
                    className={`btn tx-filter-btn ${
                      showFilters || hasActiveFilters
                        ? 'active'
                        : ''
                    }`}
                    onClick={() => setShowFilters(previous => !previous)
                    }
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
                    onReset={() => setFilters(initialFilters)
                    }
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
                      onClick={() => setFilters(initialFilters)
                      }
                    >
                      Reset Filters
                    </button>
                  </div>

                ) : (

                  <History
                    transactions={filteredTransactions}
                    loading={historyLoading}
                    error={historyError}
                    onEdit={
                        page === 'transactions'
                            ? openTransactionForm
                            : undefined
                    }
                    onDelete={
                        page === 'transactions'
                            ? handleDeleteTransaction
                            : undefined
                    }
                />

                )}

              </div>
            </div>
          </section>
        )}

        {(page === 'overview' ||
          page === 'wallets') && (

          <section
            className={
              page === 'overview'
                ? 'col-12 col-lg-5'
                : 'col-12 full-page-list'
            }
          >
            <Wallets
              onBalanceChange={setTotalBalance}
              refreshKey={refreshKey}
              showActions={page === 'wallets'}
              onDataChange={handleDataChange}
            />
          </section>
        )}

        {page === 'overview' &&
          !invalidDateRange &&
          !summaryLoading &&
          !summaryError &&
          summaryData && (

            <section className="col-12">
              <ExpenseChart
                categories={summaryData.expenses_by_category}
              />
            </section>

        )}

        {page === 'categories' && (
          <section className="col-12 full-page-list">
            <Categories onDataChange={handleDataChange} />
          </section>
        )}

      </div>

      {offlineDialog && (
        <OfflineForm
          userId={user.id}
          onQueued={() => {
            setActionError('');
            setSuccessMessage(
              'Saved offline. The transaction will be sent automatically when the connection returns.'
            );
          }}
          onClose={() => setOfflineDialog(false)}
        />
      )}

      {txDialog && (
        <TxDialog
          wallets={txDialog.wallets}
          categories={txDialog.categories}
          transaction={txDialog.transaction}
          onSave={handleSaveTransaction}
          onClose={() => setTxDialog(null)}
        />
      )}

    </Layout>
  );
}

export default Dashboard;
