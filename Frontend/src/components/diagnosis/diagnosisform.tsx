import type { DiagnosisState } from "../../types/diagnosis";
import { PLANTS } from "../../data/plants";

type Props = {
    value: DiagnosisState;
    onChange: (next: DiagnosisState) => void;
};

export default function DiagnosisForm({ value, onChange }: Props) {
    function update<K extends keyof DiagnosisState>(key: K, nextValue: DiagnosisState[K]) {
        onChange({ ...value, [key]: nextValue });
    }

    function submit(e: React.FormEvent) {
        e.preventDefault();
        console.log("run diagnosis payload:", value);
    }

    return (
        <section className="rounded-2xl border p-5">
            <h2 className="text-base font-semibold">Input</h2>

            <form onSubmit={submit} className="mt-5 space-y-4">
                <div>
                    <label className="text-sm font-medium">Plant</label>
                    <select
                        className="mt-2 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring"
                        value={value.plantId ?? ""}
                        onChange={(e) => update("plantId", e.target.value || null)}
                    >
                        <option value="">Select a plant...</option>
                        {PLANTS.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="text-sm font-medium">Symptoms</label>
                    <textarea
                        className="mt-2 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring"
                        rows={4}
                        placeholder="e.g. brown spots on leaves, wilting..."
                        value={value.symptomsText}
                        onChange={(e) => update("symptomsText", e.target.value)}
                    />
                </div>

                <div>
                    <label className="text-sm font-medium">Notes</label>
                    <textarea
                        className="mt-2 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring"
                        rows={3}
                        placeholder="..."
                        value={value.notes}
                        onChange={(e) => update("notes", e.target.value)}
                    />
                </div>

                <button type="submit" className="rounded-xl bg-black px-4 py-2 text-sm font-semibold text-white">
                    Run diagnosis
                </button>
            </form>
        </section>
    );
}