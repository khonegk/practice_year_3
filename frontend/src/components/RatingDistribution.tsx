import styles from '../styles/app.module.css';
import type { Entry } from '../types';

export function RatingDistribution({ entries }: { entries: Entry[] }) {
    const counts = Array.from({ length: 10 }, (_, index) =>
        entries.filter((entry) => entry.rating === index + 1).length);
    const max = Math.max(1, ...counts);
    return <div className={styles.distribution}>
        <div className={styles.distributionHeader}>
            <span>Мои оценки</span><span>{entries.length}</span>
        </div>
        <div className={styles.distributionBars} role="img"
            aria-label={counts.map((count, index) => `Оценка ${index + 1} — ${count}`).join(', ')}>
            {counts.map((count, index) => <div key={index} className={styles.distributionColumn}
                title={`Оценка ${index + 1} · ${count}`} aria-hidden="true">
                <span className={styles.distributionBar} style={{ height: `${count / max * 100}%` }} />
            </div>)}
        </div>
        <div className={styles.distributionAxis} aria-hidden="true"><span>1</span><span>10</span></div>
    </div>;
}