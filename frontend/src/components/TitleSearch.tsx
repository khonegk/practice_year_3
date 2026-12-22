import { useEffect, useState } from 'react';
import { getErrorMessage, searchTitles } from '../api';
import styles from '../styles/app.module.css';
import type { RequestState, SearchResult } from '../types';
import { MEDIA_LABELS } from '../utils';
import { ErrorMessage } from './ErrorMessage';
import { ExternalRatings } from './ExternalRatings';
import { MediaSkeleton } from './MediaSkeleton';
import { Poster } from './Poster';

interface TitleSearchProps {
    value: string;
    selected: SearchResult | null;
    error?: string;
    onChange: (text: string) => void;
    onSelect: (result: SearchResult) => void;
    onReset: () => void;
    onAdd?: (item: SearchResult) => void;
    addBusy?: boolean;
}

const MIN_LENGTH = 2;
const DELAY_MS = 400;

export function TitleSearch({ value, selected, error, onChange, onSelect, onReset, onAdd, addBusy }: TitleSearchProps) {
    const [results, setResults] = useState<RequestState<SearchResult[]>>({ status: 'idle' });
    const query = value.trim();
    const shouldSearch = !selected && query.length >= MIN_LENGTH;
    useEffect(() => {
        if (!shouldSearch) {
            return;
        }
        let cancelled = false;
        const timer = setTimeout(() => {
        setResults({ status: 'loading' });
            searchTitles(query)
                .then((data) => {
                    if (!cancelled) setResults({ status: 'success', data });
                })
                .catch((e: unknown) => {
                    if (!cancelled) setResults({ status: 'error', message: getErrorMessage(e) });
                });
        }, DELAY_MS);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [shouldSearch, query]);
    return (
        <div className={styles.field}>
            <label htmlFor="title">Название</label>
            <input
                id="title"
                className={styles.input}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="Начните вводить название фильма или сериала"
                autoComplete="off"
            />
            {error && <span className={styles.fieldError}>{error}</span>}
            {selected ? (
                <div className={styles.selectedCard}>
                    <div className={styles.suggestionPoster}>
                        <Poster url={selected.poster_url} title={selected.title} />
                    </div>
                    <div className={styles.suggestionText}>
                        <strong>{selected.title}</strong>
                        <span className={styles.hintLine}>
                            {selected.year ?? 'год не указан'}, {MEDIA_LABELS[selected.media_type]}
                        </span>
                        {selected.description && <p className={styles.selectedDescription}>{selected.description}</p>}
                        <ExternalRatings kinopoisk={selected.rating_kinopoisk} imdb={selected.rating_imdb} />
                    </div>
                    {onAdd && <button type="button" className={styles.buttonPrimary} disabled={addBusy} onClick={() => onAdd(selected)}>Добавить в список</button>}
                    <button type="button" className={styles.buttonQuiet} onClick={onReset}>
                        Сбросить выбор
                    </button>
                </div>
            ) : (
                shouldSearch && <Suggestions results={results} onSelect={onSelect} onAdd={onAdd} addBusy={addBusy} />
            )}
        </div>
    );
}
interface SuggestionsProps {
    results: RequestState<SearchResult[]>;
    onSelect: (result: SearchResult) => void;
    onAdd?: (item: SearchResult) => void;
    addBusy?: boolean;
}
function Suggestions({ results, onSelect, onAdd, addBusy }: SuggestionsProps) {
    if (results.status === 'idle') {
        return null;
    }
    if (results.status === 'loading') {
        return <MediaSkeleton count={4} />;
    }
    if (results.status === 'error') {
        return <ErrorMessage message={results.message} />;
    }
    if (results.data.length === 0) {
        return <p className={styles.hintLine}>Ничего не найдено. Можно добавить запись с этим названием вручную.</p>;
    }
    return (
        <>
            <p className={styles.hintLine}>Фильмы или сериал?</p>
            <ul className={styles.suggestions}>
                {results.data.map((item) => (
                    <li key={item.kinopoisk_id} className={styles.suggestionRow}>
                        <button type="button" className={styles.suggestion} onClick={() => onSelect(item)}>
                            <span className={styles.suggestionPoster}>
                                <Poster url={item.poster_url} title={item.title} />
                            </span>
                            <span className={styles.suggestionText}>
                                <strong>{item.title}</strong>
                                <span className={styles.hintLine}>
                                    {item.year ?? 'год не указан'}, {MEDIA_LABELS[item.media_type]}
                                    {item.original_title && item.original_title !== item.title ? `, ${item.original_title}` : ''}
                                </span>
                                <ExternalRatings kinopoisk={item.rating_kinopoisk} imdb={item.rating_imdb} />
                            </span>
                        </button>
                        {onAdd && <button type="button" className={styles.buttonQuiet} disabled={addBusy} onClick={() => onAdd(item)}>Добавить в список</button>}
                    </li>
                ))}
            </ul>
        </>
    );
}