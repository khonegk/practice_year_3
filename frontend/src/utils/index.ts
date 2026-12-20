import type { Entry, MediaType } from '../types';

export const MEDIA_LABELS: Record<MediaType, string> = {
    movie: 'Фильм',
    series: 'Сериал',
};

export function todayISO(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
}

export function formatDate(iso: string): string {
    const [year, month, day] = iso.split('-');
    return `${day}.${month}.${year}`;
}

export function byDateDesc(a: Entry, b: Entry): number {
    return b.watched_at.localeCompare(a.watched_at) || b.id - a.id;
}

export function hueFromTitle(title: string): number {
    let sum = 0;
    for (const char of title) {
        sum = (sum * 31 + char.charCodeAt(0)) % 360;
    }
    return sum;
}