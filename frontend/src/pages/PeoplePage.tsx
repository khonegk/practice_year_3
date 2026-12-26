import { useEffect, useState } from 'react';
import { getErrorMessage, searchProfiles } from '../api';
import { ErrorMessage } from '../components/ErrorMessage';
import { ProfilePersonRow } from '../components/ProfilePersonRow';
import type { ProfilePerson } from '../types/profile';
import styles from '../styles/profile.module.css';

export function PeoplePage() {
    const [query, setQuery] = useState('');
    const [people, setPeople] = useState<ProfilePerson[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        let cancelled = false;
        setLoading(true); setError('');
        const timer = setTimeout(() => {
            searchProfiles(query.trim()).then((data) => { if (!cancelled) setPeople(data); })
                .catch((cause: unknown) => { if (!cancelled) setError(getErrorMessage(cause)); })
                .finally(() => { if (!cancelled) setLoading(false); });
        }, 250);
        return () => { cancelled = true; clearTimeout(timer); };
    }, [query, retry]);
    return <section className={styles.peoplePage}>
        <h1>Пользователи</h1>
        <label className={styles.searchLabel}>Поиск профиля
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Имя или логин" />
        </label>
        {loading ? <p className={styles.muted}>Загрузка...</p> : error
            ? <ErrorMessage message={error} onRetry={() => setRetry((value) => value + 1)} />
            : <div className={styles.peopleList}>
                {people.map((person) => <ProfilePersonRow key={person.username} person={person} />)}
                {!people.length && <p className={styles.muted}>Профили не найдены</p>}
            </div>}
    </section>;
}
