import type { Entry } from '../types';
import styles from '../styles/profile.module.css';

export function ProfileRatingChart({ entries }: { entries: Entry[] }) {
    if (!entries.length) return <p className={styles.muted}>Оценок пока нет</p>;
    const counts = Array.from({ length: 10 }, (_, i) => entries.filter((entry) => entry.rating === i + 1).length);
    const max = Math.max(1, ...counts);
    return <div className={styles.chart}>
        <div className={styles.chartBars} role="img"
            aria-label={counts.map((count, i) => `Оценка ${i + 1}: ${count}`).join(', ')}>
            {counts.map((count, i) => <div key={i} className={styles.chartColumn} title={`Оценка ${i + 1}: ${count}`} aria-hidden="true">
                <span style={{ height: `${count / max * 100}%` }} />
            </div>)}
        </div>
        <div className={styles.chartAxis} aria-hidden="true"><span>1</span><span>10</span></div>
    </div>;
}
