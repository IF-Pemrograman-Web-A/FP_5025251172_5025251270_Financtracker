import { useState } from 'react';
import { useSession } from './useSession.js';
import { ErrorMessage } from './Feedback.jsx';
import './theme.css';

function Login() {
    const { login, error: sessionError } = useSession();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    async function handleSubmit(event) {
        event.preventDefault();

        setError('');
        setLoading(true);

        try {
            await login(email.trim(), password);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="login-page">
            <div className="login-card">

                <div className="login-brand">
                    <div className="login-icon">
                        <i className="bi bi-wallet2"></i>
                    </div>

                    <h1>Wallet Buddy</h1>

                    <p>
                        Manage your finances in one place.
                    </p>
                </div>

                <form onSubmit={handleSubmit}>

                    <div className="mb-3">
                        <label
                            htmlFor="email"
                            className="form-label"
                        >
                            Email Address
                        </label>

                        <input
                            id="email"
                            type="email"
                            className="form-control"
                            placeholder="Enter your email"
                            value={email}
                            onChange={event =>
                                setEmail(event.target.value)
                            }
                            autoComplete="username"
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label
                            htmlFor="password"
                            className="form-label"
                        >
                            Password
                        </label>

                        <input
                            id="password"
                            type="password"
                            className="form-control"
                            placeholder="Enter your password"
                            value={password}
                            onChange={event =>
                                setPassword(event.target.value)
                            }
                            autoComplete="current-password"
                            required
                        />
                    </div>

                    {(error || sessionError) && (
                        <ErrorMessage
                            message={error || sessionError}
                        />
                    )}

                    <button
                        type="submit"
                        className="btn btn-success w-100 mt-2"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <span
                                    className="spinner-border spinner-border-sm me-2"
                                    aria-hidden="true"
                                ></span>
                                Signing in...
                            </>
                        ) : (
                            'Sign In'
                        )}
                    </button>

                </form>

                <p className="login-footer">
                    Financial Tracker © 2026
                </p>

            </div>
        </main>
    );
}
export default Login;
