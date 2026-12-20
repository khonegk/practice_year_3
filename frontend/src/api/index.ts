import axios from 'axios';
import type { AxiosError } from 'axios';
import type { Entry, EntryCreate, EntryUpdate, LoginData, RegisterData, SearchResult, TitleDetails, Token, User, WatchlistItem } from '../types';
const TOKEN_KEY = 'token';

export const getStoredToken = (): string | null => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token: string): void => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = (): void => localStorage.removeItem(TOKEN_KEY);

export const apiClient = axios.create({
    baseURL: 'http://localhost:8000',
    timeout: 5000,
});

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
    });
    return response.data;
};
export const removeFromWatchlist = async (id: number): Promise<void> => {
    await apiClient.delete(`/watchlist/${id}`);
};