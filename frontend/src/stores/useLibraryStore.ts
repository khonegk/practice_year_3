import { create } from 'zustand';
import { addMediaToWatchlist, createEntry, deleteEntry, getEntries, getErrorMessage, getWatchlist, moveEntryToWatchlist, removeFromWatchlist } from '../api';
import type { Entry, EntryCreate, MediaItem, WatchlistItem } from '../types';
import { useEntriesStore } from './useEntriesStore';

type Dialog = { kind: 'watched'; item: MediaItem } | { kind: 'move'; id: number; title: string }
    | { kind: 'remove'; id: number; title: string } | { kind: 'removeWatched'; id: number; title: string };

function sameTitle(left: MediaItem, right: MediaItem) {
    if (left.kinopoisk_id && left.kinopoisk_id > 0 && right.kinopoisk_id && right.kinopoisk_id > 0) {
        return left.kinopoisk_id === right.kinopoisk_id;
    }
    const normalize = (value: string) => value.toLocaleLowerCase().trim().replace(/\s+/g, ' ');
    return left.media_type === right.media_type && normalize(left.title) === normalize(right.title)
        && (!left.year || !right.year || left.year === right.year);
}

export function libraryStatus(item: MediaItem, entries: Entry[], wanted: WatchlistItem[]) {
    const entry = entries.find((entry) => sameTitle(item, entry));
    const watch = wanted.find((watch) => sameTitle(item, watch));
    return { entry, watch };
}

interface LibraryStore {
    entries: Entry[];
    wanted: WatchlistItem[];
    ready: boolean;
    busy: boolean;
    error: string;
    dialog: Dialog | null;
    load: () => Promise<void>;
    reset: () => void;
    close: () => void;
    dismissError: () => void;
    watch: (item: MediaItem) => void;
    want: (item: MediaItem) => Promise<boolean>;
    save: (data: EntryCreate) => Promise<boolean>;
    confirm: () => Promise<boolean>;
    refresh: () => Promise<void>;
}

let requestVersion = 0;
export const useLibraryStore = create<LibraryStore>((set, get) => ({
    entries: [], wanted: [], ready: false, busy: false, error: '', dialog: null,
    load: async () => {
        const version = ++requestVersion;
        try {
            const [entries, wanted] = await Promise.all([getEntries(), getWatchlist()]);
            if (version === requestVersion) set({ entries, wanted, ready: true, error: '' });
        } catch (error) {
            if (version === requestVersion) set({ ready: false, error: getErrorMessage(error) });
        }
    },
    reset: () => {
        ++requestVersion;
        set({ entries: [], wanted: [], ready: false, busy: false, error: '', dialog: null });
    },
    close: () => { if (!get().busy) set({ dialog: null, error: '' }); },
    dismissError: () => set({ error: '' }),
    refresh: async () => {
        await get().load();
        void useEntriesStore.getState().fetchEntries();
    },
    watch: (item) => {
        const { entries, wanted, busy, ready } = get();
        if (busy || !ready) return;
        const { entry, watch } = libraryStatus(item, entries, wanted);
        if (entry) { set({ error: '', dialog: { kind: 'removeWatched', id: entry.id, title: entry.title } }); return; }
        const id = watch?.kinopoisk_id;
        set({ error: '', dialog: { kind: 'watched', item: {
            ...item, ...watch,
            kinopoisk_id: id && id > 0 ? id : item.kinopoisk_id && item.kinopoisk_id > 0 ? item.kinopoisk_id : null,
            year: watch?.year ?? item.year,
            genres: watch?.genres.length ? watch.genres : item.genres,
            countries: watch?.countries.length ? watch.countries : item.countries,
            imdb_id: watch?.imdb_id ?? item.imdb_id,
            description: watch?.description ?? item.description,
            duration: watch?.duration ?? item.duration,
            seasons_count: watch?.seasons_count ?? item.seasons_count,
            rating_kinopoisk: watch?.rating_kinopoisk ?? item.rating_kinopoisk,
            rating_imdb: watch?.rating_imdb ?? item.rating_imdb,
            watchlist_id: id, is_favorite: watch?.is_favorite ?? item.is_favorite,
        } } });
    },
    want: async (item) => {
        const { entries, wanted, busy, ready } = get();
        if (busy || !ready) return false;
        const { entry, watch } = libraryStatus(item, entries, wanted);
        set({ error: '' });
        if (entry) { set({ dialog: { kind: 'move', id: entry.id, title: entry.title } }); return false; }
        if (watch) { set({ dialog: { kind: 'remove', id: watch.kinopoisk_id, title: watch.title } }); return false; }
        set({ busy: true });
        try {
            await addMediaToWatchlist(item);
            await get().refresh();
            return true;
        } catch (error) { set({ error: getErrorMessage(error) }); return false; }
        finally { set({ busy: false }); }
    },
    save: async (data) => {
        set({ busy: true, error: '' });
        try {
            await createEntry(data);
            set({ dialog: null });
            await get().refresh();
            return true;
        } catch (error) { set({ error: getErrorMessage(error) }); return false; }
        finally { set({ busy: false }); }
    },
    confirm: async () => {
        const dialog = get().dialog;
        if (!dialog || dialog.kind === 'watched' || get().busy) return false;
        set({ busy: true, error: '' });
        try {
            if (dialog.kind === 'move') await moveEntryToWatchlist(dialog.id);
            else if (dialog.kind === 'removeWatched') await deleteEntry(dialog.id);
            else await removeFromWatchlist(dialog.id);
            set({ dialog: null });
            await get().refresh();
            return true;
        } catch (error) { set({ error: getErrorMessage(error) }); return false; }
        finally { set({ busy: false }); }
    },
}));