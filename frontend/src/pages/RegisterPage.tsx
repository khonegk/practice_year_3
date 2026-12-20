import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { getErrorMessage } from '../api';
import { ErrorMessage } from '../components/ErrorMessage';
import { useAuthStore } from '../stores/useAuthStore';
import styles from '../styles/app.module.css';
import type { ActionState } from '../types';

export function RegisterPage() {
    const token = useAuthStore((state) => state.token);
    const register = useAuthStore((state) => state.register);
    const [fullName, setFullName] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [state, setState] = useState<ActionState>({ status: 'idle' });

    if (token) return <Navigate to="/entries" replace />;
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setState({ status: 'loading' });
        try {
            await register({ full_name: fullName.trim(), username: username.trim(), password });
        } catch (error) {
            setState({ status: 'error', message: getErrorMessage(error) });
        }
    };
    return (
        <section className={styles.authCard}>
            <h1>Создать аккаунт</h1>
            <p className={styles.lead}>Ваши просмотры и список фильмов будут сохранены в аккаунте</p>
            <form className={styles.form} onSubmit={submit}>
                <div className={styles.field}>
                    <label htmlFor="full_name">Имя</label>
                    <input id="full_name" className={styles.input} value={fullName} onChange={(event) => setFullName(event.target.value)} minLength={2} maxLength={60} required autoComplete="name" />
                </div>
                <div className={styles.field}>
                    <label htmlFor="register_username">Логин</label>
                    <input id="register_username" className={styles.input} value={username} onChange={(event) => setUsername(event.target.value)} minLength={3} maxLength={32} pattern="[A-Za-z0-9_]+" required autoComplete="username" />
                    <span className={styles.hintLine}>Латинские буквы, цифры и знак _</span>
                </div>
                <div className={styles.field}>
                    <label htmlFor="register_password">Пароль</label>
                    <input id="register_password" type="password" className={styles.input} value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} maxLength={128} required autoComplete="new-password" />
                </div>
                {state.status === 'error' && <ErrorMessage message={state.message} />}
                <button className={styles.buttonPrimary} type="submit" disabled={state.status === 'loading'}>
                    {state.status === 'loading' ? 'Создаём аккаунт…' : 'Зарегистрироваться'}
                </button>
            </form>
            <p className={styles.hintLine}>Уже есть аккаунт? <Link to="/login">Войти</Link></p>
        </section>
    );
}