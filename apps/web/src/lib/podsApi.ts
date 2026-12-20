import { API_BASE } from "./api";

export type PodType = "pest" | "disease";

export type PodHost = {
    plant_id: number;
    common_name: string;
    plant_type?: string | null;
    host_class?: string | null;
};

export type Pod = {
    pest_disease_id: number;
    name: string;
    scientific_name?: string | null;
    type: PodType;
    name_de?: string | null;
    organism_group?: string | null;
    eppo_code?: string | null;
    eppo_url?: string | null;
    hosts: PodHost[];
};

export type PodSearchResult = { total: number; items: Pod[] };

export async function searchPods(
    params: { query: string; type: PodType | null; limit: number },
    signal?: AbortSignal,
): Promise<PodSearchResult> {
    const url = new URL(`${API_BASE}/pestordisease/search`);
    url.searchParams.set("query", params.query);
    if (params.type) url.searchParams.set("type", params.type);
    url.searchParams.set("limit", String(params.limit));

    const res = await fetch(url.toString(), { signal });
    if (!res.ok) {
        throw new Error(`Failed to search pests and diseases: ${res.status}`);
    }
    return (await res.json()) as PodSearchResult;
}

export type PlantPod = {
    pest_disease_id: number;
    name: string;
    scientific_name?: string | null;
    type: PodType;
    host_class?: string | null;
};

// All pests and diseases listed for one plant, major hosts first.
export async function getPodsForPlant(plantId: number, signal?: AbortSignal): Promise<PlantPod[]> {
    const url = new URL(`${API_BASE}/pestordisease`);
    url.searchParams.set("plant_id", String(plantId));
    const res = await fetch(url.toString(), { signal });
    if (!res.ok) {
        throw new Error(`Failed to load pests and diseases: ${res.status}`);
    }
    return (await res.json()) as PlantPod[];
}

export type PodMedia = {
    image_url: string | null;
    image_author: string | null;
    image_license: string | null;
    image_source_url: string | null;
    summary: string | null;
    summary_url: string | null;
};

// Photo + short summary. The API fetches them from Wikimedia the first time and keeps them.
export async function getPodMedia(podId: number, signal?: AbortSignal): Promise<PodMedia> {
    const res = await fetch(`${API_BASE}/pestordisease/${podId}/media`, { signal });
    if (!res.ok) {
        throw new Error(`Failed to load photo: ${res.status}`);
    }
    return (await res.json()) as PodMedia;
}
