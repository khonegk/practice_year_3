import { useMemo, useState } from 'react';
import { MediaFilters, initialMediaFilters, matchesMediaFilters } from '../components/MediaFilters';
import { MediaSkeleton } from '../components/MediaSkeleton';
import { TitleCard } from '../components/TitleCard';
import { TitleSearch } from '../components/TitleSearch';
import { useMediaMetadata } from '../hooks/useMediaMetadata';
import { useLibraryStore } from '../stores/useLibraryStore';
import styles from '../styles/app.module.css';
import type { MediaType, SearchResult } from '../types';

const sorts = [
    { value: 'default', label: 'По добавлению' },
    { value: 'title', label: 'По названию' },
    { value: 'year', label: 'По году' },
];

export function WatchlistPage() {
    const items = useLibraryStore((s) => s.wanted);
    const loading = useLibraryStore((s) => !s.ready);
    const busy = useLibraryStore((s) => s.busy);
    const want = useLibraryStore((s) => s.want);
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState<SearchResult | null>(null);
    const [filters, setFilters] = useState(initialMediaFilters);
    const enriched = useMediaMetadata(items);

    const add = async (item: SearchResult) => {
        if (await want(item)) {
            setSelected(null);
            setQuery('');
        }
    };
    const visible = useMemo(() => {
        const result = enriched.items.filter((item) => matchesMediaFilters(item, filters));
        if (filters.sort === 'title') result.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
        if (filters.sort === 'year') result.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
        return result;
    }, [enriched.items, filters]);
    return <>
        <header className={styles.pageHeader}>
            <div><h1>Хочу посмотреть</h1><p className={styles.lead}>Фильмы и сериалы на потом</p></div>
        </header>
        <section className={styles.watchlistSearch} aria-label="Добавить в список">
            <TitleSearch value={query} selected={selected}
                onChange={(value) => { setQuery(value); setSelected(null); }}
                onSelect={(item) => { setSelected(item); setQuery(item.title); }}
                onReset={() => { setSelected(null); setQuery(''); }}
                onAdd={add} addBusy={busy} />
        </section>
        <MediaFilters items={enriched.items} value={filters} onChange={setFilters}
            sortOptions={sorts} loading={loading || enriched.loading} />
        {loading ? <MediaSkeleton /> : <div className={styles.watchlistSections}>
            {(['movie', 'series'] as MediaType[]).map((type) => {
                const group = visible.filter((item) => item.media_type === type);
                return <section className={styles.section} key={type}>
                    <div className={styles.sectionHeader}>
                        <h2>{type === 'movie' ? 'Фильмы' : 'Сериалы'}</h2>
                        <span className={styles.watchlistCount}>{group.length}</span>
                    </div>
                    {group.length ? <div className={styles.grid}>{group.map((item) =>
                        <TitleCard key={item.kinopoisk_id} item={item} />)}</div> : <p className={styles.empty}>Пока нет {type === 'movie' ? 'фильмов' : 'сериалов'} по выбранным условиям</p>}
                </section>;
            })}
        </div>}
    </>;
}