import styles from '../styles/app.module.css';

export function MediaSkeleton({ count = 8 }: { count?: number }) {
    return (
        <div className={styles.grid} role="status" aria-label="Загружаем данные">
            {Array.from({ length: count }, (_, i) => <div key={i} className={styles.skeletonCard} aria-hidden="true">
                <div className={styles.skeletonPoster} />
                <div className={styles.skeletonLine} />
                <div className={styles.skeletonLineShort} />
            </div>)}
        </div>
    );
}