import { Link } from 'react-router-dom';
import styles from '../styles/app.module.css';
import type { Entry } from '../types';
import { MEDIA_LABELS, formatDate } from '../utils';
import { ExternalRatings } from './ExternalRatings';
import { Poster } from './Poster';

interface EntryCardProps {
    entry: Entry;
}

export function EntryCard({ entry }: EntryCardProps) {
    return (
        <Link to={`/entries/${entry.id}`} className={styles.entryCard}>
            <div className={styles.cardPoster}>
                <Poster url={entry.poster_url} title={entry.title} />
                <span className={styles.typeTag}>{MEDIA_LABELS[entry.media_type]}</span>
                <span className={styles.ratingBadge} aria-label={`Моя оценка ${entry.rating} из 10`}>
                    <span aria-hidden="true">★</span> {entry.rating}
                </span>
            </div>
            <div className={styles.cardBody}>
                <span className={styles.cardTitleRow}>
                    <span className={styles.cardTitle}>{entry.title}</span>
                    {entry.is_favorite && <span className={styles.favoriteMark} aria-label="Любимый фильм">♥</span>}
                </span>
                <span className={styles.cardMeta}>{formatDate(entry.watched_at)}</span>
                <ExternalRatings kinopoisk={entry.rating_kinopoisk} imdb={entry.rating_imdb} compact />
            </div>
        </Link>
    );
}