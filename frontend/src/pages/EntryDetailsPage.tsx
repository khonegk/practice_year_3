import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteEntry, getEntry, getErrorMessage, getTitleDetails, updateEntry } from '../api';
import { ErrorMessage } from '../components/ErrorMessage';
import { Loader } from '../components/Loader';
import { Poster } from '../components/Poster';
import { RatingPicker } from '../components/RatingPicker';
import { TypeBadge } from '../components/TypeBadge';
import styles from '../styles/app.module.css';
import type { ActionState, Entry, RequestState, TitleDetails } from '../types';
import { formatDate } from '../utils';

export function EntryDetailsPage() {
    const { id } = useParams<{ id: string }>();
    const entryId = Number(id);
    const navigate = useNavigate();
    const isValidId = Number.isInteger(entryId) && entryId > 0;
    const [loaded, setLoaded] = useState<RequestState<Entry>>({ status: 'loading' });
    const [action, setAction] = useState<ActionState>({ status: 'idle' });
    const [reloadKey, setReloadKey] = useState(0);
    const [isConfirming, setIsConfirming] = useState(false);
    const [titleDetails, setTitleDetails] = useState<TitleDetails | null>(null);

    const state: RequestState<Entry> = isValidId
        ? loaded
        : { status: 'error', message: 'Некорректный номер записи в адресе' };
    useEffect(() => {
        if (!isValidId) {
            return;
        }
        let cancelled = false;
        getEntry(entryId)
            .then((data) => {
                if (!cancelled) setLoaded({ status: 'success', data });
                if (!cancelled && data.kinopoisk_id !== null) {
                    getTitleDetails(data.kinopoisk_id).then((details) => {
                        if (!cancelled) setTitleDetails(details);
                    }).catch(() => {});
                }
            })
            .catch((error: unknown) => {
                if (!cancelled) setLoaded({ status: 'error', message: getErrorMessage(error) });
            });
        return () => {
            cancelled = true;
        };
    }, [isValidId, entryId, reloadKey]);
    useEffect(() => setTitleDetails(null), [entryId]);
    const handleRetry = () => { // повторная загрузка после ошибки
        setLoaded({ status: 'loading' });
        setReloadKey((key) => key + 1);
    };
    const handleRate = async (entry: Entry, rating: number) => { // меняет оценку
        setAction({ status: 'loading' });
        try {
            const updated = await updateEntry(entry.id, { rating });
            setLoaded({ status: 'success', data: updated });
            setAction({ status: 'idle' });
        } catch (error) {
            setAction({ status: 'error', message: getErrorMessage(error) });
        }
    };
    const handleDelete = async (entry: Entry) => { // удаляет запись и возвращает к списку
        setAction({ status: 'loading' });
        try {
            await deleteEntry(entry.id);
            navigate('/entries');
        } catch (error) {
            setAction({ status: 'error', message: getErrorMessage(error) });
        }
    };
    const isBusy = action.status === 'loading';
    return (
        <>
            <Link to="/entries" className={styles.back}>
                ← К списку
            </Link>
            {state.status === 'loading' && <Loader text="Загружаем запись..." />}
            {state.status === 'error' && <ErrorMessage message={state.message} onRetry={handleRetry} />}
            {state.status === 'success' && (
                <article className={styles.detailsLayout}>
                    <div className={styles.detailsPoster}>
                        <Poster url={state.data.poster_url} title={state.data.title} />
                    </div>
                    <div className={styles.detailsInfo}>
                        <div className={styles.detailsTop}>
                            <div className={styles.detailsHeading}>
                                <h1 className={styles.detailsTitle}>{state.data.title}</h1>
                                {(titleDetails?.year || titleDetails?.slogan) && (
                                    <p className={styles.detailsSubhead}>
                                        {[titleDetails.year, titleDetails.slogan].filter(Boolean).join(' · ')}
                                    </p>
                                )}
                                <div className={styles.detailsMeta}>
                                    <TypeBadge mediaType={state.data.media_type} />
                                    <span>Просмотрено {formatDate(state.data.watched_at)}</span>
                                </div>
                                {(titleDetails?.duration || titleDetails?.seasons_count || state.data.duration || state.data.seasons_count) && (
                                    <span className={styles.detailsMeta}>
                                        {state.data.media_type === 'movie' && (titleDetails?.duration ?? state.data.duration)
                                            ? `${titleDetails?.duration ?? state.data.duration} мин`
                                            : (titleDetails?.seasons_count ?? state.data.seasons_count)
                                                ? `${titleDetails?.seasons_count ?? state.data.seasons_count} ${(titleDetails?.seasons_count ?? state.data.seasons_count) === 1 ? 'сезон' : (titleDetails?.seasons_count ?? state.data.seasons_count)! < 5 ? 'сезона' : 'сезонов'}`
                                                : null}
                                    </span>
                                )}
                                {(titleDetails?.genres.length || titleDetails?.countries.length) && (
                                    <p className={styles.detailsMeta}>
                                        {[titleDetails.genres.join(', '), titleDetails.countries.join(', ')].filter(Boolean).join(' · ')}
                                    </p>
                                )}
                            </div>
                            <div className={styles.scores}>
                                <div className={styles.scoreMine}>
                                    <span className={styles.scoreValue}>{state.data.rating}</span>
                                    <span className={styles.scoreLabel}>Моя оценка из 10</span>
                                </div>


                                {state.data.rating_kinopoisk !== null && (
                                    <div className={styles.score}>
                                        <span className={styles.scoreValue}>{state.data.rating_kinopoisk.toFixed(1)}</span>
                                        <span className={styles.scoreLabel}>
                                            <a
                                            className={styles.textLink}
                                            href={`https://www.kinopoisk.ru/film/${state.data.kinopoisk_id}/`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            >Кинопоиске
                                            </a>
                                        </span>
                                    </div>
                                )}
                                {state.data.rating_imdb !== null && (
                                    <div className={styles.score}>
                                        <span className={styles.scoreValue}>{state.data.rating_imdb.toFixed(1)}</span>
                                        <span className={styles.scoreLabel}>
                                            <a
                                                className={styles.textLink}
                                                href={`https://www.imdb.com/title/${state.data.imdb_id}/`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                >IMDb
                                            </a>
                                        </span>
                                    </div>
                                )}


                            </div>
                        </div>
                        {(titleDetails?.description || state.data.description) && (
                            <p className={styles.detailsDescription}>{titleDetails?.description || state.data.description}</p>
                        )}
                        <div className={styles.field}>
                            <span className={styles.fieldLabel}>Изменить оценку</span>
                            <RatingPicker
                                value={state.data.rating}
                                disabled={isBusy}
                                onChange={(rating) => handleRate(state.data, rating)}
                            />
                        </div>
                        {/*{(state.data.kinopoisk_id !== null || state.data.imdb_id) && (*/}
                        {/*    <div className={styles.linkRow}>*/}
                        {/*        {state.data.kinopoisk_id !== null && (*/}
                        {/*            <a*/}
                        {/*                className={styles.textLink}*/}
                        {/*                href={`https://www.kinopoisk.ru/film/${state.data.kinopoisk_id}/`}*/}
                        {/*                target="_blank"*/}
                        {/*                rel="noopener noreferrer"*/}
                        {/*            >Кинопоиске*/}
                        {/*            </a>*/}
                        {/*        )}*/}
                        {/*        {state.data.imdb_id && (*/}
                        {/*            <a*/}
                        {/*                className={styles.textLink}*/}
                        {/*                href={`https://www.imdb.com/title/${state.data.imdb_id}/`}*/}
                        {/*                target="_blank"*/}
                        {/*                rel="noopener noreferrer"*/}
                        {/*            >IMDb*/}
                        {/*            </a>*/}
                        {/*        )}*/}
                        {/*    </div>*/}
                        {/*)}*/}
                        {action.status === 'error' && <ErrorMessage message={action.message} />}
                        <div className={styles.dangerZone}>
                            {isConfirming ? (
                                <>
                                    <span>Удалить эту запись?</span>
                                    <button
                                        type="button"
                                        className={styles.buttonDanger}
                                        disabled={isBusy}
                                        onClick={() => handleDelete(state.data)}
                                    >Да, удалить
                                    </button>
                                    <button type="button" className={styles.buttonQuiet} onClick={() => setIsConfirming(false)}>
                                        Отмена
                                    </button>
                                </>
                            ):(
                                <button type="button" className={styles.buttonQuiet} onClick={() => setIsConfirming(true)}>
                                    Удалить запись
                                </button>
                            )}
                        </div>
                    </div>
                </article>
            )}
        </>
    );
}