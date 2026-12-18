import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Props = {
    onClose: () => void;
    /** class of the dimmed backdrop */
    backdropClassName: string;
    /** class of the dialog box itself */
    className: string;
    /** id of the heading that names the dialog */
    labelledBy?: string;
    children: ReactNode;
};

/**
 * Shared dialog: renders into <body>, closes on Escape or a click on the
 * backdrop, locks page scroll and returns focus to where it came from.
 */
export default function Modal({ onClose, backdropClassName, className, labelledBy, children }: Props) {
    const dialogRef = useRef<HTMLDivElement>(null);

    // Keep the latest onClose without re-running the effect on every render.
    const onCloseRef = useRef(onClose);
    useEffect(() => {
        onCloseRef.current = onClose;
    });

    useEffect(() => {
        const previouslyFocused = document.activeElement as HTMLElement | null;
        document.body.style.overflow = "hidden";
        dialogRef.current?.focus({ preventScroll: true });

        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onCloseRef.current();
        };
        document.addEventListener("keydown", handleKey);

        return () => {
            document.body.style.overflow = "";
            document.removeEventListener("keydown", handleKey);
            previouslyFocused?.focus();
        };
    }, []);

    return createPortal(
        <div className={backdropClassName} onClick={onClose}>
            <div
                ref={dialogRef}
                className={className}
                role="dialog"
                aria-modal="true"
                aria-labelledby={labelledBy}
                tabIndex={-1}
                onClick={(e) => e.stopPropagation()}
            >
                {children}
            </div>
        </div>,
        document.body,
    );
}
