import { motion } from "motion/react";

/** A checkmark that draws itself once, like a pen stroke. */
export default function DrawnCheck({ delay = 0 }: { delay?: number }) {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <motion.path
                d="M4 12.5 9.5 18 20 6.5"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                    pathLength: { duration: 0.4, delay, ease: "easeOut" },
                    opacity: { duration: 0.01, delay },
                }}
            />
        </svg>
    );
}
