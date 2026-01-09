import { API_BASE } from "./api";

export type SymptomMeta = {
    locations: string[];
    appearances: string[];
    colors: string[];
};

export async function getSymptomMeta(): Promise<SymptomMeta> {
    const res = await fetch(`${API_BASE}/symptoms/meta`);
    if (!res.ok) throw new Error(res.statusText);
    return (await res.json()) as SymptomMeta;
}

export async function getPoDTypes(): Promise<string[]> {
    const res = await fetch(`${API_BASE}/pestordisease/meta`);
    if (!res.ok) throw new Error(res.statusText);
    const data = (await res.json()) as { types: string[] };
    return data.types;
}

export type PoDFilterMeta = {
    types: string[];
    locations: string[];
    colors: string[];
};

export async function getPoDFilterMeta(): Promise<PoDFilterMeta> {
    const res = await fetch(`${API_BASE}/pestordisease/filter-meta`);
    if (!res.ok) throw new Error(res.statusText);
    return (await res.json()) as PoDFilterMeta;
}

export async function getCascadingFilterMeta(
    plantId?: number | null,
    location?: string | null,
    color?: string | null
): Promise<PoDFilterMeta> {
    const params = new URLSearchParams();
    if (plantId) params.append("plant_id", plantId.toString());
    if (location) params.append("location", location);
    if (color) params.append("color", color);
    const query = params.toString();
    const url = `${API_BASE}/pestordisease/filter-meta/cascading${query ? `?${query}` : ""}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.statusText);
    return (await res.json()) as PoDFilterMeta;
}
