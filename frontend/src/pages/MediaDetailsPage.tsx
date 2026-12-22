import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getCatalogTitle, getEntries, getEntry, getErrorMessage, getFavoriteIds, getTitleDetails,
    getWatchlist, setManualWatchlistFavorite, setTitleFavorite, updateEntry } from '../api';
import { DetailsSkeleton } from '../components/DetailsSkeleton';
import { ErrorMessage } from '../components/ErrorMessage';
import { MediaStatusActions } from '../components/MediaStatusActions';
import { Poster } from '../components/Poster';
import { RatingPicker } from '../components/RatingPicker';
import { TypeBadge } from '../components/TypeBadge';
import { libraryStatus, useLibraryStore } from '../stores/useLibraryStore';
import styles from '../styles/app.module.css';
import type { Entry, MediaItem, RequestState } from '../types';
import { formatDate } from '../utils';

type DetailData = { item: MediaItem; entry?: Entry; slogan?: string | null };

function fromWatchlist(item: Awaited<ReturnType<typeof getWatchlist>>[number]): MediaItem {
    return item.kinopoisk_id > 0 ? item : { ...item, kinopoisk_id: null, watchlist_id: item.kinopoisk_id };
}

export function MediaDetailsPage({ kind }: { kind: 'entry' | 'title' }) {
    const id = Number(useParams().id);
    const location = useLocation();
    const from = (location.state as { from?: string } | null)?.from ?? (kind === 'entry' ? '/entries' : '/catalog');
    const [state, setState] = useState<RequestState<DetailData>>({ status: 'loading' });
    const [enriching, setEnriching] = useState(false);
    const [favorite, setFavorite] = useState<boolean | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);
    const entries = useLibraryStore((s) => s.entries);
    const wanted = useLibraryStore((s) => s.wanted);
    const ready = useLibraryStore((s) => s.ready);
    const refresh = useLibraryStore((s) => s.refresh);

    useEffect(() => {
        let cancelled = false;
        setState({ status: 'loading' });
        setFavorite(null);
        setEnriching(false);
        setError('');
        const load = async () => {
            if (!Number.isInteger(id) || id === 0 || (kind === 'entry' && id < 0)) {
                setState({ status: 'error', message: 'Некорректный номер карточки' });
                return;
            }
            try {
                if (kind === 'entry') {
                    const entry = await getEntry(id);
                    if (cancelled) return;
                    setState({ status: 'success', data: { item: { ...entry, entry_id: entry.id }, entry } });
                    if (entry.kinopoisk_id) {
                        setEnriching(true);
                        try {
                            const details = await getTitleDetails(entry.kinopoisk_id);
                            if (!cancelled) setState((current) => current.status !== 'success' ? current : {
                                status: 'success', data: { ...current.data, slogan: details.slogan, item: {
                                    ...current.data.item, year: details.year ?? current.data.item.year,
                                    description: details.description ?? current.data.item.description,
                                    duration: details.duration ?? current.data.item.duration,
                                    seasons_count: details.seasons_count ?? current.data.item.seasons_count,
                                    genres: details.genres.length ? details.genres : current.data.item.genres,
                                    countries: details.countries.length ? details.countries : current.data.item.countries,
                                } },
                            });
                        } catch { /* Saved details remain available. */ }
                        finally { if (!cancelled) setEnriching(false); }
                    }
                } else if (id < 0) {
                    const items = await getWatchlist();
                    const item = items.find((value) => value.kinopoisk_id === id);
                    if (!item) throw new Error('Запись не найдена');
                    if (!cancelled) setState({ status: 'success', data: { item: fromWatchlist(item) } });
                } else {
                    let item: MediaItem;
                    try { item = await getCatalogTitle(id); }
                    catch (cause) {
                        const [saved, planned] = await Promise.all([getEntries(), getWatchlist()]);
                        const entry = saved.find((value) => value.kinopoisk_id === id);
                        const watch = planned.find((value) => value.kinopoisk_id === id);
                        if (!entry && !watch) throw cause;
                        item = entry ?? fromWatchlist(watch!);
                    }
                    if (!cancelled) setState({ status: 'success', data: { item } });
                }
            } catch (cause) {
                if (!cancelled) setState({ status: 'error', message: cause instanceof Error && cause.message === 'Запись не найдена'
                    ? cause.message : getErrorMessage(cause) });
            }
        };
        void load();
        if (kind === 'title' && id > 0) {
            getFavoriteIds().then((ids) => { if (!cancelled) setFavorite(ids.includes(id)); })
                .catch((cause: unknown) => { if (!cancelled) setError(getErrorMessage(cause)); });
        }
        return () => { cancelled = true; };
    }, [id, kind, retry]);

    const item = state.status === 'success' ? state.data.item : null;
    const status = item ? libraryStatus(item, entries, wanted) : { entry: undefined, watch: undefined };
    const entry = state.status === 'success' ? state.data.entry ?? status.entry : undefined;
    const isFavorite = entry?.is_favorite ?? (item?.watchlist_id ? status.watch?.is_favorite ?? false : favorite);
    const applyEntry = (updated: Entry) => {
        if (kind === 'entry') setState((current) => current.status !== 'success' ? current : {
            status: 'success', data: { ...current.data, entry: updated },
        });
    };
    const rate = async (rating: number) => {
        if (!entry) return;
        setBusy(true);
        setError('');
        try {
            const updated = await updateEntry(entry.id, { rating });
            applyEntry(updated);
            await refresh();
        } catch (cause) { setError(getErrorMessage(cause)); }
        finally { setBusy(false); }
    };
    const toggleFavorite = async () => {
        if (!item || isFavorite === null) return;
        setBusy(true);
        setError('');
        try {
            if (entry) {
                const updated = await updateEntry(entry.id, { is_favorite: !isFavorite });
                applyEntry(updated);
            } else if (item.kinopoisk_id) {
                await setTitleFavorite(item.kinopoisk_id, !isFavorite);
            } else if (item.watchlist_id) {
                await setManualWatchlistFavorite(item.watchlist_id, !isFavorite);
            }
            setFavorite(!isFavorite);
            await refresh();
        } catch (cause) { setError(getErrorMessage(cause)); }
        finally { setBusy(false); }
    };
    const metadata = item ? [item.genres?.join(', '), item.countries?.join(', ')].filter(Boolean).join(' · ') : '';
    return <>
        <Link className={styles.back} to={from}>← К списку</Link>
        {state.status === 'loading' && <DetailsSkeleton />}
        {state.status === 'error' && <ErrorMessage message={state.message} onRetry={() => setRetry((key) => key + 1)} />}
        {state.status === 'success' && item && <article className={styles.detailsLayout}>
            <div className={styles.detailsPoster}><Poster key={item.poster_url ?? item.title} url={item.poster_url} title={item.title} /></div>
            <div className={styles.detailsInfo}>
                <div className={styles.detailsTop}>
                    <div className={styles.detailsHeading}>
                        <h1 className={styles.detailsTitle}>{item.title}</h1>
                        {state.data.slogan && <p className={styles.detailsSubhead}>{state.data.slogan}</p>}
                        <div className={styles.detailsMeta}>
                            <TypeBadge mediaType={item.media_type} />
                            {item.year && <span>{item.year}</span>}
                            {item.media_type === 'movie' && item.duration && <span>{item.duration} мин</span>}
                            {item.media_type === 'series' && item.seasons_count && <span>Сезонов: {item.seasons_count}</span>}
                            {entry && <span>Просмотрено {formatDate(entry.watched_at)}</span>}
                        </div>
                    </div>
                    <div className={styles.scores}>
                        {entry && <div className={styles.scoreMine}><span className={styles.scoreValue}>{entry.rating}</span>
                            <span className={styles.scoreLabel}>Моя оценка из 10</span></div>}
                        {item.rating_kinopoisk != null && <div className={styles.score}>
                            <span className={styles.scoreValue}>{item.rating_kinopoisk.toFixed(1)}</span>
                            <span className={styles.scoreLabel}>{item.kinopoisk_id ? <a className={styles.textLink}
                                href={`https://www.kinopoisk.ru/${item.media_type === 'series' ? 'series' : 'film'}/${item.kinopoisk_id}/`}
                                target="_blank" rel="noopener noreferrer">Кинопоиск</a> : 'Кинопоиск'}</span>
                        </div>}
                        {item.rating_imdb != null && <div className={styles.score}>
                            <span className={styles.scoreValue}>{item.rating_imdb.toFixed(1)}</span>
                            <span className={styles.scoreLabel}>{item.imdb_id ? <a className={styles.textLink}
                                href={`https://www.imdb.com/title/${item.imdb_id}/`} target="_blank" rel="noopener noreferrer">IMDb</a> : 'IMDb'}</span>
                        </div>}
                    </div>
                </div>
                {metadata && <p className={styles.detailsMeta}>{metadata}</p>}
                {item.description && <p className={styles.detailsDescription}>{item.description}</p>}
                {enriching && !item.description && <div className={styles.skeletonDetails} role="status" aria-label="Загружаем описание">
                    <div className={styles.skeletonLine} /><div className={styles.skeletonLineShort} />
                </div>}
                <MediaStatusActions item={item} />
                <button type="button" className={isFavorite ? styles.favoriteToggleActive : styles.favoriteToggle}
                    aria-pressed={isFavorite ?? false} disabled={!ready || busy || isFavorite === null} onClick={() => void toggleFavorite()}>
                    <span aria-hidden="true">{isFavorite ? '♥' : '♡'}</span> {isFavorite ? 'В любимых' : 'Добавить в любимые'}
                </button>
                {entry && <div className={styles.field}>
                    <span className={styles.fieldLabel}>Изменить оценку</span>
                    <RatingPicker value={entry.rating} disabled={busy} onChange={(rating) => void rate(rating)} />
                </div>}
                {error && <ErrorMessage message={error} />}
            </div>
        </article>}
    </>;
}