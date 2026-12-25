import { Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import FilterPills from "../components/ui/FilterPills";
import PlantFan from "../components/ui/PlantFan";
import { RollingNumber } from "../components/ui/ScoreRing";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Modal from "../components/Modal";
import PodMediaBlock from "../components/PodMediaBlock";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { usePlants } from "../hooks/usePlants";
import { usePodSearch } from "../hooks/usePodSearch";
import type { Plant } from "../lib/plantsApi";
import type { Pod, PodHost, PodType } from "../lib/podsApi";
import "./plants.css";
import "./pests.css";

const PAGE_SIZE = 24;
const HOSTS_IN_ROW = 3;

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

type PodRowProps = {
    pod: Pod;
    index: number;
    plantsById: Map<number, Plant>;
    onOpen: (p: Pod) => void;
};

function PodRow({ pod, index, plantsById, onOpen }: PodRowProps) {
    const firstHosts = pod.hosts.slice(0, HOSTS_IN_ROW);
    const shown = firstHosts.map((h) => h.common_name);
    const photos = firstHosts.map((h) => plantsById.get(h.plant_id)).filter((p) => p !== undefined);
    const more = pod.hosts.length - shown.length;

    return (
        <motion.li
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: Math.min(index % PAGE_SIZE, 12) * 0.02 }}
        >
            <button className="pod-row" onClick={() => onOpen(pod)}>
                <TypePill type={pod.type} />
                <span className="pod-row-main">
                    <span className="pod-row-name">{pod.name}</span>
                    {pod.scientific_name && pod.scientific_name !== pod.name && (
                        <span className="pod-row-scientific">{pod.scientific_name}</span>
                    )}
                </span>
                <span className="pod-row-hosts">
                    {photos.length > 0 && <PlantFan plants={photos} />}
                    <span>
                        {shown.length > 0
                            ? `${shown.join(", ")}${more > 0 ? ` and ${more} more` : ""}`
                            : "None of our plants"}
                    </span>
                </span>
            </button>
        </motion.li>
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
                        className="host-chip host-chip-link"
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
                    <h2 id="pod-modal-title" className="modal-title">{pod.name}</h2>
                    {pod.scientific_name && <div className="modal-scientific">{pod.scientific_name}</div>}
                    {pod.name_de && <div className="pod-modal-de">German: {pod.name_de}</div>}
                    <div className="pod-card-top">
                        <TypePill type={pod.type} />
                        {pod.organism_group && <span className="pod-group">{pod.organism_group}</span>}
                    </div>
                </div>
                <button onClick={onClose} className="modal-close" aria-label="Close">
                    <X size={16} aria-hidden="true" />
                </button>
            </div>

            <PodMediaBlock key={pod.pest_disease_id} podId={pod.pest_disease_id} name={pod.name} />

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
    const { plants } = usePlants();
    const plantsById = new Map(plants.map((p) => [p.plant_id, p]));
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
                                <Search size={16} aria-hidden="true" />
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
                                    <X size={12} strokeWidth={3} aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    </div>
                </header>

                <div className="pod-toolbar">
                    <FilterPills
                        name="pod-type"
                        options={TYPE_FILTERS}
                        value={type}
                        onChange={(v) => updateParam("type", v)}
                    />
                    {data && (
                        <p className="pod-count" aria-live="polite">
                            {total === 0 ? (
                                "No matches"
                            ) : (
                                <>
                                    <span className="sr-only">{total}</span>
                                    <RollingNumber value={total} /> {total === 1 ? "match" : "matches"}
                                    {q ? "" : ", most widespread first"}
                                </>
                            )}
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
                    <ul className={`pod-list ${loading ? "is-stale" : ""}`}>
                        {items.map((pod, i) => (
                            <PodRow
                                key={pod.pest_disease_id}
                                pod={pod}
                                index={i}
                                plantsById={plantsById}
                                onOpen={setSelected}
                            />
                        ))}
                    </ul>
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

                <AnimatePresence>
                    {selected && <PodModal pod={selected} onClose={() => setSelected(null)} />}
                </AnimatePresence>
            </div>
        </main>
    );
}
