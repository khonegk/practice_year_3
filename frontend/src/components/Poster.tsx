import { useState } from 'react';
import type { CSSProperties } from 'react';
import styles from '../styles/app.module.css';
import { hueFromTitle } from '../utils';

interface PosterProps {
    url: string | null;
    title: string;
}

export function Poster({ url, title }: PosterProps) {
    const [failed, setFailed] = useState(false);
    const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

    if (!url || failed) {
        const style = { '--hue': hueFromTitle(title) } as CSSProperties;
        return (
            <div className={styles.posterBox} role="img" aria-label={`Постер: ${title}`}>
                <div className={styles.posterFallback} style={style}>
                    <span>{title}</span>
                </div>
            </div>
        );
    }
    return (
        <div className={styles.posterBox}>
            {loadedUrl !== url && <span className={styles.posterSkeleton} aria-hidden="true" />}
            <img
                className={styles.posterImg}
                src={url}
                alt={`Постер: ${title}`}
                loading="lazy"
                onLoad={() => setLoadedUrl(url)}
                onError={() => setFailed(true)}
            />
        </div>
    );
}