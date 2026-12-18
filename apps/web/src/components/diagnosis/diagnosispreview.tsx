import { useState } from "react";
import type { DiagnosisState } from "../../types/diagnosis";
import type { DiagnoseOut, DiagnoseMatch } from "../../lib/diagnoseApi";
import DiseaseDetailModal from "./DiseaseDetailModal";
import { usePlants } from "../../hooks/usePlants";

type Props = {
    value: DiagnosisState;
    result: DiagnoseOut | null;
};


function LikelihoodBar({ value }: { value: number }) {
    const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
    return (
        <div className="likelihood-container">
            <div className="likelihood-header">
                <span className="likelihood-label">Confidence level</span>
                <span className="likelihood-value">{pct}%</span>
            </div>
            <div className="likelihood-bar">
                <div className="likelihood-fill" style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}

function Chip({ label, value }: { label: string; value: string }) {
    return (
        <div className="filter-chip">
            <span className="filter-chip-label">{label}:</span>
            <span className="filter-chip-value">{value}</span>
        </div>
    );
}

function MeasureChips({ titles }: { titles: { measure_id: number; title: string }[] }) {
    return (
        <div className="measures-section">
            <div className="measures-title">Recommended care steps</div>
            <div className="measures-chips">
                {titles.slice(0, 6).map((meas) => (
                    <span key={meas.measure_id} className="measure-chip" title={meas.title}>
                        {meas.title}
                    </span>
                ))}
            </div>
        </div>
    );
}

export default function DiagnosisPreview({ value, result }: Props) {
    const selectedPlant = Boolean(value.plantId);
    // Derive the name from the shared plant list, so it also shows when the
    // plant was preselected through a link (?plant=26).
    const { plants } = usePlants();
    const plantName = plants.find((p) => p.plant_id === value.plantId)?.common_name ?? value.plant_label;
    const [selectedDisease, setSelectedDisease] = useState<DiagnoseMatch | null>(null);

    return (
        <section className="diagnosis-preview-card">
            <div className="results-header">
                <h2 className="section-title">Live preview</h2>
                {selectedPlant && (
                    <span className="filter-chip">
                        <span className="filter-chip-label">Plant</span>
                        <span className="filter-chip-value">#{value.plantId}</span>
                    </span>
                )}
            </div>

            <div className="plant-hero">
                <div className="plant-image-container">
                    {value.plantId && (
                        <img
                            key={value.plantId}
                            src={`/plants/${value.plantId}.png`}
                            alt={plantName || "Plant"}
                            className="plant-image"
                            loading="lazy"
                            onError={(e) => {
                                e.currentTarget.style.visibility = "hidden";
                            }}
                        />
                    )}
                </div>

                <div className="plant-info">
                    <div className="plant-info-label">Selected plant</div>
                    {selectedPlant ? (
                        <div className="plant-info-name">{plantName || "Plant selected"}</div>
                    ) : (
                        <div className="plant-info-empty">Choose a plant to get started</div>
                    )}
                </div>
            </div>

            <div className="filter-chips">
                <Chip label="Location" value={value.location ?? "Any"} />
                <Chip label="Color" value={value.color ?? "Any"} />
                <Chip label="Type" value={value.issueType ?? "Any"} />
            </div>

            {value.symptomsText && (
                <div className="symptoms-box">
                    <div className="symptoms-label">Your observations</div>
                    <p className="symptoms-text">{value.symptomsText}</p>
                </div>
            )}

            <div className="results-section" style={{ marginTop: '1.5rem' }}>
                <div className="results-header">
                    <div className="results-title">Possible causes</div>
                    {result && (
                        <div className="results-count">
                            {result.matches.length} {result.matches.length === 1 ? "match" : "matches"} found
                        </div>
                    )}
                </div>

                {!result ? (
                    <div className="results-empty">
                        <div className="results-empty-icon">
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                        </div>
                        <p>Click "Find possible causes" to see what might be affecting your plant.</p>
                    </div>
                ) : result.matches.length === 0 ? (
                    <div className="results-empty">
                        <div className="results-empty-icon">
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
                        </div>
                        <p>No matches found. Try adjusting your description or filters.</p>
                    </div>
                ) : (
                    <div className="results-list">
                        {/* Top Match */}
                        <div className="result-card-top">
                            <div className="result-badge-top">Best match</div>

                            <h3 className="result-name">{result.matches[0].name}</h3>
                            <div className="result-meta">
                                {result.matches[0].type}
                                {result.matches[0].scientific_name && (
                                    <> · <em>{result.matches[0].scientific_name}</em></>
                                )}
                            </div>

                            <LikelihoodBar value={result.matches[0].likelihood ?? 0} />

                            {(result.matches[0].why_symptom?.length ?? 0) > 0 && (
                                <div className="why-match">
                                    <div className="why-match-title">Why this matches your description</div>
                                    <ul className="why-match-list">
                                        {result.matches[0].why_symptom!.slice(0, 3).map((s, i) => (
                                            <li key={i}>{s}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {(result.matches[0].measures?.length ?? 0) > 0 && (
                                <MeasureChips
                                    titles={result.matches[0].measures!.map((x) => ({
                                        measure_id: x.measure_id,
                                        title: x.title,
                                    }))}
                                />
                            )}

                            {result.matches[0].description && (
                                <p className="result-description">{result.matches[0].description}</p>
                            )}

                            <button
                                type="button"
                                className="btn-view-details"
                                onClick={() => setSelectedDisease(result.matches[0])}
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="M12 16v-4M12 8h.01" />
                                </svg>
                                View Details
                            </button>
                        </div>

                        {/* Other Matches */}
                        {result.matches.slice(1).map((m, index) => (
                            <div
                                key={m.pest_disease_id}
                                className="result-card"
                                style={{ animationDelay: `${(index + 1) * 80}ms` }}
                            >
                                <div className="result-card-header">
                                    <div>
                                        <h4 className="result-name-small">{m.name}</h4>
                                        <div className="result-meta">
                                            {m.type}
                                            {m.scientific_name && <> · <em>{m.scientific_name}</em></>}
                                        </div>
                                    </div>
                                    <div className="result-likelihood-badge">
                                        {Math.round((m.likelihood ?? 0) * 100)}%
                                    </div>
                                </div>

                                <LikelihoodBar value={m.likelihood ?? 0} />

                                {(m.why_symptom?.length ?? 0) > 0 && (
                                    <div className="why-match why-match-compact">
                                        <div className="why-match-title">Why this matches</div>
                                        <ul className="why-match-list">
                                            {m.why_symptom!.slice(0, 2).map((s, i) => (
                                                <li key={i}>{s}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {(m.measures?.length ?? 0) > 0 && (
                                    <MeasureChips
                                        titles={m.measures!.map((x) => ({
                                            measure_id: x.measure_id,
                                            title: x.title,
                                        }))}
                                    />
                                )}

                                <button
                                    type="button"
                                    className="btn-view-details"
                                    onClick={() => setSelectedDisease(m)}
                                >
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <circle cx="12" cy="12" r="10" />
                                        <path d="M12 16v-4M12 8h.01" />
                                    </svg>
                                    View Details
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {selectedDisease && (
                <DiseaseDetailModal
                    match={selectedDisease}
                    onClose={() => setSelectedDisease(null)}
                />
            )}
        </section>
    );
}