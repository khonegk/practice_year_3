import styles from '../styles/app.module.css';

interface ErrorMessageProps {
    message: string;
    onRetry?: () => void;
}

export function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
    return (
        <div className={styles.errorBox} role="alert">
            <p>{message}</p>
            {onRetry && (
                <button type="button" className={styles.buttonQuiet} onClick={onRetry}>
                    Повторить
                </button>
            )}
        </div>
    );
}