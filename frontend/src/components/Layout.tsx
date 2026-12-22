import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';
import { useLibraryStore } from '../stores/useLibraryStore';
import { LibraryDialogs } from './LibraryDialogs';
import styles from '../styles/app.module.css';

const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink;

export function Layout() {
    const [theme, setTheme] = useState<'dark' | 'light'>(() =>
        localStorage.getItem('theme') === 'light' ? 'light' : 'dark',
    );
    const token = useAuthStore((s) => s.token);
    const user = useAuthStore((s) => s.user);
    const loadUser = useAuthStore((s) => s.loadUser);
    const logout = useAuthStore((s) => s.logout);
    const loadLibrary = useLibraryStore((s) => s.load);
    const resetLibrary = useLibraryStore((s) => s.reset);
    const navigate = useNavigate();
    useEffect(() => {
        resetLibrary();
        if (token) void loadLibrary();
    }, [token, loadLibrary, resetLibrary]);
    useEffect(() => {
        if (token && !user) {
            loadUser().catch(() => {});
        }
    }, [token, user, loadUser]);
    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        localStorage.setItem('theme', theme);
    }, [theme]);
    const handleLogout = () => {
        logout();
        navigate('/login');
    };
    return (
        <div className={styles.app}>
            <header className={styles.header}>
                <div className={styles.headerInner}>
                    <NavLink to="/" className={styles.brand}>
                        <svg className={styles.brandMark} viewBox="0 0 24 24" aria-hidden="true">
                            <rect x="2" y="3" width="20" height="18" rx="4" fill="currentColor" />
                            <path d="M10 8.5v7l6-3.5-6-3.5z" fill="var(--surface)" />
                        </svg>
                        FrameLog
                    </NavLink>
                    <nav className={styles.nav}>
                        <button
                            type="button"
                            className={styles.themeButton}
                            aria-label={`Включить ${theme === 'dark' ? 'светлую' : 'тёмную'} тему`}
                            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                        >
                            {theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
                        </button>
                        <NavLink to="/" end className={linkClass}>
                            Главная
                        </NavLink>
                        {token ? (
                            <>
                                <NavLink to="/entries" className={linkClass}>
                                    Просмотрено
                                </NavLink>
                                <NavLink to="/watchlist" className={linkClass}>
                                    Хочу посмотреть
                                </NavLink>
                                <NavLink to="/catalog" className={linkClass}>
                                    Каталог
                                </NavLink>
                                {user && (
                                    <span className={styles.userChip}>
                                        <span className={styles.avatar} aria-hidden="true">
                                            {user.full_name.charAt(0).toUpperCase()}
                                        </span>
                                        <span className={styles.userName}>{user.full_name}</span>
                                    </span>
                                )}
                                <button type="button" className={styles.buttonQuiet} onClick={handleLogout}>
                                    Выйти
                                </button>
                            </>
                        ) : (
                            <NavLink to="/login" className={linkClass}>
                                Войти
                            </NavLink>
                        )}
                    </nav>
                </div>
            </header>
            <main className={styles.container}>
                <Outlet />
            </main>
            {token && <LibraryDialogs />}
            <footer className={styles.footer}>
                Данные о фильмах, сериалах, постеры и рейтинги: Кинопоиск и IMDb (через неофициальный API Кинопоиска)
            </footer>
        </div>
    );
}