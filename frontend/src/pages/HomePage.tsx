import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { EntryCard } from '../components/EntryCard';
import { useAuthStore } from '../stores/useAuthStore';
import { useEntriesStore } from '../stores/useEntriesStore';
import styles from '../styles/app.module.css';
import { byDateDesc } from '../utils';

export function HomePage() {
    const token = useAuthStore((s) => s.token);
    const state = useEntriesStore((s) => s.state);
    const fetchEntries = useEntriesStore((s) => s.fetchEntries);
    useEffect(() => {
        if (token) {
            fetchEntries();
        }
    }, [token, fetchEntries]);
    const recent = token && state.status === 'success' ? [...state.data].sort(byDateDesc).slice(0, 6) : [];
    return (
        <>
            <section className={styles.hero}>
                <h1>Всё, что вы посмотрели, в одном месте</h1>
                <p className={styles.heroText}>
                    Записывайте фильмы и сериалы с датой просмотра и своей оценкой.
                </p>
                <div className={styles.heroActions}>
                    <Link to={token ? '/entries' : '/login'} className={styles.buttonPrimary}>
                        {token ? 'Открыть мои просмотренные' : 'Войти в аккаунт'}
                    </Link>
                    {!token && <Link to="/register" className={styles.buttonQuiet}>Создать аккаунт</Link>}
                </div>
            </section>
            {recent.length > 0 && (
                <section className={styles.section}>
                    <div className={styles.sectionHeader}>
                        <h2>Недавно просмотрено</h2>
                        <Link to="/entries" className={styles.textLink}>Все просмотры</Link>
                    </div>
                    <div className={styles.grid}>
                        {recent.map((entry) => (
                            <EntryCard key={entry.id} entry={entry} />
                        ))}
                    </div>
                </section>
            )}
        </>
    );
}