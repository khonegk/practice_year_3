import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getErrorMessage, getProfile, getProfileFavorites, getRelationship, profileCoverUrl, setFollowing as updateFollowing } from '../api';
import { ConnectionsList } from '../components/ConnectionsList';
import { ErrorMessage } from '../components/ErrorMessage';
import { ProfileEdit } from '../components/ProfileEdit';
import { ProfileCatalogCard, ProfileJournal, ProfileTile } from '../components/ProfileMedia';
import { coverImageStyle } from '../components/ProfileCoverEditor';
import { initialMediaFilters, matchesMediaFilters, MediaFilters } from '../components/MediaFilters';
import { ProfileAvatar } from '../components/ProfilePersonRow';
import { ProfileRatingChart } from '../components/ProfileRatingChart';
import { useAuthStore } from '../stores/useAuthStore';
import type { Profile } from '../types/profile';
import type { WatchlistItem } from '../types';
import styles from '../styles/profile.module.css';

const tabs = [
    ['profile', 'Профиль'], ['journal', 'Дневник'], ['watched', 'Просмотрено'],
    ['lists', 'Списки'], ['wanted', 'Хочу посмотреть'],
] as const;
type Tab = typeof tabs[number][0] | 'favorites' | 'followers' | 'following';

export function ProfilePage() {
    const params = useParams();
    const [search, setSearch] = useSearchParams();
    const user = useAuthStore((s) => s.user);
    const token = useAuthStore((s) => s.token);
    const loadUser = useAuthStore((s) => s.loadUser);
    const username = params.username ?? user?.username;
    const own = !!user && !!username && user.username.toLowerCase() === username.toLowerCase();
    const requested = search.get('tab') === 'ratings' ? 'watched' : search.get('tab') ?? 'profile';
    const tab: Tab = [...tabs.map(([key]) => key), 'favorites', 'followers', 'following'].includes(requested)
        ? requested as Tab : 'profile';
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionError, setActionError] = useState('');
    const [following, setFollowing] = useState<boolean | null>(null);
    const [busy, setBusy] = useState(false);
    const [editing, setEditing] = useState(false);
    const [filters, setFilters] = useState(initialMediaFilters);
    const [retry, setRetry] = useState(0);
    const [remoteFavorites, setRemoteFavorites] = useState<WatchlistItem[]>([]);
    const [favoriteOffset, setFavoriteOffset] = useState<number | null>(null);
    const [favoriteLoading, setFavoriteLoading] = useState(false);
    const [favoriteNotice, setFavoriteNotice] = useState('');

    useEffect(() => {
        let cancelled = false;
        setProfile(null); setLoading(true); setError(''); setActionError(''); setEditing(false);
        if (!username) return;
        getProfile(username).then((data) => { if (!cancelled) setProfile(data); })
            .catch((cause: unknown) => { if (!cancelled) setError(getErrorMessage(cause)); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [username, retry]);

    useEffect(() => {
        let cancelled = false;
        setRemoteFavorites([]); setFavoriteOffset(null); setFavoriteNotice('');
        if (!username) { setFavoriteLoading(false); return; }
        setFavoriteLoading(true);
        getProfileFavorites(username).then((page) => {
            if (!cancelled) {
                setRemoteFavorites(page.items); setFavoriteOffset(page.next_offset);
                if (page.unavailable) setFavoriteNotice('Часть любимых фильмов сейчас недоступна');
            }
        }).catch((cause: unknown) => { if (!cancelled) setFavoriteNotice(getErrorMessage(cause)); })
            .finally(() => { if (!cancelled) setFavoriteLoading(false); });
        return () => { cancelled = true; };
    }, [username, retry]);

    const loadMoreFavorites = async () => {
        if (!username || favoriteOffset === null) return;
        setFavoriteLoading(true); setFavoriteNotice('');
        try {
            const page = await getProfileFavorites(username, favoriteOffset);
            setRemoteFavorites((current) => [...current, ...page.items]); setFavoriteOffset(page.next_offset);
            if (page.unavailable) setFavoriteNotice('Часть любимых фильмов сейчас недоступна');
        } catch (cause) { setFavoriteNotice(getErrorMessage(cause)); }
        finally { setFavoriteLoading(false); }
    };

    useEffect(() => {
        let cancelled = false;
        setFollowing(null);
        if (token && user && username && !own) {
            getRelationship(username).then((value) => { if (!cancelled) setFollowing(value); })
                .catch((cause: unknown) => { if (!cancelled) setActionError(getErrorMessage(cause)); });
        }
        return () => { cancelled = true; };
    }, [token, user, username, own]);

    const selectTab = (next: Tab) => {
        setFilters(initialMediaFilters);
        setSearch(next === 'profile' ? {} : { tab: next });
    };
    const toggleFollow = async () => {
        if (!username || following === null) return;
        setBusy(true); setActionError('');
        try {
            await updateFollowing(username, !following);
            setFollowing(!following);
            setProfile(await getProfile(username));
        } catch (cause) { setActionError(getErrorMessage(cause)); }
        finally { setBusy(false); }
    };
    const saved = async () => {
        if (!username) return;
        await loadUser();
        setProfile(await getProfile(username));
    };

    if (loading) return <p className={styles.muted} role="status">Загружаем профиль...</p>;
    if (error || !profile) return <ErrorMessage message={error || 'Профиль не найден'} onRetry={() => setRetry((n) => n + 1)} />;
    const localFavorites = [...profile.entries, ...profile.watchlist].filter((item) => item.is_favorite);
    const favorites = [...localFavorites, ...remoteFavorites.filter((item) =>
        !localFavorites.some((local) => local.kinopoisk_id === item.kinopoisk_id))];
    const movies = profile.entries.filter((item) => item.media_type === 'movie').length;
    const year = new Date().getFullYear();
    const thisYear = profile.entries.filter((item) => item.watched_at.startsWith(String(year))).length;
    const signedIn = !!token;
    const visibleEntries = profile.entries.filter((item) => matchesMediaFilters(item, filters));
    if (filters.sort === 'title') visibleEntries.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
    if (filters.sort === 'year') visibleEntries.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    if (filters.sort === 'rating') visibleEntries.sort((a, b) => b.rating - a.rating);
    const tile = (item: typeof favorites[number], index: number) =>
        <ProfileTile key={`${item.kinopoisk_id ?? 'manual'}-${'id' in item ? item.id : index}`}
            item={item} own={own} signedIn={signedIn} />;
    const tileGrid = (items: typeof favorites, compact = false) => <div className={compact ? styles.compactGrid : styles.posterGrid}>
        {items.map(tile)}
    </div>;
    return <div className={styles.profile}>
        <div className={styles.cover}>
            {profile.cover_url && <img src={profileCoverUrl(profile.cover_url)} alt=""
                style={coverImageStyle(profile.cover_position_x, profile.cover_position_y, profile.cover_zoom)} />}
        </div>
        <section className={styles.identity}>
            <ProfileAvatar person={profile} large />
            <div className={styles.identityText}>
                <div className={styles.nameRow}>
                    <h1>{profile.full_name}</h1>
                    {own && <button className={styles.editButton} onClick={() => setEditing(true)}>Настройки профиля</button>}
                </div>
                <span className={styles.handle}>@{profile.username}</span>
                {profile.bio && <p className={styles.bio}>{profile.bio}</p>}
                {!own && <div className={styles.identityActions}>
                    {token ? <button className={styles.followButton} disabled={busy || following === null}
                            onClick={() => void toggleFollow()}>{following ? 'Отписаться' : 'Подписаться'}</button>
                            : <Link to="/login" state={{ from: `/profile/${profile.username}` }}>Войти, чтобы подписаться</Link>}
                </div>}
            </div>
            <div className={styles.totals}>
                <div><strong>{movies}</strong><span>фильмов</span></div>
                <div><strong>{profile.entries.length - movies}</strong><span>сериалов</span></div>
                <div><strong>{thisYear}</strong><span>за {year} год</span></div>
                <button onClick={() => selectTab('followers')}><strong>{profile.followers_count}</strong><span>подписчики</span></button>
                <button onClick={() => selectTab('following')}><strong>{profile.following_count}</strong><span>подписки</span></button>
            </div>
        </section>
        {actionError && <ErrorMessage message={actionError} />}
        <nav className={styles.tabs} aria-label="Разделы профиля">
            {tabs.map(([key, label]) => <button key={key} className={tab === key ? styles.tabActive : styles.tab}
                aria-current={tab === key ? 'page' : undefined} onClick={() => selectTab(key)}>{label}</button>)}
        </nav>
        {tab === 'profile' && <div className={styles.overview}>
            <div className={styles.primaryColumn}>
                <section><div className={styles.sectionHeading}><h2>Любимое</h2>
                    {(favorites.length > 4 || favoriteOffset !== null) && <button className={styles.textButton} onClick={() => selectTab('favorites')}>Все</button>}</div>
                    {favorites.length ? tileGrid(favorites.slice(0, 4)) : <p className={styles.muted}>
                        {favoriteLoading ? 'Загружаем любимое...' : favoriteNotice || 'Пока ничего не добавлено в любимое'}</p>}
                </section>
                <section><div className={styles.sectionHeading}><h2>Недавно просмотрено</h2>
                    {profile.entries.length > 6 && <button className={styles.textButton} onClick={() => selectTab('journal')}>Все</button>}</div>
                    {profile.entries.length ? tileGrid(profile.entries.slice(0, 6), true) : <p className={styles.muted}>Просмотров пока нет</p>}
                </section>
            </div>
            <aside className={styles.sideColumn}>
                <section><h2>{own ? 'Мои оценки' : 'Оценки'}</h2><ProfileRatingChart entries={profile.entries} /></section>
                <section><div className={styles.sectionHeading}><h2>Дневник</h2></div>
                    {profile.entries.length ? <ProfileJournal entries={profile.entries.slice(0, 6)} own={own} signedIn={signedIn} />
                        : <p className={styles.muted}>Записей пока нет</p>}
                </section>
            </aside>
        </div>}
        {tab === 'journal' && <section className={styles.tabContent}><h2>Дневник</h2>
            {profile.entries.length ? <ProfileJournal entries={profile.entries} own={own} signedIn={signedIn} /> : <p className={styles.muted}>Записей пока нет</p>}
        </section>}
        {tab === 'watched' && <section className={styles.tabContent}><h2>Просмотрено</h2>
            <MediaFilters items={profile.entries} value={filters} onChange={setFilters} sortOptions={[
                { value: 'default', label: 'Сначала новые' }, { value: 'title', label: 'По названию' },
                { value: 'year', label: 'По году' }, { value: 'rating', label: 'По оценке' },
            ]} />
            {visibleEntries.length ? <div className={styles.sixGrid}>{visibleEntries.map((item) =>
                <ProfileCatalogCard key={item.id} item={item} own={own} signedIn={signedIn} />)}</div>
                : <p className={styles.muted}>Нет просмотров по выбранным условиям</p>}
        </section>}
        {tab === 'lists' && <section className={styles.tabContent}><h2>Списки</h2>
            <div className={styles.listLinks}>
                <button onClick={() => selectTab('favorites')}>Любимое <span>Открыть</span></button>
                <button onClick={() => selectTab('watched')}>Просмотрено <span>{profile.entries.length}</span></button>
                <button onClick={() => selectTab('wanted')}>Хочу посмотреть <span>{profile.watchlist.length}</span></button>
            </div>
        </section>}
        {tab === 'favorites' && <section className={styles.tabContent}><h2>Любимое</h2>
            {favorites.length ? tileGrid(favorites) : <p className={styles.muted}>Пока ничего не добавлено в любимое</p>}
            {favoriteNotice && <p className={styles.muted}>{favoriteNotice}</p>}
            {favoriteLoading && <p className={styles.muted}>Загружаем любимое...</p>}
            {favoriteOffset !== null && <button className={styles.moreButton} disabled={favoriteLoading}
                onClick={() => void loadMoreFavorites()}>Показать ещё</button>}
        </section>}
        {tab === 'wanted' && <section className={styles.tabContent}><h2>Хочу посмотреть</h2>
            {profile.watchlist.length ? <div className={styles.sixGrid}>{profile.watchlist.map((item) =>
                <ProfileCatalogCard key={item.kinopoisk_id} item={item} own={own} signedIn={signedIn} />)}</div>
                : <p className={styles.muted}>Список пока пуст</p>}
        </section>}
        {(tab === 'followers' || tab === 'following') && <section className={styles.tabContent}>
            <h2>{tab === 'followers' ? 'Подписчики' : 'Подписки'}</h2>
            <ConnectionsList username={profile.username} kind={tab} />
        </section>}
        {editing && own && <ProfileEdit profile={profile} onClose={() => setEditing(false)} onSaved={saved} />}
    </div>;
}
