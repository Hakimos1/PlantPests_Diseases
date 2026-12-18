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

export type ScoreBreakdown = {
    text_match: number;
    location_match: number;
    color_match: number;
    appearance_match: number;
    type_match: number;
    combo_bonus: number;
    user_text?: string | null;
    user_location?: string | null;
    user_color?: string | null;
    user_type?: string | null;
};

export type DiagnoseMatch = {
    pest_disease_id: number;
    name: string;
    scientific_name?: string | null;
    type: string;
    description?: string | null;
    image_url?: string | null;
    likelihood: number;
    why_symptom?: string[];
    all_symptoms?: string[];
    measures?: Measure[];
    score_breakdown?: ScoreBreakdown;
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