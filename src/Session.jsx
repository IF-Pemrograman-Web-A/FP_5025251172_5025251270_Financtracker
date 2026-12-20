import {
    createContext,
    useContext,
    useEffect,
    useState
} from 'react';

import { apiRequest } from './api.js';

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Memeriksa session saat aplikasi pertama dibuka
    useEffect(() => {
        let active = true;

        async function checkSession() {
            try {
                const response = await apiRequest('/session.php');

                if (active) {
                    setUser(response.user);
                }
            } catch (err) {
                if (active) {
                    if (err.status !== 401) {
                        setError(err.message);
                    }

                    setUser(null);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        checkSession();

        return () => {
            active = false;
        };
    }, []);

    // Login
    async function login(email, password) {
        setError('');

        const response = await apiRequest('/session.php', {
            method: 'POST',
            body: { email, password }
        });

        setUser(response.user);

        return response.user;
    }

    // Logout
    async function logout() {
        setError('');

        try {
            await apiRequest('/session.php', {
                method: 'DELETE'
            });
        } finally {
            setUser(null);
        }
    }

    const value = {
        user,
        loading,
        error,
        login,
        logout
    };

    return (
        <SessionContext.Provider value={value}>
            {children}
        </SessionContext.Provider>
    );
}

export function useSession() {
    const context = useContext(SessionContext);

    if (!context) {
        throw new Error(
            'useSession must be used inside SessionProvider.'
        );
    }

    return context;
}