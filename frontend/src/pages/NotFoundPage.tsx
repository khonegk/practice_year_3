import { Link } from 'react-router-dom';
import styles from '../styles/app.module.css';

export function NotFoundPage() {
    return (
        <section className={styles.emptyState}>
            <h1>404</h1>
            <p>Такой страницы нет.</p>
            <Link to="/" className={styles.buttonPrimary}>
                На главную
            </Link>
        </section>
    );
}