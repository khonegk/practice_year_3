import { useRef } from 'react';
import type { ChangeEvent, CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import styles from '../styles/profile.module.css';
import { limit, readImageFile, useImageWheel } from './imageEditorUtils';

export interface CoverEditValue {
    preview?: string;
    data?: string;
    removed: boolean;
    x: number;
    y: number;
    zoom: number;
}

export function coverImageStyle(x: number, y: number, zoom: number): CSSProperties {
    const position = `${x}% ${y}%`;
    return { objectPosition: position, transformOrigin: position, transform: `scale(${zoom})` };
}

export function ProfileCoverEditor({ value, onChange, onError }: {
    value: CoverEditValue; onChange: (value: CoverEditValue) => void; onError: (message: string) => void;
}) {
    const drag = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
    const image = useRef<HTMLImageElement>(null);
    const preview = useImageWheel<HTMLDivElement>((delta) => {
        onChange({ ...value, zoom: limit(value.zoom * Math.exp(-delta * 0.0015), 1, 3) });
    }, !!value.preview);
    const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try {
            const data = await readImageFile(file);
            onError('');
            onChange({ preview: data, data, removed: false, x: 50, y: 50, zoom: 1 });
        } catch (error) { onError(error instanceof Error ? error.message : 'Не удалось прочитать изображение'); }
    };
    const startDrag = (event: PointerEvent<HTMLDivElement>) => {
        drag.current = { x: event.clientX, y: event.clientY, startX: value.x, startY: value.y };
        event.currentTarget.setPointerCapture(event.pointerId);
    };
    const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
        const current = drag.current;
        const img = image.current;
        if (!current || !img?.naturalWidth) return;
        const box = event.currentTarget.getBoundingClientRect();
        const scale = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight) * value.zoom;
        const extraX = img.naturalWidth * scale - box.width;
        const extraY = img.naturalHeight * scale - box.height;
        onChange({ ...value,
            x: extraX > 1 ? limit(current.startX - (event.clientX - current.x) / extraX * 100, 0, 100) : value.x,
            y: extraY > 1 ? limit(current.startY - (event.clientY - current.y) / extraY * 100, 0, 100) : value.y });
    };
    const keyControl = (event: KeyboardEvent<HTMLDivElement>) => {
        const directions: Record<string, [number, number]> = {
            ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2],
        };
        const direction = directions[event.key];
        if (direction) {
            event.preventDefault();
            onChange({ ...value, x: limit(value.x + direction[0], 0, 100), y: limit(value.y + direction[1], 0, 100) });
        } else if (event.key === '+' || event.key === '-') {
            event.preventDefault();
            onChange({ ...value, zoom: limit(value.zoom + (event.key === '+' ? 0.1 : -0.1), 1, 3) });
        }
    };
    const stopDrag = () => { drag.current = null; };
    return <fieldset className={styles.coverEditor}>
        <legend>Обложка профиля</legend>
        <label className={styles.fileLabel}>Выбрать изображение
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => void chooseFile(event)} />
        </label>
        {value.preview && <>
            <div ref={preview} className={styles.coverPreview} tabIndex={0} aria-label="Положение обложки"
                onKeyDown={keyControl} onPointerDown={startDrag} onPointerMove={moveDrag}
                onPointerUp={stopDrag} onPointerCancel={stopDrag} onLostPointerCapture={stopDrag}>
                <img ref={image} src={value.preview} alt="Предпросмотр обложки" draggable={false}
                    style={coverImageStyle(value.x, value.y, value.zoom)} />
            </div>
            <p className={styles.muted}>Перетащите обложку мышью. Колесо меняет масштаб.</p>
            <button type="button" className={styles.textButton}
                onClick={() => onChange({ removed: true, x: 50, y: 50, zoom: 1 })}>Удалить обложку</button>
        </>}
    </fieldset>;
}
