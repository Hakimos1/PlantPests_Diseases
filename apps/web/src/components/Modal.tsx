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
 * Wrap it in <AnimatePresence> so it can animate out when it closes.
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
        <motion.div
            className={`${backdropClassName} ${sheet ? "is-sheet" : ""}`}
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
        >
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
                    exit={{ y: "100%" }}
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
                <motion.div
                    ref={dialogRef}
                    className={className}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby={labelledBy}
                    tabIndex={-1}
                    onClick={(e) => e.stopPropagation()}
                    initial={{ y: 24, scale: 0.97 }}
                    animate={{ y: 0, scale: 1 }}
                    exit={{ y: 12, scale: 0.98 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                >
                    {children}
                </motion.div>
            )}
        </motion.div>,
        document.body,
    );
}
