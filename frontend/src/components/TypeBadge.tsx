import styles from '../styles/app.module.css';
import type { MediaType } from '../types';
import { MEDIA_LABELS } from '../utils';

interface TypeBadgeProps {
    mediaType: MediaType;
}
export function TypeBadge({ mediaType }: TypeBadgeProps) {
    return <span className={styles.typeBadge}>{MEDIA_LABELS[mediaType]}</span>;
}