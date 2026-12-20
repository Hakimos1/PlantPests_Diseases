import { motion } from "motion/react";

type Option<T> = { value: T; label: string };

type Props<T> = {
    options: Option<T>[];
    value: T;
    onChange: (value: T) => void;
    /** unique per page, so the highlight slides only between these pills */
    name: string;
    label?: string;
};

/** Pill toggle group; the dark highlight slides to the chosen pill. */
export default function FilterPills<T extends string | null>({ options, value, onChange, name, label = "Show" }: Props<T>) {
    return (
        <div className="pod-filter" role="group" aria-label={label}>
            {options.map((o) => {
                const active = o.value === value;
                return (
                    <button
                        key={o.label}
                        className={`pod-filter-btn ${active ? "active" : ""}`}
                        aria-pressed={active}
                        onClick={() => onChange(o.value)}
                    >
                        {active && (
                            <motion.span
                                layoutId={`filter-${name}`}
                                className="pod-filter-indicator"
                                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                            />
                        )}
                        <span className="pod-filter-label">{o.label}</span>
                    </button>
                );
            })}
        </div>
    );
}
