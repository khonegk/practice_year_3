import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { Entry, WatchlistItem } from '../types';
import styles from '../styles/profile.module.css';
import { Poster } from './Poster';
import { ExternalRatings } from './ExternalRatings';
import { MEDIA_LABELS } from '../utils';
import cardStyles from '../styles/app.module.css';

type Item = Entry | WatchlistItem;

function destination(item: Item, own: boolean, signedIn: boolean) {
    if (own && 'id' in item) return `/entries/${item.id}`;
    if (signedIn && item.kinopoisk_id && item.kinopoisk_id > 0) return `/titles/${item.kinopoisk_id}`;
    if (own && item.kinopoisk_id && item.kinopoisk_id < 0) return `/titles/${item.kinopoisk_id}`;
    return null;
}

export function shortDate(value: string) {
    return new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'short' })
        .format(new Date(`${value}T12:00:00`)).replace('.', '');
}

export function ProfileMediaLink({ item, own, signedIn, children }: {
    item: Item; own: boolean; signedIn: boolean; children: ReactNode;
}) {
    const to = destination(item, own, signedIn);
    if (!to) return <>{children}</>;
    return <Link to={to} state={{ from: window.location.pathname + window.location.search }}>{children}</Link>;
}

export function ProfileTile({ item, own, signedIn }: { item: Item; own: boolean; signedIn: boolean }) {
    return <article className={styles.tile}>
        <ProfileMediaLink item={item} own={own} signedIn={signedIn}>
            <div className={styles.tilePoster}><Poster url={item.poster_url} title={item.title} /></div>
            <span className={styles.tileTitle}>{item.title}</span>
        </ProfileMediaLink>
        {'rating' in item && <span className={styles.tileMeta}>Оценка {item.rating} · {shortDate(item.watched_at)}</span>}
    </article>;
}

export function ProfileCatalogCard({ item, own, signedIn }: { item: Item; own: boolean; signedIn: boolean }) {
    const to = destination(item, own, signedIn);
    const content = <>
        <div className={cardStyles.cardPoster}>
            <Poster url={item.poster_url} title={item.title} />
            <span className={cardStyles.typeTag}>{MEDIA_LABELS[item.media_type]}</span>
        </div>
        <div className={cardStyles.cardBody}>
            <span className={cardStyles.cardTitleRow}>
                <span className={cardStyles.cardTitle}>{item.title}</span>
                {item.is_favorite && <span className={cardStyles.favoriteMark} aria-label="В любимых">♥</span>}
            </span>
            <span className={cardStyles.cardMeta}>{item.year ?? 'Год неизвестен'}</span>
            <ExternalRatings kinopoisk={item.rating_kinopoisk ?? null} imdb={item.rating_imdb ?? null} compact />
        </div>
    </>;
    return <article className={cardStyles.mediaCard}>
        {to ? <Link className={cardStyles.entryCard} to={to}
            state={{ from: window.location.pathname + window.location.search }}>{content}</Link>
            : <div className={cardStyles.entryCard}>{content}</div>}
    </article>;
}

export function ProfileJournal({ entries, own, signedIn }: { entries: Entry[]; own: boolean; signedIn: boolean }) {
    return <ul className={styles.journal}>
        {entries.map((item) => <li key={item.id}>
            <time dateTime={item.watched_at}>{shortDate(item.watched_at)}</time>
            <ProfileMediaLink item={item} own={own} signedIn={signedIn}>{item.title}</ProfileMediaLink>
            <span className={styles.journalRating}>{item.rating} / 10</span>
        </li>)}
    </ul>;
}
