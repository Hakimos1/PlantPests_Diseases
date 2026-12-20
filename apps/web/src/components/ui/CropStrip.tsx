// A row of crop panels; the one under the pointer (or keyboard focus) opens wide.
// Modelled on the "Hover Expand" pattern from 21st.dev
// (https://21st.dev/@educalvolpz/components/hover-expand), built with motion.
import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import type { Plant } from "../../lib/plantsApi";
import { plantImageSrc } from "../../lib/plantImage";
import "./CropStrip.css";

const SPRING = { type: "spring", stiffness: 260, damping: 32 } as const;

export default function CropStrip({ crops }: { crops: Plant[] }) {
    const [active, setActive] = useState(0);

    return (
        <ul className="crop-strip">
            {crops.map((p, i) => {
                const open = i === active;
                return (
                    <motion.li
                        key={p.plant_id}
                        className={`crop-strip-item ${open ? "is-open" : ""}`}
                        animate={{ flexGrow: open ? 5 : 1 }}
                        transition={SPRING}
                        onMouseEnter={() => setActive(i)}
                    >
                        <Link
                            to={`/plants?plant=${p.plant_id}`}
                            className="crop-strip-link"
                            onFocus={() => setActive(i)}
                        >
                            <motion.img
                                src={plantImageSrc(p)}
                                alt=""
                                loading="lazy"
                                className="crop-strip-image"
                                animate={{ scale: open ? 1 : 0.8 }}
                                transition={SPRING}
                            />
                            <span className="crop-strip-name-vertical" aria-hidden={open}>
                                {p.common_name}
                            </span>
                            <motion.span
                                className="crop-strip-caption"
                                initial={false}
                                animate={{ opacity: open ? 1 : 0, y: open ? 0 : 12 }}
                                transition={{ duration: 0.25, delay: open ? 0.12 : 0 }}
                            >
                                <span className="crop-strip-name">{p.common_name}</span>
                                {p.scientific_name && <em className="crop-strip-sci">{p.scientific_name}</em>}
                                <span className="crop-strip-cta">
                                    Pests &amp; diseases <ArrowRight size={16} aria-hidden="true" />
                                </span>
                            </motion.span>
                        </Link>
                    </motion.li>
                );
            })}
        </ul>
    );
}
