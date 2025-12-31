import type { DiagnosisState } from "../../types/diagnosis";
import type { DiagnoseOut } from "../../lib/diagnoseApi";

type Props = {
    value: DiagnosisState;
    result: DiagnoseOut | null;
};

function plantImgSrc(plantId: number | null) {
    return plantId ? `/plants/${plantId}.png` : "/plants/placeholder.png";
}

function LikelyhoodBar({ value }: { value: number }) {
    const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
    return (
        <div className="mt-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Likelyhood</span>
                <span className="tabular-nums">{pct}%</span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-black" style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}

function Chip({ label, value }: { label: string; value: string }) {
    return (
        <div className="inline-flex items-center gap-2 rounded-full border bg-white px-3 py-1 text-xs text-slate-700">
            <span className="text-slate-500">{label}</span>
            <span className="font-medium">{value}</span>
        </div>
    );
}

function MeasureChips({ titles }: { titles: { measure_id: number; title: string }[] }) {
    return (
        <div className="mt-3">
            <div className="text-xs font-medium text-slate-600">Recommended measures</div>
            <div className="mt-2 flex flex-wrap gap-2">
                {titles.slice(0, 6).map((meas) => (
                    <span
                        key={meas.measure_id}
                        className="inline-flex items-center rounded-full border bg-white px-3 py-1 text-xs text-slate-700"
                        title={meas.title}
                    >
                        {meas.title}
                    </span>
                ))}
            </div>
        </div>
    );
}

export default function DiagnosisPreview({ value, result }: Props) {
    const selectedPlant = Boolean(value.plantId);

    return (
        <section className="rounded-2xl border p-5">
            <div className="flex items-center justify-between gap-4">
                <h2 className="text-base font-semibold">Live preview</h2>
                {selectedPlant ? (
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700">
                        Plant #{value.plantId}
                    </span>
                ) : null}
            </div>

            {/* Plant hero */}
            <div className="mt-4 rounded-2xl border bg-white p-4">
                <div className="flex items-start gap-4">
                    <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-slate-50 to-slate-100">
                        <div className="absolute inset-0 opacity-60 [background:radial-gradient(circle_at_50%_40%,rgba(0,0,0,0.06),transparent_60%)]" />
                        <img
                            src={plantImgSrc(value.plantId)}
                            alt={value.plant_label || "Plant"}
                            className="relative h-24 w-24 object-contain drop-shadow-[0_16px_18px_rgba(0,0,0,0.10)]"
                            loading="lazy"
                            onError={(e) => {
                                e.currentTarget.src = "/plants/placeholder.png";
                            }}
                        />
                    </div>

                    <div className="min-w-0">
                        <div className="text-sm text-slate-600">Selected plant</div>
                        {selectedPlant ? (
                            <>
                                <div className="mt-1 truncate text-lg font-semibold text-slate-900">
                                    {value.plant_label || "Plant selected"}
                                </div>
                                <div className="mt-1 text-xs text-slate-600">
                                    Image: <code>/public/plants/{value.plantId}.png</code>
                                </div>
                            </>
                        ) : (
                            <div className="mt-1 text-sm text-slate-600">Select a plant to see a preview.</div>
                        )}
                    </div>
                </div>

                {/* Filters chips */}
                <div className="mt-4 flex flex-wrap gap-2">
                    <Chip label="Location" value={value.location ?? "Any"} />
                    <Chip label="Appearance" value={value.appearance ?? "Any"} />
                    <Chip label="Color" value={value.color ?? "Any"} />
                    <Chip label="Issue type" value={value.issueType ?? "Any"} />
                </div>

                {value.symptomsText ? (
                    <div className="mt-4 rounded-xl bg-slate-50 p-3">
                        <div className="text-xs font-medium text-slate-700">Symptoms (input)</div>
                        <p className="mt-1 line-clamp-4 whitespace-pre-wrap text-sm text-slate-700">
                            {value.symptomsText}
                        </p>
                    </div>
                ) : null}
            </div>

            <div className="mt-5">
                <div className="flex items-center justify-between">
                    <div className="text-sm font-medium">Results</div>
                    {result ? (
                        <div className="text-xs text-slate-600">
                            {result.matches.length} match{result.matches.length === 1 ? "" : "es"}
                        </div>
                    ) : null}
                </div>

                {!result ? (
                    <p className="mt-2 text-sm text-slate-600">Run diagnosis to see matches.</p>
                ) : result.matches.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-600">No matches found.</p>
                ) : (
                    <div className="mt-3 space-y-3">
                        <div className="rounded-2xl border border-black bg-slate-50 p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="inline-flex items-center gap-2">
                                        <span className="rounded-full bg-black px-2 py-1 text-xs font-semibold text-white">
                                            Most likely match
                                        </span>
                                        <span className="text-xs text-slate-600">Top match</span>
                                    </div>

                                    <div className="mt-2 truncate text-base font-semibold text-slate-900">
                                        {result.matches[0].name}
                                    </div>
                                    <div className="mt-0.5 text-xs text-slate-600">
                                        #{result.matches[0].pest_disease_id} • {result.matches[0].type}
                                        {result.matches[0].scientific_name ? ` • ${result.matches[0].scientific_name}` : ""}
                                    </div>
                                </div>

                                <div className="shrink-0 rounded-full bg-black px-3 py-1 text-xs font-semibold text-white">
                                    #1
                                </div>
                            </div>

                            <LikelyhoodBar value={result.matches[0].likelyhood ?? 0} />

                            {(result.matches[0].why_symptom?.length ?? 0) > 0 ? (
                                <div className="mt-3">
                                    <div className="text-xs font-medium text-slate-600">Why this match</div>
                                    <ul className="mt-2 list-disc pl-5 text-sm text-slate-700">
                                        {result.matches[0].why_symptom!.slice(0, 3).map((s, i) => (
                                            <li key={i} className="line-clamp-2">
                                                {s}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ) : null}

                            {(result.matches[0].measures?.length ?? 0) > 0 ? (
                                <MeasureChips
                                    titles={result.matches[0].measures!.map((x) => ({
                                        measure_id: x.measure_id,
                                        title: x.title,
                                    }))}
                                />
                            ) : null}

                            {result.matches[0].description ? (
                                <p className="mt-3 text-sm text-slate-700 line-clamp-3">
                                    {result.matches[0].description}
                                </p>
                            ) : null}
                        </div>

                        {result.matches.slice(1).map((m) => (
                            <div key={m.pest_disease_id} className="rounded-2xl border bg-white p-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="truncate text-sm font-semibold text-slate-900">{m.name}</div>
                                        <div className="mt-0.5 text-xs text-slate-600">
                                            #{m.pest_disease_id} • {m.type}
                                            {m.scientific_name ? ` • ${m.scientific_name}` : ""}
                                        </div>
                                    </div>
                                    <div className="shrink-0 text-xs text-slate-600 tabular-nums">
                                        {Math.round((m.likelyhood ?? 0) * 100)}%
                                    </div>
                                </div>

                                <LikelyhoodBar value={m.likelyhood ?? 0} />

                                {(m.why_symptom?.length ?? 0) > 0 ? (
                                    <div className="mt-3">
                                        <div className="text-xs font-medium text-slate-600">Why</div>
                                        <ul className="mt-2 list-disc pl-5 text-sm text-slate-700">
                                            {m.why_symptom!.slice(0, 2).map((s, i) => (
                                                <li key={i} className="line-clamp-2">
                                                    {s}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ) : null}

                                {(m.measures?.length ?? 0) > 0 ? (
                                    <MeasureChips
                                        titles={m.measures!.map((x) => ({
                                            measure_id: x.measure_id,
                                            title: x.title,
                                        }))}
                                    />
                                ) : null}

                                {m.description ? (
                                    <p className="mt-3 text-sm text-slate-700 line-clamp-2">{m.description}</p>
                                ) : null}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}