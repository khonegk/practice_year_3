import axios from 'axios';
import type { AxiosError } from 'axios';
import type { CatalogFilters, CatalogPageData, Entry, EntryCreate, EntryUpdate, LoginData, MediaItem, RegisterData, SearchResult, TitleDetails, Token, User, WatchlistItem } from '../types';
import type { Profile, ProfileFavorites, ProfilePerson, ProfileUpdate } from '../types/profile';
const TOKEN_KEY = 'token';

export const getStoredToken = (): string | null => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token: string): void => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = (): void => localStorage.removeItem(TOKEN_KEY);

export const apiClient = axios.create({
    baseURL: 'http://localhost:8000',
    timeout: 5000,
});

export function profileCoverUrl(url: string | null): string | undefined {
    if (!url) return undefined;
    return url.startsWith('/') ? new URL(url, apiClient.defaults.baseURL).href : url;
}

apiClient.interceptors.request.use((config) => {
    const token = getStoredToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

apiClient.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
        const isLoginRequest = error.config?.url === '/auth/login';
        if (error.response?.status === 401 && !isLoginRequest) {
            clearToken();
            window.location.href = '/login';
        }
        return Promise.reject(error);
    },
);

export function getErrorMessage(error: unknown): string {
    if (!axios.isAxiosError(error)) {
        return 'Неизвестная ошибка';
    }
    if (!error.response) {
        return 'Не удалось подключиться к серверу. Проверьте, что бэкенд запущен.';
    }
    const detail = (error.response.data as { detail?: unknown } | undefined)?.detail;
    if (typeof detail === 'string') {
        return detail;
    }
    if (Array.isArray(detail)) {
        const messages = detail
            .map((item) => String((item as { msg?: unknown }).msg ?? '').replace('Value error, ', ''))
            .filter(Boolean);
        if (messages.length > 0) {
            return messages.join('. ');
        }
    }
    return `Ошибка сервера (${error.response.status})`;
}

export const loginRequest = async (data: LoginData): Promise<Token> => {
    const response = await apiClient.post<Token>('/auth/login', data);
    return response.data;
};
export const registerRequest = async (data: RegisterData): Promise<Token> => {
    const response = await apiClient.post<Token>('/auth/register', data);
    return response.data;
};
export const getMe = async (): Promise<User> => {
    const response = await apiClient.get<User>('/auth/me');
    return response.data;
};
export const getEntries = async (): Promise<Entry[]> => {
    const response = await apiClient.get<Entry[]>('/entries/');
    return response.data;
};
export const getEntry = async (id: number): Promise<Entry> => {
    const response = await apiClient.get<Entry>(`/entries/${id}`);
    return response.data;
};
export const createEntry = async (data: EntryCreate): Promise<Entry> => {
    const response = await apiClient.post<Entry>('/entries/', data);
    return response.data;
};
export const updateEntry = async (id: number, data: EntryUpdate): Promise<Entry> => {
    const response = await apiClient.patch<Entry>(`/entries/${id}`, data);
    return response.data;
};
export const deleteEntry = async (id: number): Promise<void> => {
    await apiClient.delete(`/entries/${id}`);
};
export const searchTitles = async (query: string): Promise<SearchResult[]> => {
    const response = await apiClient.get<SearchResult[]>('/search/', { params: { q: query } });
    return response.data;
};
export const getTitleDetails = async (id: number): Promise<TitleDetails> => {
    const response = await apiClient.get<TitleDetails>(`/search/details/${id}`);
    return response.data;
};
export const getWatchlist = async (): Promise<WatchlistItem[]> => {
    const response = await apiClient.get<WatchlistItem[]>('/watchlist/');
    return response.data;
};
export const addToWatchlist = async (item: SearchResult): Promise<WatchlistItem> => {
    const response = await apiClient.post<WatchlistItem>('/watchlist/', {
        kinopoisk_id: item.kinopoisk_id,
        title: item.title,
        media_type: item.media_type,
        poster_url: item.poster_url,
        year: item.year,
        genres: item.genres,
        countries: item.countries,
    });
    return response.data;
};
export const removeFromWatchlist = async (id: number): Promise<void> => {
    await apiClient.delete(`/watchlist/${id}`);
};
export const setManualWatchlistFavorite = async (id: number, isFavorite: boolean): Promise<void> => {
    await apiClient.patch(`/watchlist/${id}/favorite`, { is_favorite: isFavorite });
};
export const addMediaToWatchlist = async (item: MediaItem): Promise<WatchlistItem> =>
    (await apiClient.post<WatchlistItem>('/watchlist/', {
        kinopoisk_id: item.kinopoisk_id, title: item.title, media_type: item.media_type,
        poster_url: item.poster_url, year: item.year, genres: item.genres, countries: item.countries,
        imdb_id: item.imdb_id, description: item.description, duration: item.duration,
        seasons_count: item.seasons_count, rating_kinopoisk: item.rating_kinopoisk, rating_imdb: item.rating_imdb,
    })).data;
export const moveEntryToWatchlist = async (id: number): Promise<WatchlistItem> =>
    (await apiClient.post<WatchlistItem>(`/watchlist/from-entry/${id}`)).data;

export const getCatalogFilters = async (): Promise<CatalogFilters> => (await apiClient.get<CatalogFilters>('/catalog/filters')).data;
export const getCatalogPage = async (params: Record<string, string | number>): Promise<CatalogPageData> =>
    (await apiClient.get<CatalogPageData>('/catalog/', { params, timeout: 25000 })).data;
export const getCatalogTitle = async (id: number): Promise<SearchResult> =>
    (await apiClient.get<SearchResult>(`/catalog/title/${id}`, { timeout: 25000 })).data;
export const getFavoriteIds = async (): Promise<number[]> => (await apiClient.get<number[]>('/catalog/favorites')).data;
export const setTitleFavorite = async (id: number, favorite: boolean): Promise<void> => {
    if (favorite) await apiClient.put(`/catalog/favorites/${id}`);
    else await apiClient.delete(`/catalog/favorites/${id}`);
};

export const searchProfiles = async (q: string): Promise<ProfilePerson[]> =>
    (await apiClient.get<ProfilePerson[]>('/profiles/', { params: { q } })).data;
export const getProfile = async (username: string): Promise<Profile> =>
    (await apiClient.get<Profile>(`/profiles/${encodeURIComponent(username)}`)).data;
export const getProfileFavorites = async (username: string, offset = 0): Promise<ProfileFavorites> =>
    (await apiClient.get<ProfileFavorites>(`/profiles/${encodeURIComponent(username)}/favorites`,
        { params: { offset }, timeout: 90000 })).data;
export const updateProfile = async (data: ProfileUpdate): Promise<void> => {
    await apiClient.patch('/profiles/me', data);
};
export const getRelationship = async (username: string): Promise<boolean> =>
    (await apiClient.get<{ following: boolean }>(`/profiles/${encodeURIComponent(username)}/relationship`)).data.following;
export const setFollowing = async (username: string, following: boolean): Promise<void> => {
    const url = `/profiles/${encodeURIComponent(username)}/follow`;
    if (following) await apiClient.put(url);
    else await apiClient.delete(url);
};
export const getConnections = async (username: string, kind: 'followers' | 'following', offset = 0): Promise<ProfilePerson[]> =>
    (await apiClient.get<ProfilePerson[]>(`/profiles/${encodeURIComponent(username)}/${kind}`, { params: { offset } })).data;