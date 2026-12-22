import type { Entry } from '../types';
import { MediaCard } from './MediaCard';

export function EntryCard({ entry }: { entry: Entry }) {
    return <MediaCard item={{ ...entry, entry_id: entry.id }} />;
}