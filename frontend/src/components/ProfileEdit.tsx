import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';
import { apiClient, getErrorMessage, profileCoverUrl, updateProfile } from '../api';
import type { Profile } from '../types/profile';
import styles from '../styles/app.module.css';
import { ErrorMessage } from './ErrorMessage';
import { Modal } from './Modal';
import { ProfileCoverEditor } from './ProfileCoverEditor';
import type { CoverEditValue } from './ProfileCoverEditor';
import { ProfileAvatarEditor } from './ProfileAvatarEditor';
import type { AvatarEdit } from './ProfileAvatarEditor';
import { ProfileAvatar } from './ProfilePersonRow';
import { readImageFile } from './imageEditorUtils';
import profileStyles from '../styles/profile.module.css';

export function ProfileEdit({ profile, onClose, onSaved }: {
    profile: Profile; onClose: () => void; onSaved: () => Promise<void>;
}) {
    const logout = useAuthStore((state) => state.logout);
    const navigate = useNavigate();
    const [name, setName] = useState(profile.full_name);
    const [bio, setBio] = useState(profile.bio);
    const [avatar, setAvatar] = useState<AvatarEdit>({
        x: profile.avatar_crop_x, y: profile.avatar_crop_y, zoom: profile.avatar_zoom,
        rotation: profile.avatar_rotation, removed: false,
    });
    const [avatarEditor, setAvatarEditor] = useState<AvatarEdit | null>(null);
    const [openingAvatar, setOpeningAvatar] = useState(false);
    const [cover, setCover] = useState<CoverEditValue>({
        preview: profileCoverUrl(profile.cover_url), removed: false,
        x: profile.cover_position_x, y: profile.cover_position_y, zoom: profile.cover_zoom,
    });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const openAvatar = async () => {
        setOpeningAvatar(true);
        setError('');
        try {
            let source = avatar.source;
            if (!source && !avatar.removed && profile.avatar_url?.startsWith('/profiles/')) {
                const response = await apiClient.get<Blob>('/profiles/me/avatar-source', { responseType: 'blob' });
                source = await readImageFile(new File([response.data], 'avatar', { type: response.data.type }));
            }
            setAvatarEditor({ ...avatar, source });
        } catch (cause) { setError(getErrorMessage(cause)); }
        finally { setOpeningAvatar(false); }
    };
    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
            await updateProfile({
                full_name: name.trim(), bio: bio.trim(),
                avatar_url: !avatar.removed && profile.avatar_url?.startsWith('http') ? profile.avatar_url : null,
                avatar_data: avatar.data, avatar_source: avatar.data ? avatar.source : undefined,
                remove_avatar: avatar.removed, avatar_crop_x: avatar.x, avatar_crop_y: avatar.y,
                avatar_zoom: avatar.zoom, avatar_rotation: avatar.rotation,
                cover_url: !cover.removed && !cover.data && profile.cover_url?.startsWith('http') ? profile.cover_url : null,
                cover_data: cover.data, remove_cover: cover.removed,
                cover_position_x: cover.x, cover_position_y: cover.y, cover_zoom: cover.zoom,
            });
            await onSaved();
            onClose();
        } catch (cause) { setError(getErrorMessage(cause)); }
        finally { setBusy(false); }
    };
    if (avatarEditor) return <ProfileAvatarEditor value={avatarEditor} onClose={() => setAvatarEditor(null)}
        onApply={(next) => { setAvatar(next); setAvatarEditor(null); }} />;
    return <Modal title="Настройки профиля" onClose={() => { if (!busy) onClose(); }}>
        <form className={styles.form} onSubmit={submit}>
            <label className={styles.field}>Имя
                <input className={styles.input} required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className={styles.field}>О себе
                <textarea className={styles.input} maxLength={240} rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
            </label>
            <div className={profileStyles.avatarEditRow}>
                <ProfileAvatar person={{ ...profile, avatar_url: avatar.removed ? null : avatar.data ?? profile.avatar_url }} />
                <button type="button" className={styles.buttonQuiet} disabled={openingAvatar}
                    onClick={() => void openAvatar()}>{openingAvatar ? 'Открываем...' : 'Изменить аватар'}</button>
                {!avatar.removed && (avatar.data || profile.avatar_url) && <button type="button" className={profileStyles.textButton}
                    onClick={() => setAvatar({ x: 0, y: 0, zoom: 1, rotation: 0, removed: true })}>Удалить</button>}
            </div>
            <ProfileCoverEditor value={cover} onChange={setCover} onError={setError} />
            {error && <ErrorMessage message={error} />}
            <div className={styles.formActions}>
                <button type="button" className={styles.buttonQuiet} disabled={busy} onClick={onClose}>Отмена</button>
                <button type="submit" className={styles.buttonPrimary} disabled={busy}>{busy ? 'Сохраняем...' : 'Сохранить'}</button>
            </div>
        </form>
        <div className={profileStyles.accountActions}>
            <button type="button" className={profileStyles.logoutButton} disabled={busy}
                onClick={() => { logout(); navigate('/login'); }}>Выйти из аккаунта</button>
        </div>
    </Modal>;
}
