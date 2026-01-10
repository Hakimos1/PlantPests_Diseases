import { useEffect, useState } from "react";
import type { DiagnosisState } from "../../types/diagnosis";
import { searchPlants, type Plant } from "../../lib/plantsApi";
import { getPoDFilterMeta, getCascadingFilterMeta, type PoDFilterMeta } from "../../lib/metaApi.ts";
import { runDiagnosis } from "../../lib/diagnoseApi.ts";
import type { DiagnoseOut } from "../../lib/diagnoseApi.ts";
import PlantSelect from "./PlantSelect";

type Props = {
    value: DiagnosisState;
    onChange: (next: DiagnosisState) => void;
    onResult: (r: DiagnoseOut | null) => void;
};

export default function DiagnosisForm({ value, onChange, onResult }: Props) {
    function update<K extends keyof DiagnosisState>(key: K, nextValue: DiagnosisState[K]) {
        onChange({ ...value, [key]: nextValue });
    }

    const [plants, setPlants] = useState<Plant[]>([]);
    const [loadingPlants, setLoadingPlants] = useState(true);

    const [filterMeta, setFilterMeta] = useState<PoDFilterMeta>({ types: [], locations: [], colors: [] });
    const [loadingMeta, setLoadingMeta] = useState(true);

    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    useEffect(() => {
        setLoadingPlants(true);
        searchPlants("", 200)
            .then(setPlants)
            .catch((err) => {
                console.error("Failed to load plants:", err);
                setPlants([]);
            })
            .finally(() => setLoadingPlants(false));
    }, []);

    useEffect(() => {
        setLoadingMeta(true);
        getPoDFilterMeta()
            .then(setFilterMeta)
            .catch((err) => {
                console.error("Failed to load filter meta:", err);
                setFilterMeta({ types: [], locations: [], colors: [] });
            })
            .finally(() => setLoadingMeta(false));
    }, []);

    // Cascading: refetch filter options when plant or location changes
    useEffect(() => {
        if (value.plantId || value.location) {
            getCascadingFilterMeta(value.plantId, value.location, null)
                .then((meta) => {
                    setFilterMeta((prev) => ({
                        ...prev,
                        types: meta.types.length > 0 ? meta.types : prev.types,
                        locations: meta.locations.length > 0 ? meta.locations : prev.locations,
                        colors: meta.colors.length > 0 ? meta.colors : prev.colors,
                    }));
                })
                .catch((err) => console.error("Failed to load cascading meta:", err));
        }
    }, [value.plantId, value.location]);

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setSubmitting(true);
        setSubmitError(null);
        onResult(null);

        try {
            const r = await runDiagnosis({
                plantId: value.plantId,
                plant_label: value.plant_label,
                symptomsText: value.symptomsText,
                location: value.location,
                appearance: value.appearance,
                color: value.color,
                issueType: value.issueType,
            });
            onResult(r);
        } catch (err) {
            console.error(err);
            setSubmitError("Something went wrong. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="diagnosis-form-card">
            <h2 className="section-title">Tell us what you see</h2>

            <form onSubmit={submit} className="space-y-5">
                {/* Plant Selection */}
                <div>
                    <label className="form-label">Which plant needs help?</label>
                    <PlantSelect
                        plants={plants}
                        loading={loadingPlants}
                        selectedId={value.plantId}
                        onSelect={(plant) => {
                            onChange({
                                ...value,
                                plantId: plant?.plant_id ?? null,
                                plant_label: plant?.common_name ?? ""
                            });
                        }}
                    />
                    <p className="form-hint">Don't see your plant? Start with a similar type.</p>
                </div>

                {/* Symptoms Description */}
                <div>
                    <label className="form-label">Describe what you're noticing</label>
                    <textarea
                        className="bubbly-textarea"
                        rows={4}
                        placeholder="For example: The leaves have brown spots near the edges, and some are turning yellow..."
                        value={value.symptomsText}
                        onChange={(e) => update("symptomsText", e.target.value)}
                    />
                    <p className="form-hint">The more detail you share, the better we can help!</p>
                </div>

                {/* Quick Filters - simplified, removed appearance */}
                <div className="quick-filters">
                    <div className="quick-filters-title">Quick filters (optional)</div>
                    <p className="quick-filters-subtitle">These help narrow down the possibilities</p>

                    <div className="quick-filters-grid">
                        <div>
                            <label className="form-label">Where on the plant?</label>
                            <select
                                className="bubbly-select"
                                value={value.location ?? ""}
                                onChange={(e) => update("location", e.target.value || null)}
                            >
                                <option value="">{loadingMeta ? "Loading..." : "Any location"}</option>
                                {filterMeta.locations.map((x) => (
                                    <option key={x} value={x}>{x}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="form-label">What color changes?</label>
                            <select
                                className="bubbly-select"
                                value={value.color ?? ""}
                                onChange={(e) => update("color", e.target.value || null)}
                            >
                                <option value="">{loadingMeta ? "Loading..." : "Any color"}</option>
                                {filterMeta.colors.map((x) => (
                                    <option key={x} value={x}>{x}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="form-label">Type of issue?</label>
                            <select
                                className="bubbly-select"
                                value={value.issueType ?? ""}
                                onChange={(e) => update("issueType", e.target.value || null)}
                            >
                                <option value="">{loadingMeta ? "Loading..." : "Any type"}</option>
                                {filterMeta.types.map((x) => (
                                    <option key={x} value={x}>{x}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="mt-3">
                        <button
                            type="button"
                            className="btn-clear"
                            onClick={() => {
                                update("location", null);
                                update("appearance", null);
                                update("color", null);
                                update("issueType", null);
                            }}
                        >
                            Clear filters
                        </button>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="form-actions">
                    <button
                        type="button"
                        className="btn-reset"
                        onClick={() => {
                            onChange({
                                plantId: null,
                                plant_label: "",
                                symptomsText: "",
                                location: null,
                                appearance: null,
                                color: null,
                                issueType: null,
                            });
                            onResult(null);
                        }}
                    >
                        Reset
                    </button>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="btn-diagnose"
                    >
                        {submitting ? (
                            <>
                                <span className="spinner"></span>
                                Analyzing...
                            </>
                        ) : (
                            "Find possible causes"
                        )}
                    </button>
                </div>

                {submitError && (
                    <div className="error-message">{submitError}</div>
                )}
            </form>
        </section>
    );
}