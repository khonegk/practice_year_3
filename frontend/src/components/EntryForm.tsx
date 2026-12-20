import { useState } from 'react';
import type { FormEvent } from 'react';
import styles from '../styles/app.module.css';
import type { EntryCreate, SearchResult } from '../types';
import { MEDIA_LABELS, todayISO } from '../utils';
import { ErrorMessage } from './ErrorMessage';
import { RatingPicker } from './RatingPicker';
import { TitleSearch } from './TitleSearch';

interface EntryFormProps {
    isBusy: boolean;
    errorMessage?: string;
    onSubmit: (data: EntryCreate) => Promise<boolean>;
    onCancel: () => void;
}
interface FormErrors {
    title?: string;
    watchedAt?: string;
    rating?: string;
}
function validate(title: string, watchedAt: string, rating: number): FormErrors {
    const errors: FormErrors = {};
    if (title.trim().length < 2) {
        errors.title = 'Название: минимум 2 символа';
    }
    if (!watchedAt) {
        errors.watchedAt = 'Укажите дату просмотра';
    } else if (watchedAt > todayISO()) {
        errors.watchedAt = 'Дата не может быть в будущем';
    }
    if (rating < 1) {
        errors.rating = 'Поставьте оценку от 1 до 10';
    }
    return errors;
}

export function EntryForm({ isBusy, errorMessage, onSubmit, onCancel }: EntryFormProps) {
    const [title, setTitle] = useState('');
    const [watchedAt, setWatchedAt] = useState(todayISO());
    const [rating, setRating] = useState(0);
    const [isFavorite, setIsFavorite] = useState(false);
    const [selected, setSelected] = useState<SearchResult | null>(null);
    const [errors, setErrors] = useState<FormErrors>({});

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        const found = validate(title, watchedAt, rating);
        setErrors(found);
        if (found.title || found.watchedAt || found.rating) {
            return;
        }
        await onSubmit({
            title: title.trim(),
            media_type: selected?.media_type ?? 'movie',
            watched_at: watchedAt,
            rating,
            is_favorite: isFavorite,
            ...(selected && {
                kinopoisk_id: selected.kinopoisk_id,
                imdb_id: selected.imdb_id,
                poster_url: selected.poster_url,
                description: selected.description,
                duration: selected.duration,
                seasons_count: selected.seasons_count,
                rating_kinopoisk: selected.rating_kinopoisk,
                rating_imdb: selected.rating_imdb,
            }),
        });
    };
    const handleTitleChange = (text: string) => {
        setTitle(text);
        setSelected(null);
    };
    const handleSelect = (result: SearchResult) => {
        setSelected(result);
        setTitle(result.title);
    };
    return (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <TitleSearch
                value={title}
                selected={selected}
                error={errors.title}
                onChange={handleTitleChange}
                onSelect={handleSelect}
                onReset={() => setSelected(null)}
            />
            <div className={styles.formRow}>
                <button
                    type="button"
                    className={isFavorite ? styles.favoriteToggleActive : styles.favoriteToggle}
                    aria-pressed={isFavorite}
                    onClick={() => setIsFavorite((current) => !current)}
                >
                    <span aria-hidden="true">{isFavorite ? '♥' : '♡'}</span>
                    {isFavorite ? 'В любимых' : 'Добавить в любимые'}
                </button>
                {/*<div className={styles.field}>*/}
                {/*    <span className={styles.fieldLabel}>Тип</span>*/}
                {/*    <span className={styles.hintLine}>{selected ? MEDIA_LABELS[selected.media_type] : 'Фильм'}</span>*/}
                {/*</div>*/}
                <div className={styles.field}>
                    <label htmlFor="watched_at">Дата просмотра</label>
                    <input
                        id="watched_at"
                        type="date"
                        className={styles.input}
                        value={watchedAt}
                        max={todayISO()}
                        onChange={(e) => setWatchedAt(e.target.value)}
                    />
                    {errors.watchedAt && <span className={styles.fieldError}>{errors.watchedAt}</span>}
                </div>
            </div>
            <div className={styles.field}>
                <span className={styles.fieldLabel}>Моя оценка</span>
                <RatingPicker value={rating} onChange={setRating} />
                {errors.rating && <span className={styles.fieldError}>{errors.rating}</span>}
            </div>
            {errorMessage && <ErrorMessage message={errorMessage} />}
            <div className={styles.formActions}>
                <button type="button" className={styles.buttonQuiet} onClick={onCancel}>
                    Отмена
                </button>
                <button type="submit" className={styles.buttonPrimary} disabled={isBusy}>
                    {isBusy ? 'Сохраняем...' : 'Добавить в список'}
                </button>
            </div>
        </form>
    );
}