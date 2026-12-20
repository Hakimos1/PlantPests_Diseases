// Match score as a ring that fills, with digits that roll into place.
// Modelled on "Radial Progress" (https://21st.dev/@infiniterraetincelle/components/radial-progress)
// and "Animate Digits" (https://21st.dev/@unlumen/components/animate-digits), built with motion.
import { motion } from "motion/react";
import "./ScoreRing.css";

const SPRING = { type: "spring", stiffness: 90, damping: 20, mass: 0.9 } as const;

function Digit({ value, delay }: { value: number; delay: number }) {
    return (
        <span className="roll-digit">
            <motion.span
                className="roll-digit-column"
                initial={{ y: "0%" }}
                animate={{ y: `${-value * 10}%` }}
                transition={{ ...SPRING, delay }}
            >
                {Array.from({ length: 10 }, (_, d) => (
                    <span key={d}>{d}</span>
                ))}
            </motion.span>
        </span>
    );
}

/** A whole number whose digits roll up from 0, like an odometer. */
export function RollingNumber({ value }: { value: number }) {
    const digits = String(Math.max(0, Math.round(value))).split("").map(Number);
    return (
        <span className="roll-number" aria-hidden="true">
            {digits.map((d, i) => (
                <Digit key={`${digits.length}-${i}`} value={d} delay={0.1 + i * 0.05} />
            ))}
        </span>
    );
}

type Props = {
    /** 0 to 1 */
    value: number;
    size?: number;
    label?: string;
};

export default function ScoreRing({ value, size = 64, label = "Match score" }: Props) {
    const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
    const stroke = size >= 72 ? 7 : 6;
    const r = (size - stroke) / 2;

    return (
        <div className="score-ring" role="img" aria-label={`${label}: ${pct}%`}>
            <div className="score-ring-dial" style={{ width: size, height: size }}>
                <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
                    <circle className="score-ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
                    <motion.circle
                        className="score-ring-fill"
                        cx={size / 2}
                        cy={size / 2}
                        r={r}
                        strokeWidth={stroke}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: pct / 100 }}
                        transition={{ ...SPRING, delay: 0.1 }}
                    />
                </svg>
                <span className="score-ring-value" style={{ fontSize: size * 0.27 }}>
                    <RollingNumber value={pct} />
                    <span className="score-ring-pct">%</span>
                </span>
            </div>
            <span className="score-ring-label">{label}</span>
        </div>
    );
}
