import { API_BASE } from "./api";

export type DiagnoseIn = {
    plantId: number | null;
    plant_label: string;
    symptomsText: string;
    location: string | null;
    appearance: string | null;
    color: string | null;
    issueType: string | null;
};

export type DiagnoseMatch = {
    pest_disease_id: number;
    name: string;
    scientific_name?: string | null;
    type: string;
    description?: string | null;
    image_url?: string | null;
    likelyhood: number;
    why_symptom?: string[];
    measures?: Measure[];
};

export type Measure = {
    measure_id: number;
    title: string;
    category?: string;
    details?: string;
}

export type DiagnoseOut = {
    matches: DiagnoseMatch[];
};

export async function runDiagnosis(payload: DiagnoseIn): Promise<DiagnoseOut> {
    const res = await fetch(`${API_BASE}/diagnose`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, limit: 5 }),
    });

    if (!res.ok) throw new Error(`Diagnosis failed: ${res.status}`);
    return (await res.json()) as DiagnoseOut;
}