import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Modal from "../components/Modal";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { usePodSearch } from "../hooks/usePodSearch";
import { cropGroup } from "../lib/cropGroup";
import type { Pod, PodHost, PodType } from "../lib/podsApi";
import "./plants.css";
import "./pests.css";

const PAGE_SIZE = 24;
const CHIPS_ON_CARD = 4;

const TYPE_FILTERS: { value: PodType | null; label: string }[] = [
    { value: null, label: "All" },
    { value: "pest", label: "Pests" },
    { value: "disease", label: "Diseases" },
];

function isMajor(host: PodHost) {
    return host.host_class === "Major host";
}

function TypePill({ type }: { type: PodType }) {
    return <span className={`pod-type pod-type-${type}`}>{type === "pest" ? "Pest" : "Disease"}</span>;
}

function PodCard({ pod, onOpen }: { pod: Pod; onOpen: (p: Pod) => void }) {
    const shown = pod.hosts.slice(0, CHIPS_ON_CARD);
    const more = pod.hosts.length - shown.length;

    return (
        <button className="pod-card" onClick={() => onOpen(pod)}>
            <div className="pod-card-top">
                <TypePill type={pod.type} />
                {pod.organism_group && <span className="pod-group">{pod.organism_group}</span>}
            </div>
            <div className="pod-card-name">{pod.name}</div>
            {pod.scientific_name && pod.scientific_name !== pod.name && (
                <div className="pod-card-scientific">{pod.scientific_name}</div>
            )}

            {pod.hosts.length > 0 ? (
                <div className="pod-card-hosts">
                    {shown.map((h) => (
                        <span key={h.plant_id} className={`host-chip crop-${cropGroup(h.plant_type)}`}>
                            {h.common_name}
                        </span>
                    ))}
                    {more > 0 && <span className="host-chip host-chip-more">+{more}</span>}
                </div>
            ) : (
                <div className="pod-card-nohost">None of our plants listed as host</div>
            )}
        </button>
    );
}

function HostList({ title, hosts }: { title: string; hosts: PodHost[] }) {
    if (hosts.length === 0) return null;
    return (
        <div className="pod-modal-hosts">
            <h3>{title}</h3>
            <div className="pod-modal-chips">
                {hosts.map((h) => (
                    <Link
                        key={h.plant_id}
                        to={`/plants?plant=${h.plant_id}`}
                        className={`host-chip host-chip-link crop-${cropGroup(h.plant_type)}`}
                    >
                        {h.common_name}
                    </Link>
                ))}
            </div>
        </div>
    );
}

function PodModal({ pod, onClose }: { pod: Pod; onClose: () => void }) {
    return (
        <Modal onClose={onClose} backdropClassName="modal-overlay" className="modal-card pod-modal" labelledBy="pod-modal-title">
            <div className="modal-header">
                <div>
                    <div className="pod-card-top">
                        <TypePill type={pod.type} />
                        {pod.organism_group && <span className="pod-group">{pod.organism_group}</span>}
                    </div>
                    <h2 id="pod-modal-title" className="modal-title">{pod.name}</h2>
                    {pod.scientific_name && <div className="modal-scientific">{pod.scientific_name}</div>}
                    {pod.name_de && <div className="pod-modal-de">German: {pod.name_de}</div>}
                </div>
                <button onClick={onClose} className="modal-close" aria-label="Close">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                </button>
            </div>

            <HostList title="Main hosts" hosts={pod.hosts.filter(isMajor)} />
            <HostList title={pod.hosts.some(isMajor) ? "Also attacks" : "Attacks"} hosts={pod.hosts.filter((h) => !isMajor(h))} />
            {pod.hosts.length === 0 && <p className="pod-card-nohost">None of our plants is listed as a host.</p>}

            {pod.eppo_url && (
                <a className="pod-modal-eppo" href={pod.eppo_url} target="_blank" rel="noreferrer">
                    Read more on the EPPO Global Database
                </a>
            )}
        </Modal>
    );
}

export default function PestsBrowse() {
    // Search text and type filter live in the URL, so a search can be shared or bookmarked.
    const [searchParams, setSearchParams] = useSearchParams();
    const q = searchParams.get("q") ?? "";
    const typeParam = searchParams.get("type");
    const type: PodType | null = typeParam === "pest" || typeParam === "disease" ? typeParam : null;

    const [limit, setLimit] = useState(PAGE_SIZE);
    const [selected, setSelected] = useState<Pod | null>(null);
    const debouncedQ = useDebouncedValue(q);
    const { data, loading, error } = usePodSearch({ query: debouncedQ, type, limit });

    function updateParam(name: string, value: string | null) {
        setLimit(PAGE_SIZE);
        setSearchParams(
            (prev) => {
                const next = new URLSearchParams(prev);
                if (value) next.set(name, value);
                else next.delete(name);
                return next;
            },
            { replace: true },
        );
    }

    const items = data?.items ?? [];
    const total = data?.total ?? 0;

    return (
        <main className="plants-page">
            <div className="plants-container">
                <header className="plants-header">
                    <div>
                        <h1>Pests &amp; diseases</h1>
                        <p className="plants-subtitle">
                            Search by common, scientific or German name and see which of our plants each one attacks.
                        </p>
                    </div>

                    <div className="plants-search">
                        <label className="search-label" htmlFor="pod-search">Find a pest or disease</label>
                        <div className="search-input-container">
                            <span className="search-icon">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
                                </svg>
                            </span>
                            <input
                                id="pod-search"
                                className="search-input"
                                placeholder="e.g. blight, aphid, Fusarium"
                                value={q}
                                onChange={(e) => updateParam("q", e.target.value)}
                            />
                            {q && (
                                <button className="search-clear" onClick={() => updateParam("q", null)} aria-label="Clear search">
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                        <path d="M18 6L6 18M6 6l12 12" />
                                    </svg>
                                </button>
                            )}
                        </div>
                    </div>
                </header>

                <div className="pod-toolbar">
                    <div className="pod-filter" role="group" aria-label="Show">
                        {TYPE_FILTERS.map((f) => (
                            <button
                                key={f.label}
                                className={`pod-filter-btn ${type === f.value ? "active" : ""}`}
                                aria-pressed={type === f.value}
                                onClick={() => updateParam("type", f.value)}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                    {data && (
                        <p className="pod-count" aria-live="polite">
                            {total === 0
                                ? "No matches"
                                : `${total} ${total === 1 ? "match" : "matches"}${q ? "" : ", most widespread first"}`}
                        </p>
                    )}
                </div>

                {error && (
                    <div className="plants-error">
                        <span>{error}</span>
                    </div>
                )}

                {!data && loading && (
                    <div className="plants-loading">
                        <div className="loading-spinner"></div>
                        <span>Loading pests and diseases...</span>
                    </div>
                )}

                {items.length > 0 && (
                    <div className={`pod-grid ${loading ? "is-stale" : ""}`}>
                        {items.map((pod) => (
                            <PodCard key={pod.pest_disease_id} pod={pod} onOpen={setSelected} />
                        ))}
                    </div>
                )}

                {data && total === 0 && !loading && (
                    <div className="plants-empty">
                        <h3>Nothing found for “{q}”</h3>
                        <p>Try the scientific name, a shorter word, or switch the filter to All.</p>
                    </div>
                )}

                {items.length < total && (
                    <div className="pod-more">
                        <button className="pod-more-btn" disabled={loading} onClick={() => setLimit((l) => l + PAGE_SIZE)}>
                            {loading ? "Loading..." : `Show ${Math.min(PAGE_SIZE, total - items.length)} more`}
                        </button>
                    </div>
                )}

                {selected && <PodModal pod={selected} onClose={() => setSelected(null)} />}
            </div>
        </main>
    );
}
