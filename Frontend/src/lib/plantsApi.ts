export type Plant = {
    plant_id: number;
    common_name: string;
    scientific_name?: string | null;
    plant_type?: string | null;
};

const API_BASE = "http://127.0.0.1:8000";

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