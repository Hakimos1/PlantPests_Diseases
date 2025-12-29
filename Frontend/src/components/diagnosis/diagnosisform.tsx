import { useEffect, useState } from "react";
import type { DiagnosisState } from "../../types/diagnosis";
import { searchPlants, type Plant } from "../../lib/plantsApi";
import { getPoDTypes,getSymptomMeta, type SymptomMeta} from "../../lib/metaApi.ts";
import { runDiagnosis} from "../../lib/diagnoseApi.ts";
import type { DiagnoseOut } from "../../lib/diagnoseApi.ts";

type Props = {
    value: DiagnosisState;
    onChange: (next: DiagnosisState) => void;
    onResult: (r:DiagnoseOut | null) => void;
};

export default function DiagnosisForm({ value, onChange, onResult }: Props) {
    function update<K extends keyof DiagnosisState>(key: K, nextValue: DiagnosisState[K]) {
        onChange({ ...value, [key]: nextValue });
    }

    const [plants, setPlants] = useState<Plant[]>([]);
    const [loadingPlants, setLoadingPlants] = useState(true);

    const [meta, setMeta] = useState<SymptomMeta>({ locations: [], appearances: [], colors: []});
    const [types, setTypes] = useState<string[]>([]);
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
        Promise.all([getSymptomMeta(), getPoDTypes()])
            .then(([m, t]) => {
                setMeta(m);
                setTypes(t);
            })
            .catch((err) => {
                console.error("Failed to load meta:", err);
                setMeta({ locations: [], appearances: [], colors: [] });
                setTypes([]);
            })
            .finally(() => setLoadingMeta(false));
    }, []);

  async function submit(e: React.FormEvent) {
        e.preventDefault();
        console.log("run diagnosis payload:", value);
        setSubmitting(true);
        setSubmitError(null);
        onResult(null);

        try {
            console.log("run diagnosis payload:", value);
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
            setSubmitError("Diagnosis failed.");
        } finally {
            setSubmitting(false);}


    }

    return (
        <section className="rounded-2xl border p-5">
            <h2 className="text-base font-semibold">Input</h2>

            <form onSubmit={submit} className="mt-5 space-y-4">
                <div>
                    <label className="text-sm font-medium">Plant</label>
                    <select
                        className="mt-2 w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring"
                        value={value.plantId ?? ""}
                        onChange={(e) => update("plantId", e.target.value ? Number(e.target.value) : null)}
                    >
                        <option value="">
                            {loadingPlants ? "Loading plants..." : "Select a plant..."}
                        </option>

                        {plants.map((p) => (
                            <option key={p.plant_id} value={p.plant_id}>
                                {p.common_name}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="text-sm font-medium">Symptoms</label>
                    <textarea
                        className="mt-2 w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring"
                        rows={4}
                        placeholder="e.g. brown spots on leaves, wilting..."
                        value={value.symptomsText}
                        onChange={(e) => update("symptomsText", e.target.value)}
                    />
                </div>

                <div className="rounded-2xl border p-4">
                    <div className="text-sm font-medium">Quick filters</div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div>
                            <label className="text-sm font-medium">Location</label>
                            <select
                                className="mt-2 w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring"
                                value={value.location ?? ""}
                                onChange={(e) => update("location", e.target.value || null)}
                            >
                                <option value="">{loadingMeta ? "Loading..." : "Any"} </option>
                                {meta.locations.map ((x) => (
                                <option key = {x} value={x}>
                                    {x}
                                </option>
                                    ))}
                            </select>
                        </div>

                        <div>
                            <label className="text-sm font-medium">Appearance</label>
                            <select
                                className="mt-2 w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring"
                                value={value.appearance ?? ""}
                                onChange={(e) => update("appearance", e.target.value || null)}
                            >
                                <option value="">{loadingMeta ? "Loading..." : "Any"} </option>
                                {meta.appearances.map ((x) => (
                                    <option key = {x} value={x}>
                                        {x}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="text-sm font-medium">Color</label>
                            <select
                                className="mt-2 w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring"
                                value={value.color ?? ""}
                                onChange={(e) => update("color", e.target.value || null)}
                            >
                                <option value="">{loadingMeta ? "Loading..." : "Any"} </option>
                                {meta.colors.map ((x) => (
                                    <option key = {x} value={x}>
                                        {x}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="text-sm font-medium">Issue type</label>
                            <select
                                className="mt-2 w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring"
                                value={value.issueType ?? ""}
                                onChange={(e) => update("issueType", e.target.value || null)}
                            >
                                <option value="">{loadingMeta ? "Loading..." : "Any"} </option>
                                {types.map((x) => (
                                    <option key = {x} value={x}>
                                        {x}
                                    </option>
                                ))}                            </select>
                        </div>
                    </div>

                    <div className="mt-3">
                        <button
                            type="button"
                            className="rounded-xl border bg-white px-3 py-2 text-sm"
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

                <button
                    type="submit"
                    disabled={submitting}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition
        ${submitting ? "bg-slate-400 cursor-not-allowed" : "bg-black hover:bg-slate-900"}`}
                >
                    {submitting ? "Diagnosing…" : "Run diagnosis"}
                </button>

                {submitError && (
                    <p className="text-sm text-red-600">{submitError}</p>
                )}
            </form>
        </section>
    );
}