import type { Entry, WatchlistItem } from './index';

export interface ProfilePerson {
    username: string;
    full_name: string;
    avatar_url: string | null;
}

export interface Profile extends ProfilePerson {
    bio: string;
    cover_url: string | null;
    cover_position_x: number;
    cover_position_y: number;
    cover_zoom: number;
    avatar_crop_x: number;
    avatar_crop_y: number;
    avatar_zoom: number;
    avatar_rotation: number;
    followers_count: number;
    following_count: number;
    entries: Entry[];
    watchlist: WatchlistItem[];
}

export interface ProfileUpdate {
    full_name: string;
    bio: string;
    avatar_url: string | null;
    avatar_data?: string;
    avatar_source?: string;
    remove_avatar?: boolean;
    avatar_crop_x: number;
    avatar_crop_y: number;
    avatar_zoom: number;
    avatar_rotation: number;
    cover_url: string | null;
    cover_data?: string;
    remove_cover?: boolean;
    cover_position_x: number;
    cover_position_y: number;
    cover_zoom: number;
}

export interface ProfileFavorites {
    items: WatchlistItem[];
    next_offset: number | null;
    unavailable: number;
}
