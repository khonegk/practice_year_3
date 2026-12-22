import { Link, useLocation } from 'react-router-dom';
import { libraryStatus, useLibraryStore } from '../stores/useLibraryStore';
import styles from '../styles/app.module.css';
import type { MediaItem } from '../types';
import { MEDIA_LABELS } from '../utils';
import { ExternalRatings } from './ExternalRatings';
import { Poster } from './Poster';

export function MediaCard({ item }: { item: MediaItem }) {
    const location = useLocation();
    const entries = useLibraryStore((s) => s.entries);
    const wanted = useLibraryStore((s) => s.wanted);
    const status = libraryStatus(item, entries, wanted);
    const target = item.entry_id ? `/entries/${item.entry_id}`
        : `/titles/${item.kinopoisk_id ?? item.watchlist_id}`;
    return <article className={styles.mediaCard}>
        <Link to={target} state={{ from: location.pathname + location.search }} className={styles.entryCard}>
            <div className={styles.cardPoster}>
                <Poster url={item.poster_url} title={item.title} />
                <span className={styles.typeTag}>{MEDIA_LABELS[item.media_type]}</span>
            </div>
            <div className={styles.cardBody}>
                <span className={styles.cardTitleRow}>
                    <span className={styles.cardTitle}>{item.title}</span>
                    {(item.is_favorite || status.entry?.is_favorite) &&
                        <span className={styles.favoriteMark} aria-label="В любимых">♥</span>}
                </span>
                <span className={styles.cardMeta}>{item.year ?? 'Год неизвестен'}</span>
                <ExternalRatings kinopoisk={item.rating_kinopoisk ?? null} imdb={item.rating_imdb ?? null} compact />
            </div>
        </Link>
    </article>;
}