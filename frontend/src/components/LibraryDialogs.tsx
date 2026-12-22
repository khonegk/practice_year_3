import { useLocation, useNavigate } from 'react-router-dom';
import { useLibraryStore } from '../stores/useLibraryStore';
import styles from '../styles/app.module.css';
import { EntryForm } from './EntryForm';
import { ErrorMessage } from './ErrorMessage';
import { Modal } from './Modal';

export function LibraryDialogs() {
    const { dialog, busy, error, ready, close, save, confirm, dismissError, load } = useLibraryStore();
    const location = useLocation();
    const navigate = useNavigate();
    const back = (fallback: string) => navigate((location.state as { from?: string } | null)?.from ?? fallback);
    const handleConfirm = async () => {
        const current = dialog;
        if (!await confirm() || !current || current.kind === 'watched') return;
        if ((current.kind === 'move' || current.kind === 'removeWatched') && location.pathname === `/entries/${current.id}`) back('/entries');
        if (current.kind === 'remove' && current.id < 0 && location.pathname === `/titles/${current.id}`) back('/watchlist');
    };
    return <>
        {!dialog && error && <div className={styles.libraryNotice}>
            <ErrorMessage message={error} />
            <button type="button" className={styles.buttonQuiet} onClick={() => ready ? dismissError() : void load()}>
                {ready ? 'Закрыть' : 'Повторить'}
            </button>
        </div>}
        {dialog?.kind === 'watched' && <Modal title="Новый просмотр" onClose={close}>
            <EntryForm key={dialog.item.watchlist_id ?? dialog.item.kinopoisk_id ?? dialog.item.title}
                initialItem={dialog.item} isBusy={busy} errorMessage={error} onSubmit={async (data) => {
                    const saved = await save(data);
                    if (saved && /^\/titles\/-\d+$/.test(location.pathname)) back('/entries');
                    return saved;
                }} onCancel={close} />
        </Modal>}
        {dialog && dialog.kind !== 'watched' && <Modal
            title={dialog.kind === 'move' ? 'Перенести в «Хочу посмотреть»?' : dialog.kind === 'removeWatched' ? 'Убрать из просмотренных?' : 'Убрать из списка?'} onClose={close}>
            <p>{dialog.kind === 'move'
                ? `«${dialog.title}» будет удалён из просмотренных. Дата и личная оценка будут удалены.`
                : dialog.kind === 'removeWatched'
                    ? `«${dialog.title}» будет удалён из просмотренных вместе с датой и личной оценкой.`
                    : `«${dialog.title}» будет убран из списка «Хочу посмотреть».`}</p>
            {error && <ErrorMessage message={error} />}
            <div className={styles.formActions}>
                <button type="button" className={styles.buttonQuiet} disabled={busy} onClick={close}>Отмена</button>
                <button type="button" className={styles.buttonPrimary} disabled={busy} onClick={() => void handleConfirm()}>
                    {busy ? 'Сохраняем...' : dialog.kind === 'move' ? 'Перенести' : 'Убрать'}
                </button>
            </div>
        </Modal>}
    </>;
}