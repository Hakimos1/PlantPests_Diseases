import { Search, Sprout, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import FilterPills from "../components/ui/FilterPills";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Modal from "../components/Modal";
import { usePlants } from "../hooks/usePlants";
import type { Plant } from "../lib/plantsApi";
import { getPodsForPlant, type PlantPod } from "../lib/podsApi";
import { plantImageSrc, showPlaceholderOnError } from "../lib/plantImage";
import "./plants.css";

// Crop groups for the filter and the headings; plant_type values come from the database.
const GROUPS = [
    { key: "fruit", label: "Fruit", types: ["fruit"] },
    { key: "vegetables", label: "Vegetables", types: ["root vegetable", "bulb vegetable", "fruit vegetable", "leafy vegetable"] },
    { key: "cereals", label: "Cereals", types: ["cereal", "pseudo-cereal"] },
    { key: "legumes", label: "Legumes", types: ["legume"] },
    { key: "nuts", label: "Nuts", types: ["nut"] },
    { key: "other", label: "Oil, drinks & more", types: ["oil crop", "beverage crop", "fibre crop", "sugar crop", "herb"] },
] as const;

function groupOf(plant: Plant) {
    return GROUPS.find((g) => (g.types as readonly string[]).includes(plant.plant_type ?? ""))?.key ?? "other";
}

type PlantCardProps = {
    plant: Plant;
    index: number;
    onOpen: (p: Plant) => void;
    ref?: React.Ref<HTMLButtonElement>;
};

// popLayout needs the ref to take a card out of the grid while it fades
function PlantCard({ plant, index, onOpen, ref }: PlantCardProps) {
    return (
        <motion.button
            ref={ref}
            onClick={() => onOpen(plant)}
            className="plant-card"
            layout="position"
            exit={{ opacity: 0, scale: 0.95 }}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: Math.min(index, 12) * 0.03 }}
            whileHover={{ y: -4, rotate: -1 }}
            whileTap={{ scale: 0.98 }}
        >
            <div className="plant-card-image-container photo-bubble">
                <img
                    src={plantImageSrc(plant)}
                    alt={plant.common_name}
                    className="plant-card-image"
                    loading="lazy"
                    onError={showPlaceholderOnError}
                />
            </div>

            <div className="plant-card-content">
                <div className="plant-card-name">{plant.common_name}</div>
                {plant.scientific_name && (
                    <div className="plant-card-scientific">{plant.scientific_name}</div>
                )}
            </div>
        </motion.button>
    );
}


type PodsState = { plantId: number | null; pods: PlantPod[]; error: boolean };

function PlantPods({ plant }: { plant: Plant }) {
    const [state, setState] = useState<PodsState>({ plantId: null, pods: [], error: false });

    useEffect(() => {
        const controller = new AbortController();
        getPodsForPlant(plant.plant_id, controller.signal)
            .then((pods) => setState({ plantId: plant.plant_id, pods, error: false }))
            .catch((err) => {
                if (controller.signal.aborted) return;
                console.error(err);
                setState({ plantId: plant.plant_id, pods: [], error: true });
            });
        return () => controller.abort();
    }, [plant.plant_id]);

    if (state.plantId !== plant.plant_id) {
        return <p className="plant-pods-note" role="status">Loading pests and diseases…</p>;
    }
    if (state.error) {
        return <p className="plant-pods-note">Couldn't load pests and diseases right now.</p>;
    }
    if (state.pods.length === 0) {
        return <p className="plant-pods-note">No pests or diseases listed for {plant.common_name} yet.</p>;
    }

    const pests = state.pods.filter((p) => p.type === "pest").length;
    const diseases = state.pods.length - pests;

    return (
        <section className="plant-pods" aria-labelledby="plant-pods-title">
            <h3 id="plant-pods-title" className="plant-pods-title">
                Pests &amp; diseases
                <span className="plant-pods-count">
                    {pests} {pests === 1 ? "pest" : "pests"}, {diseases} {diseases === 1 ? "disease" : "diseases"}
                </span>
            </h3>
            <ul className="plant-pods-list">
                {state.pods.map((pod) => (
                    <li key={pod.pest_disease_id}>
                        <Link
                            className="plant-pod-row"
                            to={`/pests?q=${encodeURIComponent(pod.scientific_name || pod.name)}`}
                        >
                            <span className={`pod-type pod-type-${pod.type}`}>
                                {pod.type === "pest" ? "Pest" : "Disease"}
                            </span>
                            <span className="plant-pod-name">{pod.name}</span>
                            {pod.host_class === "Major host" && <span className="plant-pod-major">major host</span>}
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function PlantModal({ plant, onClose }: { plant: Plant; onClose: () => void }) {
    return (
        <Modal onClose={onClose} backdropClassName="modal-overlay" className="modal-card" labelledBy="plant-modal-title">
                <div className="modal-header">
                    <div>
                        <h2 id="plant-modal-title" className="modal-title">{plant.common_name}</h2>
                        {plant.scientific_name && (
                            <div className="modal-scientific">{plant.scientific_name}</div>
                        )}
                        {plant.plant_type && (
                            <div className="modal-badge">{plant.plant_type}</div>
                        )}
                    </div>

                    <button onClick={onClose} className="modal-close" aria-label="Close">
                        <X size={16} aria-hidden="true" />
                    </button>
                </div>

                <div className="modal-image-container modal-image-container-small photo-bubble">
                    <img
                        src={plantImageSrc(plant)}
                        alt={plant.common_name}
                        className="modal-image"
                        onError={showPlaceholderOnError}
                    />
                </div>
                {plant.image_author && (
                    <p className="modal-image-credit">
                        Photo:{" "}
                        {plant.image_source_url ? (
                            <a href={plant.image_source_url} target="_blank" rel="noreferrer">
                                {plant.image_author}
                            </a>
                        ) : (
                            plant.image_author
                        )}
                        {plant.image_license && <>, {plant.image_license}</>}
                    </p>
                )}

                <PlantPods plant={plant} />

                <div className="modal-actions">
                    <Link
                        className="modal-action-btn modal-action-primary"
                        to={`/diagnosis?plant=${plant.plant_id}`}
                    >
                        Check plant health
                    </Link>
                </div>
        </Modal>
    );
}

export default function PlantsBrowse() {
    // Search text and the open plant live in the URL, so links like
    // /plants?plant=26 open a plant directly and the back button closes it.
    const [searchParams, setSearchParams] = useSearchParams();
    const q = searchParams.get("q") ?? "";
    const selectedId = Number(searchParams.get("plant")) || null;

    const { plants: allPlants, loading, error } = usePlants();

    const plants = useMemo(() => {
        const needle = q.trim().toLowerCase();
        if (!needle) return allPlants;
        return allPlants.filter(
            (p) =>
                p.common_name.toLowerCase().includes(needle) ||
                (p.scientific_name ?? "").toLowerCase().includes(needle),
        );
    }, [allPlants, q]);

    const groupParam = searchParams.get("group");
    const group = GROUPS.some((g) => g.key === groupParam) ? groupParam : null;
    const visible = group ? plants.filter((p) => groupOf(p) === group) : plants;
    const sections = GROUPS.map((g) => ({ ...g, plants: visible.filter((p) => groupOf(p) === g.key) })).filter(
        (g) => g.plants.length > 0,
    );

    function setGroup(value: string | null) {
        setSearchParams(
            (prev) => {
                const next = new URLSearchParams(prev);
                if (value) next.set("group", value);
                else next.delete("group");
                return next;
            },
            { replace: true },
        );
    }

    const selected = allPlants.find((p) => p.plant_id === selectedId) ?? null;

    function setQ(value: string) {
        setSearchParams(
            (prev) => {
                const next = new URLSearchParams(prev);
                if (value) next.set("q", value);
                else next.delete("q");
                return next;
            },
            { replace: true },
        );
    }

    function openPlant(plant: Plant) {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set("plant", String(plant.plant_id));
            return next;
        });
    }

    function closePlant() {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.delete("plant");
            return next;
        });
    }

    return (
        <main className="plants-page">

            <div className="plants-container">
                <header className="plants-header">
                    <div>
                        <h1>Plants</h1>
                        <p className="plants-subtitle">
                            Open a crop to see which pests and diseases attack it.
                        </p>
                    </div>

                    <div className="plants-search">
                        <label className="search-label">Find a plant</label>
                        <div className="search-input-container">
                            <span className="search-icon">
                                <Search size={16} aria-hidden="true" />
                            </span>
                            <input
                                className="search-input"
                                placeholder="Search by name..."
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                            />
                            {q && (
                                <button
                                    className="search-clear"
                                    onClick={() => setQ("")}
                                    aria-label="Clear search"
                                >
                                    <X size={12} strokeWidth={3} aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    </div>
                </header>

                {loading && (
                    <div className="plants-loading">
                        <div className="loading-spinner"></div>
                        <span>Finding your plants...</span>
                    </div>
                )}

                {error && (
                    <div className="plants-error">
                        <span>{error}</span>
                    </div>
                )}

                {!loading && !error && (
                    <>
                        <div className="pod-toolbar">
                            <FilterPills
                                name="plant-group"
                                options={[{ value: null, label: "All" }, ...GROUPS.map((g) => ({ value: g.key, label: g.label }))]}
                                value={group}
                                onChange={setGroup}
                            />
                        </div>

                        {sections.map((g) => (
                            <section key={g.key} className="plant-group" aria-labelledby={`group-${g.key}`}>
                                <h2 id={`group-${g.key}`} className="plant-group-title">{g.label}</h2>
                                <div className="plants-grid">
                                    <AnimatePresence mode="popLayout">
                                        {g.plants.map((p, i) => (
                                            <PlantCard key={p.plant_id} plant={p} index={i} onOpen={openPlant} />
                                        ))}
                                    </AnimatePresence>
                                </div>
                            </section>
                        ))}
                    </>
                )}

                {!loading && !error && visible.length === 0 && (
                    <div className="plants-empty">
                        <div className="empty-icon">
                            <Sprout size={48} strokeWidth={1.5} aria-hidden="true" />
                        </div>
                        <h3>No plants found</h3>
                        <p>Try a different search term or browse all plants.</p>
                    </div>
                )}

                <AnimatePresence>
                    {selected && <PlantModal plant={selected} onClose={closePlant} />}
                </AnimatePresence>
            </div>
        </main>
    );
}