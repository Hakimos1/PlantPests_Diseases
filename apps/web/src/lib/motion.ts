import type { Variants } from "motion/react";

/** A list whose items rise in one after another once it scrolls into view. */
export const staggerList = {
    initial: "hidden",
    whileInView: "show",
    viewport: { once: true, amount: 0.25 },
    variants: {
        hidden: {},
        show: { transition: { staggerChildren: 0.06 } },
    } satisfies Variants,
} as const;

export const staggerItem: Variants = {
    hidden: { opacity: 0, y: 18 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};
