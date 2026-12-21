import 'bootstrap-icons/font/bootstrap-icons.css';
import './theme.css';

function Layout({ children, onLogout, user }) {
    return (
        <div className="app-shell">
        <header className="app-header">
            <div className="header-inner">

            <a href="#overview" className="brand">
                <span className="brand-icon">
                <i className="bi bi-wallet2" aria-hidden="true"></i>
                </span>

                Financial Tracker
            </a>

            <nav className="app-navigation" aria-label="Main navigation">
                <a href="#overview">Overview</a>
                <a href="#wallets">Wallets</a>
                <a href="#categories">Categories</a>
                <a href="#transactions">Transactions</a>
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