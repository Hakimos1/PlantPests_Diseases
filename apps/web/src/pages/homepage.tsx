import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PlantSearch from "../components/PlantSearch";
import { usePlants } from "../hooks/usePlants";
import { usePodSearch } from "../hooks/usePodSearch";
import { getPodsForPlant, type PlantPod } from "../lib/podsApi";
import { motion } from "motion/react";
import { staggerItem, staggerList } from "../lib/motion";
import CropStrip from "../components/ui/CropStrip";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { plantImageSrc } from "../lib/plantImage";
import "./homepage.css";

type HomePageProps = {
    title: string;
};

// Crops shown on the start page (plant ids).
const FEATURED_CROPS = [26, 37, 20, 45, 42, 48, 61, 28];
const EXAMPLE_PLANT = 26; // tomato

function PodBadge({ type }: { type: "pest" | "disease" }) {
    return <span className={`pod-type pod-type-${type}`}>{type === "pest" ? "Pest" : "Disease"}</span>;
}

function CropRow() {
    const { plants } = usePlants();
    const byId = new Map(plants.map((p) => [p.plant_id, p]));
    const crops = FEATURED_CROPS.map((id) => byId.get(id)).filter((p) => p !== undefined);
    const wide = useMediaQuery("(min-width: 900px)");

    return (
        <section className="home-section home-crops" aria-labelledby="home-crops-title">
            <div className="home-inner">
                <div className="home-section-head">
                    <h2 id="home-crops-title">Start with a crop</h2>
                    <Link to="/plants" className="home-link">
                        All crops
                    </Link>
                </div>
                {wide ? (
                    <CropStrip crops={crops} />
                ) : (
                    <motion.ul className="crop-row" {...staggerList}>
                        {crops.map((p) => (
                            <motion.li key={p.plant_id} variants={staggerItem}>
                                <Link to={`/plants?plant=${p.plant_id}`} className="crop-tile">
                                    <span className="crop-tile-image">
                                        <img src={plantImageSrc(p)} alt="" loading="lazy" />
                                    </span>
                                    <span className="crop-tile-name">{p.common_name}</span>
                                </Link>
                            </motion.li>
                        ))}
                    </motion.ul>
                )}
            </div>
        </section>
    );
}

function ExamplePlant() {
    const [pods, setPods] = useState<PlantPod[] | null>(null);
    const { plants } = usePlants();
    const example = plants.find((p) => p.plant_id === EXAMPLE_PLANT);

    useEffect(() => {
        const controller = new AbortController();
        getPodsForPlant(EXAMPLE_PLANT, controller.signal)
            .then(setPods)
            .catch((err) => {
                if (!controller.signal.aborted) console.error(err);
            });
        return () => controller.abort();
    }, []);

    return (
        <section className="home-section home-example" aria-labelledby="home-example-title">
            <div className="home-inner home-example-grid">
                <div className="example-photo">
                    <img src={plantImageSrc(example)} alt="Tomatoes on the vine" loading="lazy" />
                </div>
                <div className="example-text">
                    <h2 id="home-example-title">Tomato</h2>
                    <p className="example-count">Pests and diseases that attack it include:</p>
                    {pods && pods.length > 0 && (
                        <motion.ul className="example-list" {...staggerList}>
                            {pods.slice(0, 6).map((pod) => (
                                <motion.li key={pod.pest_disease_id} variants={staggerItem}>
                                    <PodBadge type={pod.type} />
                                    <span>{pod.name}</span>
                                </motion.li>
                            ))}
                        </motion.ul>
                    )}
                    <Link to={`/plants?plant=${EXAMPLE_PLANT}`} className="home-button home-button-light">
                        Open tomato
                    </Link>
                </div>
            </div>
        </section>
    );
}

function Widespread() {
    const { data } = usePodSearch({ query: "", type: null, limit: 4 });

    return (
        <section className="home-section home-widespread" aria-labelledby="home-widespread-title">
            <div className="home-inner">
                <div className="home-section-head">
                    <h2 id="home-widespread-title">Attacking the most crops</h2>
                    <Link to="/pests" className="home-link">
                        All pests &amp; diseases
                    </Link>
                </div>
                <motion.ul className="widespread-grid" {...staggerList}>
                    {data?.items.map((pod) => (
                        <motion.li key={pod.pest_disease_id} variants={staggerItem}>
                            <Link
                                to={`/pests?q=${encodeURIComponent(pod.scientific_name || pod.name)}`}
                                className="widespread-card"
                            >
                                <PodBadge type={pod.type} />
                                <span className="widespread-name">{pod.name}</span>
                                <span className="widespread-hosts">
                                    {pod.hosts.length} of our crops
                                </span>
                            </Link>
                        </motion.li>
                    ))}
                </motion.ul>
            </div>
        </section>
    );
}

function TryDiagnosis() {
    const navigate = useNavigate();
    const [text, setText] = useState("");

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const q = text.trim();
        navigate(q ? `/diagnosis?text=${encodeURIComponent(q)}` : "/diagnosis");
    }

    return (
        <section className="home-section home-try" aria-labelledby="home-try-title">
            <div className="home-inner home-try-grid">
                <div>
                    <h2 id="home-try-title">Something wrong with a plant?</h2>
                    <p className="home-lead">
                        Describe what you see. You pick the plant on the next page and get the closest
                        matches with care steps.
                    </p>
                </div>
                <form className="try-form" onSubmit={handleSubmit}>
                    <label htmlFor="try-text" className="try-label">What do you see?</label>
                    <textarea
                        id="try-text"
                        rows={3}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="e.g. white woolly patches on the bark"
                    />
                    <button type="submit" className="home-button">Find possible causes</button>
                </form>
            </div>
        </section>
    );
}

export default function HomePage({ title }: HomePageProps) {
    return (
        <main className="home">
            <section className="hero">
                <div className="hero-content">
                    <h1 className="hero-title">{title}</h1>

                    <p className="hero-subtitle">
                        Find out which pests and diseases attack your plants, or describe what you see on a
                        sick plant and get the most likely causes with ways to treat them.
                    </p>

                    <PlantSearch />

                    <div className="hero-actions">
                        <Link to="/diagnosis" className="btn-primary btn-lg">
                            Start Diagnosis
                        </Link>
                        <Link to="/plants" className="btn-secondary btn-lg">
                            Browse Plants
                        </Link>
                    </div>
                </div>
            </section>

            <CropRow />
            <ExamplePlant />
            <Widespread />
            <TryDiagnosis />
        </main>
    );
}
