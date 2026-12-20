// Stacked icon tiles shown when a pest or disease has no photo.
// Adapted from "Interactive Empty State" by remcostoeten:
// https://21st.dev/@remcostoeten/components/interactive-empty-state
import { motion, type Variants } from "motion/react";
import { Bug, Leaf, Microscope, Search } from "lucide-react";
import "./PodPlaceholder.css";

const TILE: Record<"left" | "center" | "right", Variants> = {
    left: {
        initial: { scale: 0.8, opacity: 0, rotate: 0 },
        animate: { scale: 1, opacity: 1, rotate: -6, transition: { duration: 0.4, delay: 0.1 } },
        hover: { x: -18, y: -5, rotate: -15, scale: 1.1, transition: { duration: 0.2 } },
    },
    center: {
        initial: { scale: 0.8, opacity: 0 },
        animate: { scale: 1, opacity: 1, transition: { duration: 0.4, delay: 0.2 } },
        hover: { y: -8, scale: 1.15, transition: { duration: 0.2 } },
    },
    right: {
        initial: { scale: 0.8, opacity: 0, rotate: 0 },
        animate: { scale: 1, opacity: 1, rotate: 6, transition: { duration: 0.4, delay: 0.3 } },
        hover: { x: 18, y: -5, rotate: 15, scale: 1.1, transition: { duration: 0.2 } },
    },
};

const LABEL: Variants = {
    initial: { y: 8, opacity: 0 },
    animate: { y: 0, opacity: 1, transition: { duration: 0.4, delay: 0.25 } },
};

export default function PodPlaceholder({ type }: { type?: string | null }) {
    const isDisease = type?.toLowerCase() === "disease";
    return (
        <motion.div
            className="pod-placeholder"
            role="img"
            aria-label="No photo yet"
            initial="initial"
            animate="animate"
            whileHover="hover"
        >
            <div className="pod-placeholder-tiles" aria-hidden="true">
                <motion.span variants={TILE.left} className="pod-placeholder-tile pod-placeholder-tile-side">
                    <Leaf size={22} />
                </motion.span>
                <motion.span variants={TILE.center} className="pod-placeholder-tile pod-placeholder-tile-center">
                    {isDisease ? <Microscope size={24} /> : <Bug size={24} />}
                </motion.span>
                <motion.span variants={TILE.right} className="pod-placeholder-tile pod-placeholder-tile-side">
                    <Search size={22} />
                </motion.span>
            </div>
            <motion.span variants={LABEL} className="pod-placeholder-label" aria-hidden="true">
                No photo yet
            </motion.span>
        </motion.div>
    );
}
