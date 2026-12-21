import 'bootstrap-icons/font/bootstrap-icons.css';
import './theme.css';

function Layout({ children, user, onLogout, activePage }) {
    return (
        <div className="app-shell">
        <header className="app-header">
            <div className="header-inner">

            <a href="#/overview" className="brand">
                <span className="brand-icon">
                <i className="bi bi-wallet2" aria-hidden="true"></i>
                </span>

                Wallet Buddy
            </a>

            <nav className="app-navigation">
                <a
                    href="#/overview"
                    aria-current={activePage === 'overview' ? 'page' : undefined}
                >
                    Overview
                </a>

                <a
                    href="#/wallets"
                    aria-current={activePage === 'wallets' ? 'page' : undefined}
                >
                    Wallets
                </a>

                <a
                    href="#/transactions"
                    aria-current={activePage === 'transactions' ? 'page' : undefined}
                >
                    Transactions
                </a>

                <a
                    href="#/categories"
                    aria-current={activePage === 'categories' ? 'page' : undefined}
                >
                    Categories
                </a>
            </nav>

                <div className="d-flex align-items-center gap-3">
                    <span className="text-secondary small">
                        {user?.name}
                    </span>

                    <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={onLogout}
                    >
                        <i className="bi bi-box-arrow-right me-1"></i>
                        Logout
                    </button>
                </div>

            </div>
        </header>

        <main className="app-content">
            {children}
        </main>
        </div>
    );
}

export default Layout;