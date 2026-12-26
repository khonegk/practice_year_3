import { useEffect, useState } from 'react';
import { getConnections, getErrorMessage } from '../api';
import type { ProfilePerson } from '../types/profile';
import { ErrorMessage } from './ErrorMessage';
import { ProfilePersonRow } from './ProfilePersonRow';
import styles from '../styles/profile.module.css';

export function ConnectionsList({ username, kind }: { username: string; kind: 'followers' | 'following' }) {
    const [people, setPeople] = useState<ProfilePerson[]>([]);
    const [loading, setLoading] = useState(true);
    const [more, setMore] = useState(false);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        let cancelled = false;
        setPeople([]); setLoading(true); setError(''); setMore(false);
        getConnections(username, kind).then((data) => {
            if (!cancelled) { setPeople(data); setMore(data.length === 50); }
        }).catch((cause: unknown) => { if (!cancelled) setError(getErrorMessage(cause)); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [username, kind, retry]);
    const loadMore = async () => {
        setLoading(true); setError('');
        try {
            const data = await getConnections(username, kind, people.length);
            setPeople((current) => [...current, ...data]); setMore(data.length === 50);
        } catch (cause) { setError(getErrorMessage(cause)); }
        finally { setLoading(false); }
    };
    return <div className={styles.peopleList}>
        {people.map((person) => <ProfilePersonRow key={person.username} person={person} />)}
        {loading && <p className={styles.muted}>Загрузка...</p>}
        {!loading && !error && !people.length && <p className={styles.muted}>Пока никого нет</p>}
        {error && <ErrorMessage message={error} onRetry={() => setRetry((value) => value + 1)} />}
        {more && <button className={styles.moreButton} disabled={loading} onClick={() => void loadMore()}>Показать ещё</button>}
    </div>;
}