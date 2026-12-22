import type { SearchResult, WatchlistItem } from '../types';
import { MediaCard } from './MediaCard';

export function TitleCard({ item }: { item: SearchResult | WatchlistItem }) {
    return <MediaCard item={item.kinopoisk_id > 0 ? item : {
        ...item, kinopoisk_id: null, watchlist_id: item.kinopoisk_id,
    }} />;
}