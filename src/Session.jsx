import {
    useEffect,
    useState
} from 'react';

import { apiRequest } from './api.js';
import SessionContext from './SessionContext.js';
import { forgetUser, getLastUser, setLastUser } from './queue.js';

const OFFLINE_RECHECK_MS = 15000;

// Simpan akun terakhir untuk mode offline (Tugas 29); galat penyimpanan diabaikan.
function rememberUser(user) {
    setLastUser(user).catch(() => {});
}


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
                    rememberUser(response.user);
                }
            } catch (err) {
                // Server tidak terjangkau: buka mode offline untuk akun terakhir
                // di perangkat ini, supaya antrean offline tetap bisa dipakai.
                const lastUser = err.status === 0
                    ? await getLastUser().catch(() => null)
                    : null;

                if (active) {
                    if (lastUser) {
                        setUser({ ...lastUser, offline: true });
                    } else {
                        if (err.status !== 401) {
                            setError(err.message);
                        }

                        if (err.status === 401) {
                            forgetUser(null).catch(() => {});
                        }

                        setUser(null);
                    }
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

    // Mode offline: periksa ulang sesi saat koneksi kembali.
    const offlineUserId = user?.offline ? user.id : null;

    useEffect(() => {
        if (offlineUserId === null) return;

        let active = true;

        async function recheck() {
            try {
                const response = await apiRequest('/session.php');

                if (active) {
                    setError('');
                    setUser(response.user);
                    rememberUser(response.user);
                }
            } catch (err) {
                if (active && err.status === 401) {
                    // Sesi di server sudah berakhir: kembali ke login.
                    // Catatan offline tetap tersimpan untuk dikirim setelah login.
                    forgetUser(offlineUserId).catch(() => {});
                    setUser(null);
                }
            }
        }

        const timer = setInterval(recheck, OFFLINE_RECHECK_MS);

        window.addEventListener('online', recheck);

        return () => {
            active = false;
            clearInterval(timer);
            window.removeEventListener('online', recheck);
        };
    }, [offlineUserId]);

    // Login
    async function login(email, password) {
        setError('');

        const response = await apiRequest('/session.php', {
            method: 'POST',
            body: { email, password }
        });

        setUser(response.user);
        rememberUser(response.user);

        return response.user;
    }

    // Logout
    async function logout() {
        setError('');

        const userId = user?.id ?? null;

        try {
            await apiRequest('/session.php', {
                method: 'DELETE'
            });
        } finally {
            // Lupakan akun & salinan dompet/kategori di perangkat ini.
            // Antrean yang belum terkirim tidak dihapus.
            await forgetUser(userId).catch(() => {});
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
