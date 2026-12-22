import { useEffect, useState } from 'react';
import { NavLink, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { getCatalogFilters, getCatalogPage, getErrorMessage } from '../api';
import { ErrorMessage } from '../components/ErrorMessage';
import { MediaSkeleton } from '../components/MediaSkeleton';
import { TitleCard } from '../components/TitleCard';
import styles from '../styles/app.module.css';
import type { CatalogFilters, CatalogPageData } from '../types';

const genres = [
    ['drama', 'Драма'], ['comedy', 'Комедия'], ['thriller', 'Триллер'],
    ['detective', 'Детектив'], ['science-fiction', 'Фантастика'], ['fantasy', 'Фэнтези'],
    ['action', 'Боевик'], ['horror', 'Ужасы'], ['melodrama', 'Мелодрама'],
];

export function CatalogPage() {
    const { genre = 'drama' } = useParams();
    const [params, setParams] = useSearchParams();
    const [filters, setFilters] = useState<CatalogFilters | null>(null);
    const [data, setData] = useState<CatalogPageData | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const page = Math.max(1, Number(params.get('page')) || 1);
    const country = params.get('country') ?? '';
    const year = params.get('year') ?? '';
    const sort = params.get('sort') ?? 'rating';
    const type = params.get('media_type') ?? 'all';
    const [draft, setDraft] = useState({ country, year, sort, type });
    useEffect(() => setDraft({ country, year, sort, type }), [country, year, sort, type]);
    useEffect(() => {
        let cancelled = false;
        getCatalogFilters().then((result) => { if (!cancelled) setFilters(result); }).catch(() => {});
        return () => { cancelled = true; };
    }, []);
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');
        getCatalogPage({ genre, page, sort, media_type: type, ...(country && { country }), ...(year && { year }) })
            .then((result) => { if (!cancelled) setData(result); })
            .catch((e: unknown) => { if (!cancelled) { setError(getErrorMessage(e)); setData(null); } })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [genre, page, country, year, sort, type]);
    const apply = () => {
        const next = new URLSearchParams();
        if (draft.country) next.set('country', draft.country);
        if (draft.year) next.set('year', draft.year);
        if (draft.type !== 'all') next.set('media_type', draft.type);
        if (draft.sort !== 'rating') next.set('sort', draft.sort);
        setParams(next);
    };
    const change = (key: string, value: string) => {
        const next = new URLSearchParams(params);
        if (value) next.set(key, value); else next.delete(key);
        if (key !== 'page') next.delete('page');
        setParams(next);
    };
    if (!genres.some(([slug]) => slug === genre)) return <Navigate to="/catalog/drama" replace />;
    return <>
        <header className={styles.pageHeader}><div><h1>Каталог</h1>
            <p className={styles.lead}>Фильмы и сериалы по жанрам</p></div></header>
        <nav className={styles.genreNav} aria-label="Жанры">
            {genres.map(([slug, name]) => <NavLink key={slug} to={`/catalog/${slug}`}
                className={slug === genre ? styles.segmentButtonActive : styles.segmentButton}>{name}</NavLink>)}
        </nav>
        <form className={styles.mediaFilters} onSubmit={(e) => { e.preventDefault(); apply(); }}>
            <label className={styles.filterField}><span>Тип</span>
                <select className={styles.input} value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })}>
                    <option value="all">Все</option><option value="movie">Фильмы</option><option value="series">Сериалы</option>
                </select>
            </label>
            <label className={`${styles.filterField} ${styles.catalogCountry}`}><span>Страна</span>
                <select className={styles.input} value={draft.country} disabled={!filters} onChange={(e) => setDraft({ ...draft, country: e.target.value })}>
                    <option value="">{filters ? 'Все' : 'Загрузка…'}</option>
                    {filters?.countries.map((item) => <option key={item.id} value={item.id}>{item.country}</option>)}
                </select>
            </label>
            <label className={styles.filterField}><span>Год</span>
                <input className={styles.input} type="number" min="1888" max="2100" placeholder="Все" value={draft.year}
                    onChange={(e) => setDraft({ ...draft, year: e.target.value })} />
            </label>
            <label className={styles.filterField}><span>Сортировка</span>
                <select className={styles.input} value={draft.sort} onChange={(e) => setDraft({ ...draft, sort: e.target.value })}>
                    <option value="rating">По рейтингу</option><option value="votes">По числу оценок</option>
                    <option value="year">По году</option>
                </select>
            </label>
            <div className={styles.catalogFilterActions}>
                <button className={styles.buttonQuiet} type="submit">Применить</button>
                <button className={styles.buttonQuiet} type="button" onClick={() => {
                    setDraft({ country: '', year: '', sort: 'rating', type: 'all' }); setParams({});
                }}>Сбросить</button>
            </div>
        </form>
        <section className={styles.section}>
            <h2>{genres.find(([slug]) => slug === genre)?.[1]}</h2>
            {loading ? <MediaSkeleton count={20} /> : error ? <ErrorMessage message={error} /> :
                data?.items.length ? <div className={styles.grid}>{data.items.map((item) =>
                    <TitleCard key={item.kinopoisk_id} item={item} />)}</div> : <p className={styles.empty}>Ничего не найдено</p>}
            {!loading && data && data.total_pages > 1 && <div className={styles.pagination}>
                <button className={styles.buttonQuiet} disabled={page <= 1} onClick={() => change('page', String(page - 1))}>Назад</button>
                <span>Страница {page} из {data.total_pages}</span>
                <button className={styles.buttonQuiet} disabled={page >= data.total_pages} onClick={() => change('page', String(page + 1))}>Далее</button>
            </div>}
        </section>
    </>;
}