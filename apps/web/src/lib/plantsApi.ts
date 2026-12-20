import { API_BASE } from "./api";

export type Plant = {
    plant_id: number;
    common_name: string;
    scientific_name?: string | null;
    plant_type?: string | null;
    image_url?: string | null;
    image_author?: string | null;
    image_license?: string | null;
    image_source_url?: string | null;
};


export async function searchPlants(query: string, limit = 10): Promise<Plant[]> {
    const url = new URL(`${API_BASE}/plants`);
    url.searchParams.set("query", query);
    url.searchParams.set("limit", String(limit));

    const res = await fetch(url.toString());
    if (!res.ok) {
        throw new Error(`Failed to fetch plants: ${res.status}`);
    }

    return (await res.json()) as Plant[];
}
