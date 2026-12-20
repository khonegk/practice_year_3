import { create } from 'zustand';
import { createEntry, deleteEntry, getEntries, getErrorMessage, updateEntry } from '../api';
import type { ActionState, Entry, EntryCreate, RequestState } from '../types';

interface EntriesStore {
    state: RequestState<Entry[]>;
    action: ActionState;
    fetchEntries: () => Promise<void>;
    addEntry: (data: EntryCreate) => Promise<boolean>;
    rateEntry: (id: number, rating: number) => Promise<void>;
    removeEntry: (id: number) => Promise<void>;
}

export const useEntriesStore = create<EntriesStore>((set, get) => ({
    state: { status: 'idle' },
    action: { status: 'idle' },
    fetchEntries: async () => {
        set({ state: { status: 'loading' } });
        try {
            const data = await getEntries();
            set({ state: { status: 'success', data } });
        } catch (error) {
            set({ state: { status: 'error', message: getErrorMessage(error) } });
        }
    },
    addEntry: async (data) => {
        set({ action: { status: 'loading' } });
        try {
            const created = await createEntry(data);
            const current = get().state;
            if (current.status === 'success') {
                set({ state: { status: 'success', data: [...current.data, created] } });
            }
            set({ action: { status: 'idle' } });
            return true;
        } catch (error) {
            set({ action: { status: 'error', message: getErrorMessage(error) } });
            return false;
        }
    },
    rateEntry: async (id, rating) => {
        set({ action: { status: 'loading' } });
        try {
            const updated = await updateEntry(id, { rating });
            const current = get().state;
            if (current.status === 'success') {
                const data = current.data.map((item) => (item.id === updated.id ? updated : item));
                set({ state: { status: 'success', data } });
            }
            set({ action: { status: 'idle' } });
        } catch (error) {
            set({ action: { status: 'error', message: getErrorMessage(error) } });
        }
    },
    removeEntry: async (id) => {
        set({ action: { status: 'loading' } });
        try {
            await deleteEntry(id);
            const current = get().state;
            if (current.status === 'success') {
                const data = current.data.filter((item) => item.id !== id);
                set({ state: { status: 'success', data } });
            }
            set({ action: { status: 'idle' } });
        } catch (error) {
            set({ action: { status: 'error', message: getErrorMessage(error) } });
        }
    },
}));