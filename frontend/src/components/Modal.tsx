import { useEffect, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';
import styles from '../styles/app.module.css';

interface ModalProps {
    title: string;
    onClose: () => void;
    children: ReactNode;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

export function Modal({ title, onClose, children }: ModalProps) {
    const dialogRef = useRef<HTMLDivElement>(null);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    });
    useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onCloseRef.current();
            }
        };
        document.addEventListener('keydown', handleKey);
        document.body.style.overflow = 'hidden';
        dialogRef.current?.focus();
        return () => {
            document.removeEventListener('keydown', handleKey);
            document.body.style.overflow = '';
            previous?.focus();
        };
    }, []);

    const keepFocusInside = (event: ReactKeyboardEvent) => {
        if (event.key !== 'Tab' || !dialogRef.current) {
            return;
        }
        const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (items.length === 0) {
            return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    };
    return (
        <div className={styles.overlay} onMouseDown={(event) => {if (event.target === event.currentTarget) onClose();}}>
            <div ref={dialogRef} className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="modal-title" tabIndex={-1} onKeyDown={keepFocusInside}>
                <div className={styles.dialogHeader}>
                    <h2 id="modal-title">{title}</h2>
                    <button type="button" className={styles.iconButton} aria-label="Закрыть" onClick={onClose}>
                        ×
                    </button>
                </div>
                <div className={styles.dialogBody}>{children}</div>
            </div>
        </div>
    );
}