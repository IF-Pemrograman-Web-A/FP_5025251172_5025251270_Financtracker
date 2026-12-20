import 'bootstrap-icons/font/bootstrap-icons.css';
import './theme.css';

function Layout({ children }) {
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
                <a href="#transactions">Transactions</a>
            </nav>

            </div>
        </header>

        <main className="app-content">
            {children}
        </main>
        </div>
    );
}

export default Layout;
