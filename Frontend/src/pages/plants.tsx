import { useState, useEffect } from "react";
import { searchPlants, type Plant } from "../lib/plantsApi";
import "./plants.css";

function plantImageUrl(id: number) {
    return `/plants/${id}.png`;
}

function PlantCard({ plant, onOpen, index }: { plant: Plant; onOpen: (p: Plant) => void; index: number }) {
    return (
        <button
            onClick={() => onOpen(plant)}
            className="plant-card"
            style={{ animationDelay: `${index * 60}ms` }}
        >
            <div className="plant-card-image-container">
                <div className="plant-card-image-bg" />
                <img
                    src={plantImageUrl(plant.plant_id)}
                    alt={plant.common_name}
                    className="plant-card-image"
                    loading="lazy"
                    onError={(e) => {
                        e.currentTarget.src = "/plants/placeholder.png";
                    }}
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
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleEsc);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', handleEsc);
        };
    }, [onClose]);

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <div>
                        <h2 className="modal-title">{plant.common_name}</h2>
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
                        onError={(e) => {
                            e.currentTarget.src = "/plants/placeholder.png";
                        }}
                    />
                </div>

                <div className="modal-actions">
                    <button
                        className="modal-action-btn modal-action-primary"
                        onClick={() => window.location.href = `/diagnosis?plant=${plant.plant_id}`}
                    >
                        Check plant health
                    </button>
                    <div className="modal-info">
                        <span className="modal-info-label">Plant ID</span>
                        <span className="modal-info-value">#{plant.plant_id}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function PlantsBrowse() {
    const [q, setQ] = useState("");
    const [selected, setSelected] = useState<Plant | null>(null);
    const [plants, setPlants] = useState<Plant[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setLoading(true);
        setError(null);

        const t = setTimeout(() => {
            searchPlants(q, 50)
                .then(setPlants)
                .catch((err) => {
                    console.error(err);
                    setError("Couldn't load plants right now. Please try again.");
                })
                .finally(() => setLoading(false));
        }, 250);

        return () => clearTimeout(t);
    }, [q]);

    return (
        <main className="plants-page">
            <div className="plants-decorations" aria-hidden="true">
                <div className="plants-blob plants-blob-1"></div>
                <div className="plants-blob plants-blob-2"></div>
            </div>

            <div className="plants-container">
                <header className="plants-header">
                    <div>
                        <div className="plants-badge">Plant Library</div>
                        <h1>Your plants</h1>
                        <p className="plants-subtitle">
                            Browse your plant collection and check up on their health anytime.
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
                        {plants.map((p, index) => (
                            <PlantCard
                                key={p.plant_id}
                                plant={p}
                                onOpen={setSelected}
                                index={index}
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
                    <PlantModal plant={selected} onClose={() => setSelected(null)} />
                )}
            </div>
        </main>
    );
}