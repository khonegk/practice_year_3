import { useState } from 'react';
import { Link } from 'react-router-dom';
import { profileCoverUrl } from '../api';
import type { ProfilePerson } from '../types/profile';
import styles from '../styles/profile.module.css';

export function ProfileAvatar({ person, large = false }: { person: ProfilePerson; large?: boolean }) {
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    return <span className={large ? styles.avatarLarge : styles.avatar} aria-hidden="true">
        {person.avatar_url && failedUrl !== person.avatar_url
            ? <img src={profileCoverUrl(person.avatar_url)} alt="" onError={() => setFailedUrl(person.avatar_url)} />
            : person.full_name.charAt(0).toUpperCase()}
    </span>;
}

export function ProfilePersonRow({ person }: { person: ProfilePerson }) {
    return <Link className={styles.personRow} to={`/profile/${encodeURIComponent(person.username)}`}>
        <ProfileAvatar person={person} />
        <span><strong>{person.full_name}</strong><small>@{person.username}</small></span>
    </Link>;
}
