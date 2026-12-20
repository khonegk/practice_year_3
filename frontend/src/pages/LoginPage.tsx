import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { getErrorMessage } from '../api';
import { ErrorMessage } from '../components/ErrorMessage';
import { useAuthStore } from '../stores/useAuthStore';
import styles from '../styles/app.module.css';
import type { ActionState } from '../types';

interface FieldErrors {
    username?: string;
    password?: string;
}
function validate(username: string, password: string): FieldErrors {
    const errors: FieldErrors = {};
    if (username.trim().length < 3) {
        errors.username = 'Логин: минимум 3 символа';
    }
    if (password.length < 6) {
        errors.password = 'Пароль: минимум 6 символов';
    }
    return errors;
}

export function LoginPage() {
    const token = useAuthStore((s) => s.token);
    const login = useAuthStore((s) => s.login);
    const location = useLocation();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [state, setState] = useState<ActionState>({ status: 'idle' });
    const from = (location.state as { from?: string } | null)?.from ?? '/entries';
    if (token) {
        return <Navigate to={from} replace />;
    }
    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        const errors = validate(username, password);
        setFieldErrors(errors);
        if (errors.username || errors.password) {
            return;
        }
        setState({ status: 'loading' });
        try {
            await login({ username: username.trim(), password });
        } catch (error) {
            setState({ status: 'error', message: getErrorMessage(error) });
        }
    };
    return (
        <section className={styles.authCard}>
            <h1>Вход</h1>
            <p className={styles.lead}>Войдите, чтобы открыть свой список просмотров.</p>
            <form className={styles.form} onSubmit={handleSubmit} noValidate>
                <div className={styles.field}>
                    <label htmlFor="username">Логин</label>
                    <input
                        id="username"
                        className={styles.input}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        autoComplete="username"
                    />
                    {fieldErrors.username && <span className={styles.fieldError}>{fieldErrors.username}</span>}
                </div>
                <div className={styles.field}>
                    <label htmlFor="password">Пароль</label>
                    <input
                        id="password"
                        type="password"
                        className={styles.input}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                    />
                    {fieldErrors.password && <span className={styles.fieldError}>{fieldErrors.password}</span>}
                </div>
                {state.status === 'error' && <ErrorMessage message={state.message} />}
                <button type="submit" className={styles.buttonPrimary} disabled={state.status === 'loading'}>
                    {state.status === 'loading' ? 'Входим...' : 'Войти'}
                </button>
            </form>
            <p className={styles.hintLine}>Тестовый вход: khabib / 123456</p>
            <p className={styles.hintLine}>Нет аккаунта? <Link to="/register">Зарегистрироваться</Link></p>
        </section>
    );
}