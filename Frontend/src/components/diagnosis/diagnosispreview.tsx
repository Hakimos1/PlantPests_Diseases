import type { DiagnosisState } from "../../types/diagnosis";
import type { DiagnoseOut } from "../../lib/diagnoseApi";

type Props = {
    value: DiagnosisState;
    result: DiagnoseOut | null;
};

export default function DiagnosisPreview({ value, result }: Props) {
    return (
        <section className="rounded-2xl border p-5">
            <h2 className="text-base font-semibold">Live preview</h2>

            <div className="mt-4 space-y-4">
                <div>
                    <div className="text-sm font-medium">Selected plant</div>
                    {value.plantId ? (
                        <p className="mt-1 text-sm text-slate-700">
                            {value.plant_label || "Plant selected"}{" "}
                            <span className="text-slate-500">(#{value.plantId})</span>
                        </p>
                    ) : (
                        <p className="mt-1 text-sm text-slate-600">Select a plant to see details.</p>
                    )}
                </div>

                {value.symptomsText ? (
                    <div>
                        <div className="text-sm font-medium">Symptoms (input)</div>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{value.symptomsText}</p>
                    </div>
                ) : null}

                <div>
                    <div className="text-sm font-medium">Filters</div>
                    <div className="mt-2 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                        <div>
                            <span className="text-slate-500">Location:</span> {value.location ?? "Any"}
                        </div>
                        <div>
                            <span className="text-slate-500">Appearance:</span> {value.appearance ?? "Any"}
                        </div>
                        <div>
                            <span className="text-slate-500">Color:</span> {value.color ?? "Any"}
                        </div>
                        <div>
                            <span className="text-slate-500">Issue type:</span> {value.issueType ?? "Any"}
                        </div>
                    </div>
                </div>

                <div>
                    <div className="text-sm font-medium">Results</div>

                    {!result ? (
                        <p className="mt-2 text-sm text-slate-600">Run diagnosis to see matches.</p>
                    ) : result.matches.length === 0 ? (
                        <p className="mt-2 text-sm text-slate-600">No matches found.</p>
                    ) : (
                        <div className="mt-3 space-y-3">
                            {result.matches.map((m) => (
                                <div key={m.pest_disease_id} className="rounded-2xl border p-4">
                                    <div className="text-sm font-semibold">{m.name}</div>
                                    <div className="mt-0.5 text-xs text-slate-600">
                                        #{m.pest_disease_id} • {m.type}
                                        {m.scientific_name ? ` • ${m.scientific_name}` : ""}
                                    </div>

                                    {m.description ? (
                                        <p className="mt-2 text-sm text-slate-700 line-clamp-3">{m.description}</p>
                                    ) : null}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}