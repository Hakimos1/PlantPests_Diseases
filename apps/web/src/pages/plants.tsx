import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Modal from "../components/Modal";
import { usePlants } from "../hooks/usePlants";
import type { Plant } from "../lib/plantsApi";
import "./plants.css";

function plantImageUrl(id: number) {
    return `/plants/${id}.png`;
}

function hideBrokenImage(e: React.SyntheticEvent<HTMLImageElement>) {
    e.currentTarget.style.visibility = "hidden";
}

// Crop groups get their own card colour, so the grid shows at a glance what kind of crop each one is.
function cropGroup(type?: string | null) {
    if (!type) return "other";
    if (type === "fruit") return "fruit";
    if (type.includes("cereal")) return "cereal";
    if (type.includes("vegetable") || type === "legume") return "veg";
    return "other";
}

function PlantCard({ plant, onOpen }: { plant: Plant; onOpen: (p: Plant) => void }) {
    return (
        <button onClick={() => onOpen(plant)} className="plant-card" data-group={cropGroup(plant.plant_type)}>
            <div className="plant-card-image-container">
                <img
                    src={plantImageUrl(plant.plant_id)}
                    alt={plant.common_name}
                    className="plant-card-image"
                    loading="lazy"
                    onError={hideBrokenImage}
                />
            </div>

            <div className="plant-card-content">
                <div className="plant-card-name">{plant.common_name}</div>
                {plant.scientific_name && (
                    <div className="plant-card-scientific">{plant.scientific_name}</div>
                )}
                {plant.plant_type && (
                    <div className="plant-card-badge">{plant.plant_type}</div>
                )}
            </div>
        </button>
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
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="modal-image-container">
                    <img
                        src={plantImageUrl(plant.plant_id)}
                        alt={plant.common_name}
                        className="modal-image"
                        onError={hideBrokenImage}
                    />
                </div>

                <div className="modal-actions">
                    <Link
                        className="modal-action-btn modal-action-primary"
                        to={`/diagnosis?plant=${plant.plant_id}`}
                    >
                        Check plant health
                    </Link>
                    <div className="modal-info">
                        <span className="modal-info-label">Plant ID</span>
                        <span className="modal-info-value">#{plant.plant_id}</span>
                    </div>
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
                            {allPlants.length || "All"} crops. Open one to see which pests and diseases attack it.
                        </p>
                    </div>

                    <div className="plants-search">
                        <label className="search-label">Find a plant</label>
                        <div className="search-input-container">
                            <span className="search-icon">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
                                </svg>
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
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                        <path d="M18 6L6 18M6 6l12 12" />
                                    </svg>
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
                    <div className="plants-grid">
                        {plants.map((p) => (
                            <PlantCard
                                key={p.plant_id}
                                plant={p}
                                onOpen={openPlant}
                            />
                        ))}
                    </div>
                )}

                {!loading && !error && plants.length === 0 && (
                    <div className="plants-empty">
                        <div className="empty-icon">
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            </svg>
                        </div>
                        <h3>No plants found</h3>
                        <p>Try a different search term or browse all plants.</p>
                    </div>
                )}

                {selected && (
                    <PlantModal plant={selected} onClose={closePlant} />
                )}
            </div>
        </main>
    );
}