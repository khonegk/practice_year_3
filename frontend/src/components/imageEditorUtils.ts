import { useEffect, useRef } from 'react';

export function readImageFile(file: File): Promise<string> {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
        return Promise.reject(new Error('Выберите PNG, JPEG или WebP размером до 8 МБ'));
    }
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Не удалось прочитать изображение'));
        reader.readAsDataURL(file);
    });
}

export function useImageWheel<T extends HTMLElement>(onWheel: (delta: number) => void, enabled = true) {
    const ref = useRef<T>(null);
    const callback = useRef(onWheel);
    callback.current = onWheel;
    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        const handle = (event: WheelEvent) => {
            event.preventDefault();
            callback.current(event.deltaY);
        };
        element.addEventListener('wheel', handle, { passive: false });
        return () => element.removeEventListener('wheel', handle);
    }, [enabled]);
    return ref;
}

export const limit = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));