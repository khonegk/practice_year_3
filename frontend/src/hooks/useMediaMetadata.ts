import { useEffect, useMemo, useState } from 'react';
import { getCatalogTitle } from '../api';
import type { SearchResult } from '../types';

type Metadata = { year: number | null; genres: string[]; countries: string[] };
type Item = { kinopoisk_id: number | null; year?: number | null; genres?: string[]; countries?: string[] };
const requests = new Map<number, Promise<SearchResult>>();

function fetchMetadata(id: number) {
    let request = requests.get(id);
    if (!request) {
        request = getCatalogTitle(id).catch((error: unknown) => {
            requests.delete(id);
            throw error;
        });
        requests.set(id, request);
    }
    return request;
}

export function useMediaMetadata<T extends Item>(items: T[]) {
    const [metadata, setMetadata] = useState<Record<number, Metadata>>({});
    const [loading, setLoading] = useState(false);
    useEffect(() => {
        let cancelled = false;
        const ids = [...new Set(items.filter((item) => item.kinopoisk_id != null && item.kinopoisk_id > 0 &&
            (!item.year || !item.genres?.length || !item.countries?.length)).map((item) => item.kinopoisk_id!))];
        if (!ids.length) { setLoading(false); return; }
        setLoading(true);
        let next = 0;
        const worker = async () => {
            while (!cancelled && next < ids.length) {
                const id = ids[next++];
                try {
                    const data = await fetchMetadata(id);
                    if (!cancelled) setMetadata((current) => ({ ...current, [id]: data }));
                } catch { /* The list remains usable when details are unavailable. */ }
            }
        };
        Promise.all(Array.from({ length: Math.min(4, ids.length) }, worker))
            .then(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [items]);
    const enriched = useMemo(() => items.map((item) => {
        const data = item.kinopoisk_id == null ? undefined : metadata[item.kinopoisk_id];
        return data ? { ...item, year: item.year ?? data.year, genres: item.genres?.length ? item.genres : data.genres,
            countries: item.countries?.length ? item.countries : data.countries } : item;
    }), [items, metadata]);
    return { items: enriched, loading };
}