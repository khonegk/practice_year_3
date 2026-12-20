export type MediaType = 'movie' | 'series';
export interface Entry {
    id: number;
    title: string;
    media_type: MediaType;
    watched_at: string;
    rating: number;
    is_favorite: boolean;
    kinopoisk_id: number | null;
    imdb_id: string | null;
    poster_url: string | null;
    description: string | null;
    duration: number | null;
    seasons_count: number | null;
    rating_kinopoisk: number | null;
    rating_imdb: number | null;
}
export interface EntryCreate {
    title: string;
    media_type: MediaType;
    watched_at: string;
    rating: number;
    is_favorite?: boolean;
    kinopoisk_id?: number | null;
    imdb_id?: string | null;
    poster_url?: string | null;
    description?: string | null;
    duration?: number | null;
    seasons_count?: number | null;
    rating_kinopoisk?: number | null;
    rating_imdb?: number | null;
}
export interface SearchResult {
    kinopoisk_id: number;
    imdb_id: string | null;
    title: string;
    original_title: string | null;
    year: number | null;
    media_type: MediaType;
    poster_url: string | null;
    description: string | null;
    duration: number | null;
    seasons_count: number | null;
    rating_kinopoisk: number | null;
    rating_imdb: number | null;
}
export interface TitleDetails {
    description: string | null;
    slogan: string | null;
    year: number | null;
    duration: number | null;
    seasons_count: number | null;
    genres: string[];
    countries: string[];
}
export interface WatchlistItem {
    kinopoisk_id: number;
    title: string;
    media_type: MediaType;
    poster_url: string | null;
    year: number | null;
}
export interface EntryUpdate {
    title?: string;
    media_type?: MediaType;
    watched_at?: string;
    rating?: number;
    is_favorite?: boolean;
}
export interface User {
    id: number;
    username: string;
    full_name: string;
}
export interface LoginData {
    username: string;
    password: string;
}
export interface RegisterData extends LoginData {
    full_name: string;
}
export interface Token {
    access_token: string;
    token_type: string;
}
export type RequestState<T> =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'error'; message: string }
    | { status: 'success'; data: T };
export type ActionState =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'error'; message: string };