import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, useDragControls, type PanInfo } from "motion/react";
import { useMediaQuery } from "../hooks/useMediaQuery";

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
 * On phones it opens as a sheet from the bottom that can be dragged down to close
 * (the drawer pattern from https://21st.dev/@wensity/components/drawer).
 */
export default function Modal({ onClose, backdropClassName, className, labelledBy, children }: Props) {
    const dialogRef = useRef<HTMLDivElement>(null);
    const sheet = useMediaQuery("(max-width: 640px)");
    const drag = useDragControls();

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

    function onDragEnd(_: unknown, info: PanInfo) {
        if (info.offset.y > 120 || info.velocity.y > 600) onClose();
    }

    return createPortal(
        <div className={`${backdropClassName} ${sheet ? "is-sheet" : ""}`} onClick={onClose}>
            {sheet ? (
                <motion.div
                    ref={dialogRef}
                    className={`${className} modal-sheet`}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby={labelledBy}
                    tabIndex={-1}
                    onClick={(e) => e.stopPropagation()}
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    transition={{ type: "spring", stiffness: 380, damping: 38 }}
                    drag="y"
                    dragControls={drag}
                    dragListener={false}
                    dragConstraints={{ top: 0, bottom: 0 }}
                    dragElastic={{ top: 0, bottom: 0.7 }}
                    onDragEnd={onDragEnd}
                >
                    <div
                        className="modal-sheet-handle"
                        onPointerDown={(e) => {
                            e.preventDefault();
                            drag.start(e);
                        }}
                        aria-hidden="true"
                    >
                        <span />
                    </div>
                    {children}
                </motion.div>
            ) : (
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
            )}
        </div>,
        document.body,
    );
}
