import { libraryStatus, useLibraryStore } from '../stores/useLibraryStore';
import type { MediaItem } from '../types';
import styles from '../styles/app.module.css';

export function MediaStatusActions({ item }: { item: MediaItem }) {
    const entries = useLibraryStore((s) => s.entries);
    const wanted = useLibraryStore((s) => s.wanted);
    const ready = useLibraryStore((s) => s.ready);
    const busy = useLibraryStore((s) => s.busy);
    const watch = useLibraryStore((s) => s.watch);
    const want = useLibraryStore((s) => s.want);
    const { entry, watch: planned } = libraryStatus(item, entries, wanted);
    return <div className={styles.detailActions} role="group" aria-label="Списки">
        <button type="button" className={entry ? styles.statusButtonActive : styles.statusButton}
            aria-pressed={!!entry} title={entry ? 'Убрать из просмотренных' : 'Добавить в просмотренные'}
            disabled={!ready || busy} onClick={() => watch(item)}>Просмотрено</button>
        <button type="button" className={planned && !entry ? styles.statusButtonActive : styles.statusButton}
            aria-pressed={!!planned && !entry} title={planned && !entry ? 'Убрать из списка' : 'Добавить в список «Хочу посмотреть»'}
            disabled={!ready || busy} onClick={() => void want(item)}>Хочу посмотреть</button>
    </div>;
}