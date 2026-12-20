import type { Plant } from "./plantsApi";

// Plant photos live in Supabase Storage (bucket plant-images); image_url is their
// full public URL. Only this placeholder ships with the app, for plants that have
// no photo yet (image_url is null).
export const PLANT_PLACEHOLDER = "/plants/_placeholder.svg";

export function plantImageSrc(plant: Pick<Plant, "image_url"> | null | undefined): string {
    return plant?.image_url || PLANT_PLACEHOLDER;
}

// If a photo can't be loaded, fall back to the placeholder once (no loop).
export function showPlaceholderOnError(e: React.SyntheticEvent<HTMLImageElement>) {
    const img = e.currentTarget;
    if (!img.src.endsWith(PLANT_PLACEHOLDER)) img.src = PLANT_PLACEHOLDER;
}
