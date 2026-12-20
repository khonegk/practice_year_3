import styles from '../styles/app.module.css';

interface LoaderProps {
    text?: string;
}
export function Loader({ text = 'Загрузка...' }: LoaderProps) {
    return (
        <div className={styles.loader} role="status">
            <span className={styles.spinner} aria-hidden="true" />
            <span>{text}</span>
        </div>
    );
}