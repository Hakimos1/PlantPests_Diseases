import { useId, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePlants } from "../hooks/usePlants";
import "./PlantSearch.css";

/** Search field with suggestions; picking a plant opens it on the plants page. */
export default function PlantSearch() {
    const navigate = useNavigate();
    const { plants } = usePlants();
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);
    const listId = useId();

    const matches = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return [];
        return plants
            .filter(
                (p) =>
                    p.common_name.toLowerCase().includes(q) ||
                    (p.scientific_name ?? "").toLowerCase().includes(q),
            )
            .slice(0, 6);
    }, [plants, query]);

    function openPlant(plantId: number) {
        navigate(`/plants?plant=${plantId}`);
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (matches[active]) openPlant(matches[active].plant_id);
        else navigate(`/plants?q=${encodeURIComponent(query.trim())}`);
    }

    function handleKeyDown(e: React.KeyboardEvent) {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((i) => Math.min(i + 1, matches.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
        }
    }

    const open = matches.length > 0;

    return (
        <form className="plant-search" role="search" onSubmit={handleSubmit}>
            <label htmlFor={`${listId}-input`} className="plant-search-label">
                Look up a plant
            </label>
            <div className="plant-search-field">
                <svg className="plant-search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.35-4.35" />
                </svg>
                <input
                    id={`${listId}-input`}
                    className="plant-search-input"
                    type="search"
                    autoComplete="off"
                    placeholder={plants.length ? `Search ${plants.length} plants, e.g. tomato` : "Search plants, e.g. tomato"}
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setActive(0);
                    }}
                    onKeyDown={handleKeyDown}
                    role="combobox"
                    aria-expanded={open}
                    aria-controls={listId}
                    aria-activedescendant={open ? `${listId}-${active}` : undefined}
                />
            </div>

            {open && (
                <ul id={listId} className="plant-search-list" role="listbox">
                    {matches.map((p, i) => (
                        <li
                            key={p.plant_id}
                            id={`${listId}-${i}`}
                            role="option"
                            aria-selected={i === active}
                            className={i === active ? "is-active" : undefined}
                            onMouseEnter={() => setActive(i)}
                            onMouseDown={(e) => {
                                e.preventDefault(); // keep focus so the click lands
                                openPlant(p.plant_id);
                            }}
                        >
                            <img src={`/plants/${p.plant_id}.png`} alt="" />
                            <span className="plant-search-name">{p.common_name}</span>
                            {p.scientific_name && <em className="plant-search-latin">{p.scientific_name}</em>}
                        </li>
                    ))}
                </ul>
            )}
        </form>
    );
}
