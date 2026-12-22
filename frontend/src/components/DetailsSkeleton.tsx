import styles from '../styles/app.module.css';

export function DetailsSkeleton() {
    return <div className={styles.detailsLayout} role="status" aria-label="Загружаем карточку">
        <div className={styles.skeletonPoster} aria-hidden="true" />
        <div className={styles.skeletonDetails} aria-hidden="true">
            <div className={styles.skeletonLine} /><div className={styles.skeletonLineShort} />
            <div className={styles.skeletonLine} /><div className={styles.skeletonLine} />
            <div className={styles.skeletonLineShort} />
        </div>
    </div>;
}