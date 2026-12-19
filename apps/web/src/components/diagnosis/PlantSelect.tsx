import { useState, useRef, useEffect } from "react";
import type { Plant } from "../../lib/plantsApi";

type Props = {
    plants: Plant[];
    loading: boolean;
    selectedId: number | null;
    onSelect: (plant: Plant | null) => void;
};

function plantImgSrc(plantId: number): string {
    return `/plants/${plantId}.png`;
}

export default function PlantSelect({ plants, loading, selectedId, onSelect }: Props) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const wrapperRef = useRef<HTMLDivElement>(null);

    const selectedPlant = plants.find((p) => p.plant_id === selectedId) ?? null;

    // Filter plants by search
    const filtered = search.trim()
        ? plants.filter((p) =>
            p.common_name.toLowerCase().includes(search.toLowerCase())
        )
        : plants;

    // Close on outside click
    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Keyboard navigation
    function handleKeyDown(e: React.KeyboardEvent) {
        if (!open) return;

        if (e.key === "ArrowDown") {
            e.preventDefault();
            setHighlightedIndex((prev) => Math.min(prev + 1, filtered.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlightedIndex((prev) => Math.max(prev - 1, 0));
        } else if (e.key === "Enter" && highlightedIndex >= 0) {
            e.preventDefault();
            handleSelect(filtered[highlightedIndex]);
        } else if (e.key === "Escape") {
            e.preventDefault();
            setOpen(false);
        }
    }

    function handleSelect(plant: Plant) {
        onSelect(plant);
        setOpen(false);
        setSearch("");
    }

    function handleClear() {
        onSelect(null);
        setOpen(false);
        setSearch("");
    }

    return (
        <div className="plant-select-wrapper" ref={wrapperRef}>
            <button
                type="button"
                className="plant-select-trigger"
                onClick={() => {
                    setOpen(!open);
                    setHighlightedIndex(-1);
                }}
                aria-haspopup="listbox"
                aria-expanded={open}
            >
                {loading ? (
                    <>
                        <span className="spinner" style={{ borderTopColor: "var(--color-leaf)" }} />
                        <span className="plant-select-placeholder">Loading plants...</span>
                    </>
                ) : selectedPlant ? (
                    <>
                        <img
                            src={plantImgSrc(selectedPlant.plant_id)}
                            alt={selectedPlant.common_name}
                            className="plant-select-icon"
                            onError={(e) => {
                                e.currentTarget.style.visibility = "hidden";
                            }}
                        />
                        <span>{selectedPlant.common_name}</span>
                    </>
                ) : (
                    <span className="plant-select-placeholder">Choose your plant...</span>
                )}
            </button>

            {open && !loading && (
                <>
                    {/* Mobile backdrop */}
                    <div
                        className="plant-select-backdrop"
                        onClick={() => setOpen(false)}
                        aria-hidden="true"
                    />
                    <div className="plant-select-dropdown" role="listbox">
                        <input
                            type="text"
                            className="plant-select-search"
                            placeholder="Search plants..."
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setHighlightedIndex(-1);
                            }}
                            onKeyDown={handleKeyDown}
                            autoFocus
                        />

                        {selectedPlant && (
                            <div
                                className="plant-select-option"
                                onClick={handleClear}
                                style={{ borderBottom: "1px solid rgba(45, 101, 54, 0.1)" }}
                            >
                                <span style={{ opacity: 0.6 }}>✕ Clear selection</span>
                            </div>
                        )}

                        {filtered.length === 0 ? (
                            <div className="plant-select-option" style={{ opacity: 0.5 }}>
                                No plants found
                            </div>
                        ) : (
                            filtered.map((plant, index) => (
                                <div
                                    key={plant.plant_id}
                                    className={`plant-select-option ${plant.plant_id === selectedId ? "selected" : ""} ${index === highlightedIndex ? "highlighted" : ""}`}
                                    onClick={() => handleSelect(plant)}
                                    role="option"
                                    aria-selected={plant.plant_id === selectedId}
                                >
                                    <img
                                        src={plantImgSrc(plant.plant_id)}
                                        alt={plant.common_name}
                                        className="plant-select-option-icon"
                                        onError={(e) => {
                                            e.currentTarget.style.visibility = "hidden";
                                        }}
                                    />
                                    <span className="plant-select-option-name">{plant.common_name}</span>
                                </div>
                            ))
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
