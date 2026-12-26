import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, PointerEvent } from 'react';
import styles from '../styles/profile.module.css';
import appStyles from '../styles/app.module.css';
import { ErrorMessage } from './ErrorMessage';
import { Modal } from './Modal';
import { limit, readImageFile, useImageWheel } from './imageEditorUtils';

export interface AvatarCrop {
    x: number;
    y: number;
    zoom: number;
    rotation: number;
}

export interface AvatarEdit extends AvatarCrop {
    source?: string;
    data?: string;
    removed: boolean;
}

const initialCrop: AvatarCrop = { x: 0, y: 0, zoom: 1, rotation: 0 };

function geometry(image: HTMLImageElement, crop: AvatarCrop) {
    const angle = crop.rotation * Math.PI / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const extent = Math.abs(cos) + Math.abs(sin);
    const scale = Math.max(1 / image.naturalWidth, 1 / image.naturalHeight) * extent * crop.zoom;
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    return { cos, sin, width, height, maxX: (width - extent) / 2, maxY: (height - extent) / 2 };
}

function constrain(image: HTMLImageElement, crop: AvatarCrop): AvatarCrop {
    const { cos, sin, maxX, maxY } = geometry(image, crop);
    const localX = limit(crop.x * cos + crop.y * sin, -maxX, maxX);
    const localY = limit(-crop.x * sin + crop.y * cos, -maxY, maxY);
    return { ...crop, x: limit(localX * cos - localY * sin, -100, 100),
        y: limit(localX * sin + localY * cos, -100, 100) };
}

function draw(canvas: HTMLCanvasElement, image: HTMLImageElement, crop: AvatarCrop) {
    const context = canvas.getContext('2d');
    if (!context) return;
    const size = canvas.width;
    const { width, height } = geometry(image, crop);
    context.clearRect(0, 0, size, size);
    context.save();
    context.translate(size * (0.5 + crop.x), size * (0.5 + crop.y));
    context.rotate(crop.rotation * Math.PI / 180);
    context.drawImage(image, -width * size / 2, -height * size / 2, width * size, height * size);
    context.restore();
}

export function ProfileAvatarEditor({ value, onClose, onApply }: {
    value: AvatarEdit; onClose: () => void; onApply: (value: AvatarEdit) => void;
}) {
    const [source, setSource] = useState(value.source);
    const [crop, setCrop] = useState<AvatarCrop>({ x: value.x, y: value.y, zoom: value.zoom, rotation: value.rotation });
    const [image, setImage] = useState<HTMLImageElement | null>(null);
    const [error, setError] = useState('');
    const drag = useRef<{ x: number; y: number; crop: AvatarCrop } | null>(null);
    const canvas = useImageWheel<HTMLCanvasElement>((delta) => {
        if (image) setCrop((current) => constrain(image, { ...current, zoom: limit(current.zoom * Math.exp(-delta * 0.0015), 1, 4) }));
    });
    useEffect(() => {
        if (!source) return;
        const next = new Image();
        let cancelled = false;
        next.onload = () => { if (!cancelled) { setImage(next); setCrop((current) => constrain(next, current)); } };
        next.onerror = () => { if (!cancelled) setError('Не удалось открыть изображение'); };
        next.src = source;
        return () => { cancelled = true; };
    }, [source]);
    useEffect(() => {
        if (image && canvas.current) draw(canvas.current, image, crop);
    }, [image, crop, canvas]);
    const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try {
            const data = await readImageFile(file);
            if (data !== source) setImage(null);
            setCrop(initialCrop); setSource(data); setError('');
        } catch (cause) { setError(cause instanceof Error ? cause.message : 'Не удалось прочитать изображение'); }
    };
    const changeCrop = (next: AvatarCrop) => setCrop(image ? constrain(image, next) : next);
    const startDrag = (event: PointerEvent<HTMLCanvasElement>) => {
        if (!image) return;
        drag.current = { x: event.clientX, y: event.clientY, crop };
        event.currentTarget.setPointerCapture(event.pointerId);
    };
    const moveDrag = (event: PointerEvent<HTMLCanvasElement>) => {
        if (!drag.current || !image) return;
        const box = event.currentTarget.getBoundingClientRect();
        changeCrop({ ...drag.current.crop,
            x: drag.current.crop.x + (event.clientX - drag.current.x) / box.width,
            y: drag.current.crop.y + (event.clientY - drag.current.y) / box.height });
    };
    const stopDrag = () => { drag.current = null; };
    const apply = () => {
        if (!image || !source) return;
        const output = document.createElement('canvas');
        output.width = 512; output.height = 512;
        draw(output, image, crop);
        onApply({ ...crop, source, data: output.toDataURL('image/png'), removed: false });
    };
    return <Modal title="Изображение профиля" onClose={onClose}>
        <div className={styles.avatarEditor}>
            <label className={styles.fileLabel}>Выбрать изображение
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => void chooseFile(event)} />
            </label>
            <div className={styles.avatarCropFrame}>
                <canvas ref={canvas} width={400} height={400} className={styles.avatarCanvas}
                    aria-label="Предпросмотр аватара" onPointerDown={startDrag} onPointerMove={moveDrag}
                    onPointerUp={stopDrag} onPointerCancel={stopDrag} onLostPointerCapture={stopDrag} />
                {image && <div className={styles.cropCircle} />}
            </div>
            {image && <>
                <p className={styles.muted}>Перетащите изображение мышью. Колесо меняет масштаб.</p>
                <div className={styles.coverControls}>
                    <label>Масштаб {Math.round(crop.zoom * 100)}%
                        <input type="range" min="1" max="4" step="0.05" value={crop.zoom}
                            onChange={(e) => changeCrop({ ...crop, zoom: Number(e.target.value) })} />
                    </label>
                    <label>Поворот {Math.round(crop.rotation)}°
                        <input type="range" min="-180" max="180" step="1" value={crop.rotation}
                            onChange={(e) => changeCrop({ ...crop, rotation: Number(e.target.value) })} />
                    </label>
                    <button type="button" className={styles.textButton} onClick={() => changeCrop(initialCrop)}>Сбросить</button>
                </div>
            </>}
            {error && <ErrorMessage message={error} />}
            <div className={appStyles.formActions}>
                <button type="button" className={appStyles.buttonQuiet} onClick={onClose}>Отмена</button>
                <button type="button" className={appStyles.buttonPrimary} disabled={!image || !source} onClick={apply}>Готово</button>
            </div>
        </div>
    </Modal>;
}
