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
