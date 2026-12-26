export type MediaType = 'movie' | 'series';
export interface Entry {
    id: number;
    title: string;
    media_type: MediaType;
    watched_at: string;
    rating: number;
    is_favorite: boolean;
    year: number | null;
    genres: string[];
    countries: string[];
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
    watchlist_id?: number;
    year?: number | null;
    genres?: string[];
    countries?: string[];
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
    genres: string[];
    countries: string[];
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
    genres: string[];
    countries: string[];
    imdb_id?: string | null;
    description?: string | null;
    duration?: number | null;
    seasons_count?: number | null;
    rating_kinopoisk?: number | null;
    rating_imdb?: number | null;
    is_favorite?: boolean;
}

export interface MediaItem {
    kinopoisk_id: number | null;
    title: string;
    media_type: MediaType;
    poster_url: string | null;
    year?: number | null;
    genres?: string[];
    countries?: string[];
    description?: string | null;
    duration?: number | null;
    seasons_count?: number | null;
    imdb_id?: string | null;
    rating_kinopoisk?: number | null;
    rating_imdb?: number | null;
    entry_id?: number;
    watchlist_id?: number;
    is_favorite?: boolean;
}

export interface CatalogFilters {
    genres: { slug: string; name: string }[];
    countries: { id: number; country: string }[];
}
export interface CatalogPageData {
    items: SearchResult[];
    total_pages: number;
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
    avatar_url?: string | null;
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
