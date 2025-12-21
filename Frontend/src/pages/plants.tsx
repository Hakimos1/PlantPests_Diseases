import { useState, useEffect } from "react";
import { searchPlants, type Plant} from "../lib/plantsApi";
import "./plants.css";

function plantImageUrl(id: number) {
    return `/plants/${id}.png`;
}

function PlantCard({ plant, onOpen }: { plant: Plant; onOpen: (p: Plant) => void }) {
    return (
        <button
            onClick={() => onOpen(plant)}
            className="group w-full rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
            <div className="relative flex h-44 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-slate-50 to-slate-100">
                <div className="absolute inset-0 opacity-60 [background:radial-gradient(circle_at_50%_40%,rgba(0,0,0,0.06),transparent_60%)]" />
                <img
                    src={plantImageUrl(plant.plant_id)}
                    alt={plant.common_name}
                    className="h-40 w-auto drop-shadow-[0_20px_25px_rgba(0,0,0,0.12)] transition group-hover:scale-[1.03]"
                    loading="lazy"
                    onError={(e) => {
                        e.currentTarget.src = "/plants/placeholder.png";
                    }}
                />
            </div>

            <div className="mt-4">
                <div className="text-base font-semibold">{plant.common_name}</div>
                {plant.scientific_name ? (
                    <div className="mt-0.5 text-sm text-slate-600 italic">{plant.scientific_name}</div>
                ) : null}

                {plant.plant_type ? (
                    <div className="mt-3 inline-flex rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700">
                        {plant.plant_type}
                    </div>
                ) : null}
            </div>
        </button>
    );
}

function PlantModal({ plant, onClose }: { plant: Plant; onClose: () => void }) {
    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
            <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <div className="text-xl font-semibold">{plant.common_name}</div>
                        {plant.scientific_name ? (
                            <div className="text-sm text-slate-600 italic">{plant.scientific_name}</div>
                        ) : null}
                        {plant.plant_type ? (
                            <div className="mt-2 text-sm text-slate-600">Type: {plant.plant_type}</div>
                        ) : null}
                    </div>

                    <button onClick={onClose} className="rounded-xl border px-3 py-2 text-sm">
                        Close
                    </button>
                </div>

                <div className="mt-5 rounded-2xl bg-slate-50 p-6">
                    <div className="flex justify-center">
                        <img
                            src={plantImageUrl(plant.plant_id)}
                            alt={plant.common_name}
                            className="h-64 w-auto drop-shadow-[0_25px_35px_rgba(0,0,0,0.15)]"
                            onError={(e) => {
                                e.currentTarget.src = "/plants/placeholder.png";
                            }}
                        />
                    </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border p-4">
                        <div className="text-sm font-medium">Actions</div>
                        <div className="mt-2 text-sm text-slate-600">
                            TBC later
                        </div>
                    </div>
                    <div className="rounded-2xl border p-4">
                        <div className="text-sm font-medium">Plant ID</div>
                        <div className="mt-2 text-sm text-slate-600">#{plant.plant_id}</div>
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
            searchPlants(q, 50) // 50 for mvp
                .then(setPlants)
                .catch((err) => {
                    console.error(err);
                    setError("Could not load plants from backend.");
                })
                .finally(() => setLoading(false));
        }, 250); // debounce

        return () => clearTimeout(t);
    }, [q]);

    return (
        <main className="min-h-screen px-6 py-10">
            <div className="mx-auto max-w-6xl">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold">Plants</h1>
                        <p className="mt-1 text-sm text-slate-600">
                            Browse your plant library. Images are loaded from{" "}
                            <code>/public/plants/&lt;plant_id&gt;.png</code>.
                        </p>
                    </div>

                    <div className="w-full sm:w-80">
                        <label className="text-sm font-medium">Search</label>
                        <input
                            className="mt-2 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring"
                            placeholder="Tomato, herb, Solanum..."
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                        />
                    </div>
                </div>

                {loading ? (
                    <p className="mt-6 text-sm text-slate-600">Loading plants…</p>
                ) : error ? (
                    <p className="mt-6 text-sm text-red-600">{error}</p>
                ) : null}

                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {plants.map((p) => (
                        <PlantCard key={p.plant_id} plant={p} onOpen={setSelected} />
                    ))}
                </div>

                {selected ? (
                    <PlantModal plant={selected} onClose={() => setSelected(null)} />
                ) : null}
            </div>
        </main>
    );
}