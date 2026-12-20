import { useEffect, useMemo, useState } from 'react';
import { addToWatchlist, getErrorMessage, getWatchlist, removeFromWatchlist } from '../api';
import { ErrorMessage } from '../components/ErrorMessage';
import { Poster } from '../components/Poster';
import { TitleSearch } from '../components/TitleSearch';
import styles from '../styles/app.module.css';
import type { MediaType, SearchResult, WatchlistItem } from '../types';

export function WatchlistPage() {
    const [items, setItems] = useState<WatchlistItem[]>([]);
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState<SearchResult | null>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        getWatchlist().then(setItems).catch((e: unknown) => setError(getErrorMessage(e)));
    }, []);
    const add = async () => {
        if (!selected) return;
        setBusy(true);
        setError('');
        try {
            const added = await addToWatchlist(selected);
            setItems((current) => [...current, added]);
            setSelected(null);
            setQuery('');
        } catch (e) {
            setError(getErrorMessage(e));
        } finally {
            setBusy(false);
        }
    };
    const remove = async (id: number) => {
        try {
            await removeFromWatchlist(id);
            setItems((current) => current.filter((item) => item.kinopoisk_id !== id));
        } catch (e) {
            setError(getErrorMessage(e));
        }
    };
    const groups = useMemo(() => ({
        movie: items.filter((item) => item.media_type === 'movie'),
        series: items.filter((item) => item.media_type === 'series'),
    }), [items]);
    return (
        <>
            <header className={styles.pageHeader}>
                <div>
                    <h1>Хочу посмотреть</h1>
                    <p className={styles.lead}>Сохраните фильмы и сериалы на потом</p>
                </div>
            </header>
            <section className={styles.watchlistSearch} aria-label="Добавить в список">
                <TitleSearch
                    value={query}
                    selected={selected}
                    onChange={(value) => { setQuery(value); setSelected(null); }}
                    onSelect={(item) => { setSelected(item); setQuery(item.title); }}
                    onReset={() => { setSelected(null); setQuery(''); }}
                />
                <button className={styles.buttonPrimary} type="button" disabled={!selected || busy} onClick={add}>
                    {busy ? 'Добавляем…' : 'Добавить в список'}
                </button>
            </section>
            {error && <ErrorMessage message={error} />}
            <div className={styles.watchlistSections}>
                <WatchlistGroup title="Фильмы" type="movie" items={groups.movie} onRemove={remove} />
                <WatchlistGroup title="Сериалы" type="series" items={groups.series} onRemove={remove} />
            </div>
        </>
    );
}
function WatchlistGroup({ title, type, items, onRemove }: {
    title: string; type: MediaType; items: WatchlistItem[]; onRemove: (id: number) => void;
}) {
    return (
        <section className={styles.section}>
            <div className={styles.sectionHeader}><h2>{title}</h2><span className={styles.watchlistCount}>{items.length}</span></div>
            {items.length ? (
                <div className={styles.watchlistGrid}>
                    {items.map((item) => (
                        <article className={styles.watchlistCard} key={item.kinopoisk_id}>
                            <div className={styles.watchlistPoster}><Poster url={item.poster_url} title={item.title} /></div>
                            <div className={styles.watchlistCardBody}>
                                <strong>{item.title}</strong>
                                {item.year && <span>{item.year}</span>}
                                <button type="button" className={styles.watchlistRemove} onClick={() => onRemove(item.kinopoisk_id)}>
                                    Убрать
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            ) : <p className={styles.empty}>Пока нет {type === 'movie' ? 'фильмов' : 'сериалов'} в списке</p>}
        </section>
    );
}