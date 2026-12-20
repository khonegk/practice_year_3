import styles from '../styles/app.module.css';

interface ExternalRatingsProps {
    kinopoisk: number | null;
    imdb: number | null;
    compact?: boolean;
}

export function ExternalRatings({ kinopoisk, imdb, compact = false }: ExternalRatingsProps) {
    if (kinopoisk === null && imdb === null) {
        return null;
    }
    return (
        <span className={styles.ratingChips}>
            {kinopoisk !== null && (
                <span className={styles.ratingChip} title="Рейтинг Кинопоиска">
                    {compact ? 'КП' : 'Кинопоиск'} {kinopoisk.toFixed(1)}
                </span>
            )}
            {imdb !== null && (
                <span className={styles.ratingChip} title="Рейтинг IMDb">
                    IMDb {imdb.toFixed(1)}
                </span>
            )}
        </span>
    );
}