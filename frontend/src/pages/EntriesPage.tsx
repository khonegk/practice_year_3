import { useEffect, useState } from 'react';
import { EntryCard } from '../components/EntryCard';
import { EntryForm } from '../components/EntryForm';
import { ErrorMessage } from '../components/ErrorMessage';
import { Modal } from '../components/Modal';
import { RatingDistribution } from '../components/RatingDistribution';
import { MediaFilters, initialMediaFilters, matchesMediaFilters } from '../components/MediaFilters';
import { useMediaMetadata } from '../hooks/useMediaMetadata';
import { useEntriesStore } from '../stores/useEntriesStore';
import { useLibraryStore } from '../stores/useLibraryStore';
import styles from '../styles/app.module.css';
import type { Entry, MediaType } from '../types';
import { byDateDesc } from '../utils';

type Filter = 'all' | MediaType;
type Sort = 'date' | 'rating' | 'title';

const FILTERS: { value: Filter; label: string }[] = [
    { value: 'all', label: 'Все' },
    { value: 'movie', label: 'Фильмы' },
    { value: 'series', label: 'Сериалы' },
];
const SORTS: { value: Sort; label: string }[] = [
    { value: 'date', label: 'Сначала новые' },
    { value: 'rating', label: 'По моей оценке' },
    { value: 'title', label: 'По названию' },
];

function sortEntries(entries: Entry[], sort: Sort): Entry[] {
    const copy = [...entries];
    if (sort === 'rating') {
        return copy.sort((a, b) => b.rating - a.rating || byDateDesc(a, b));
    }
    if (sort === 'title') {
        return copy.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
    }
    return copy.sort(byDateDesc);
}

export function EntriesPage() {
    const state = useEntriesStore((s) => s.state);
    const action = useEntriesStore((s) => s.action);
    const fetchEntries = useEntriesStore((s) => s.fetchEntries);
    const addEntry = useEntriesStore((s) => s.addEntry);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [filter, setFilter] = useState<Filter>('all');
    const [sort, setSort] = useState<Sort>('date');
    const [search, setSearch] = useState('');
    useEffect(() => {
        fetchEntries();
    }, [fetchEntries]);
    const isBusy = action.status === 'loading';
    return (
        <>
            <div className={styles.entriesPage}>
            <div className={`${styles.pageHeader} ${styles.entriesHeader}`}>
                <div>
                    <h1>Мои просмотры</h1>
                    <p className={styles.lead}>Фильмы и сериалы, которые вы уже посмотрели.</p>
                </div>
                <button type="button" className={styles.buttonPrimary} onClick={() => setIsFormOpen(true)}>
                    Добавить просмотр
                </button>
            </div>
            {(state.status === 'idle' || state.status === 'loading') && <div className={styles.entriesResults}><GridSkeleton /></div>}
            {state.status === 'error' && <div className={styles.entriesResults}><ErrorMessage message={state.message} onRetry={fetchEntries} /></div>}
            {state.status === 'success' && (<Content entries={state.data} filter={filter} sort={sort} search={search} onFilter={setFilter} onSort={setSort} onSearch={setSearch} onAdd={() => setIsFormOpen(true)}/>)}
            </div>
            {isFormOpen && (
                <Modal title="Новый просмотр" onClose={() => setIsFormOpen(false)}>
                    <EntryForm
                        isBusy={isBusy}
                        errorMessage={action.status === 'error' ? action.message : undefined}
                        onSubmit={async (data) => {
                            const created = await addEntry(data);
                            if (created) {
                                setIsFormOpen(false);
                                await useLibraryStore.getState().load();
                            }
                            return created;
                        }} onCancel={() => setIsFormOpen(false)}/>
                </Modal>
            )}
        </>
    );
}
interface ContentProps {
    entries: Entry[];
    filter: Filter;
    sort: Sort;
    search: string;
    onFilter: (filter: Filter) => void;
    onSort: (sort: Sort) => void;
    onSearch: (text: string) => void;
    onAdd: () => void;
}
function Content({ entries, filter, sort, search, onFilter, onSort, onSearch, onAdd }: ContentProps) {
    const [filters, setFilters] = useState(initialMediaFilters);
    const { items, loading } = useMediaMetadata(entries);
    const query = search.trim().toLowerCase();
    const visible = sortEntries(
        items.filter(
            (entry) =>
                matchesMediaFilters(entry, filters) &&
                (filter === 'all' || entry.media_type === filter) &&
                (query === '' || entry.title.toLowerCase().includes(query)),
        ), sort,
    );
    return (
        <>
                <Stats entries={entries} />
                <div className={styles.entriesControls}>
                    <div className={styles.toolbar}>
                        <div className={styles.segmented} role="group" aria-label="Фильтр по типу">
                            {FILTERS.map((item) => (
                                <button
                                    key={item.value}
                                    type="button"
                                    className={filter === item.value ? styles.segmentButtonActive : styles.segmentButton}
                                    aria-pressed={filter === item.value}
                                    onClick={() => onFilter(item.value)}
                                >{item.label}
                                </button>
                            ))}
                        </div>
                        <input
                            type="search"
                            className={`${styles.input} ${styles.toolbarSearch}`}
                            placeholder="Найти в моём списке"
                            aria-label="Поиск по моему списку"
                            value={search}
                            onChange={(e) => onSearch(e.target.value)}
                        />
                    </div>
                    <MediaFilters items={items} value={{ ...filters, sort: sort === 'date' ? 'default' : sort }} loading={loading}
                        sortOptions={SORTS.map((option) => ({ ...option, value: option.value === 'date' ? 'default' : option.value }))}
                        onChange={(next) => { setFilters(next); onSort(next.sort === 'default' ? 'date' : next.sort as Sort); }} />
                </div>
            <div className={styles.entriesResults}>
            {entries.length === 0 ? (
                <section className={styles.emptyState}>
                    <h2>Здесь пока пусто</h2>
                    <p>Добавьте первый просмотренный фильм или сериал</p>
                    <button type="button" className={styles.buttonPrimary} onClick={onAdd}>Добавить первый просмотр</button>
                </section>
            ) : visible.length === 0 ? (
                <p className={styles.empty}>Ничего не подошло под выбранные условия.</p>
            ) : (
                <div className={styles.grid}>
                    {visible.map((entry) => (
                        <EntryCard key={entry.id} entry={entry} />
                    ))}
                </div>
            )}
            </div>
        </>
    );
}
function Stats({ entries }: { entries: Entry[] }) {
    const movies = entries.filter((entry) => entry.media_type === 'movie').length;
    const items = [
        { label: 'Всего', value: String(entries.length) },
        { label: 'Фильмов', value: String(movies) },
        { label: 'Сериалов', value: String(entries.length - movies) },
    ];
    return (
        <>
            <dl className={styles.entriesCounts}>
                {items.map((item) => (
                    <div key={item.label} className={styles.entriesCount}>
                        <dt>{item.label}</dt>
                        <dd>{item.value}</dd>
                    </div>
                ))}
            </dl>
            <div className={styles.entriesChart}><RatingDistribution entries={entries} /></div>
        </>
    );
}
function GridSkeleton() {
    return (
        <div className={styles.grid} role="status" aria-label="Загружаем список">
            {Array.from({ length: 10 }, (_, index) => (
                <div key={index} className={styles.skeletonCard}>
                    <div className={styles.skeletonPoster} />
                    <div className={styles.skeletonLine} />
                    <div className={styles.skeletonLineShort} />
                </div>
            ))}
        </div>
    );
}
