import type { DiagnosisState } from "../../types/diagnosis";
import { PLANTS_BY_ID } from "../../data/plants";

type Props = {
    value: DiagnosisState;
};

export default function DiagnosisPreview({ value }: Props) {
    const plant = value.plantId ? PLANTS_BY_ID[value.plantId] : null;

    return (
        <section className="rounded-2xl border p-5">
            <h2 className="text-base font-semibold">Live preview</h2>

            {!plant ? (
                <p className="mt-4 text-sm text-slate-600">Select a plant to see details.</p>
            ) : (
                <div className="mt-4 space-y-4">
                    <div>
                        <div className="text-lg font-semibold">{plant.name}</div>
                        {plant.scientificName ? (
                            <div className="text-sm text-slate-600 italic">{plant.scientificName}</div>
                        ) : null}
                    </div>

                    {plant.commonIssues?.length ? (
                        <div>
                            <div className="text-sm font-medium">Common issues</div>
                            <ul className="mt-2 list-disc pl-5 text-sm text-slate-700">
                                {plant.commonIssues.map((x) => (
                                    <li key={x}>{x}</li>
                                ))}
                            </ul>
                        </div>
                    ) : null}

                    {value.symptomsText ? (
                        <div>
                            <div className="text-sm font-medium">Symptoms (input)</div>
                            <p className="mt-1 text-sm text-slate-700 whitespace-pre-wrap">{value.symptomsText}</p>
                        </div>
                    ) : null}

                    {value.notes ? (
                        <div>
                            <div className="text-sm font-medium">Notes</div>
                            <p className="mt-1 text-sm text-slate-700 whitespace-pre-wrap">{value.notes}</p>
                        </div>
                    ) : null}
                </div>
            )}
        </section>
    );
}