import { useMemo } from 'react';
import styles from '../styles/app.module.css';

export interface MediaFilterValues { country: string; year: string; genre: string; sort: string }
export const initialMediaFilters: MediaFilterValues = { country: '', year: '', genre: '', sort: 'default' };
type Metadata = { year?: number | null; genres?: string[]; countries?: string[] };

export function matchesMediaFilters(item: Metadata, filters: MediaFilterValues) {
    return (!filters.year || String(item.year) === filters.year) &&
        (!filters.genre || item.genres?.includes(filters.genre)) &&
        (!filters.country || item.countries?.includes(filters.country));
}

export function MediaFilters({ items, value, onChange, sortOptions, loading }: {
    items: Metadata[]; value: MediaFilterValues; onChange: (value: MediaFilterValues) => void;
    sortOptions: { value: string; label: string }[]; loading?: boolean;
}) {
    const options = useMemo(() => ({
        countries: [...new Set(items.flatMap((item) => item.countries ?? []))].sort((a, b) => a.localeCompare(b, 'ru')),
        genres: [...new Set(items.flatMap((item) => item.genres ?? []))].sort((a, b) => a.localeCompare(b, 'ru')),
        years: [...new Set(items.flatMap((item) => item.year ? [item.year] : []))].sort((a, b) => b - a),
    }), [items]);
    return (
        <div className={styles.mediaFilters}>
            {(['country', 'year', 'genre', 'sort'] as const).map((key) => (
                <label key={key} className={styles.filterField}>
                    <span>{{ country: 'Страна', year: 'Год', genre: 'Жанр', sort: 'Сортировка' }[key]}</span>
                    <select className={styles.input} value={value[key]} onChange={(e) => onChange({ ...value, [key]: e.target.value })}
                        disabled={loading && key !== 'sort' && !value[key]}>
                        {key === 'sort' ? sortOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>) : <>
                            <option value="">{loading ? 'Загрузка…' : 'Все'}</option>
                            {(key === 'country' ? options.countries : key === 'genre' ? options.genres : options.years)
                                .map((option) => <option key={option} value={option}>{option}</option>)}
                        </>}
                    </select>
                </label>
            ))}
            {Object.values(value).some((v) => v && v !== 'default') && (
                <button type="button" className={styles.buttonQuiet} onClick={() => onChange(initialMediaFilters)}>Сбросить</button>
            )}
        </div>
    );
}