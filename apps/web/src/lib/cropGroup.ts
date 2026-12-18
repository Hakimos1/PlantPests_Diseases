// Crop groups get their own colour (see .crop-* in index.css), so cards show
// at a glance what kind of crop a plant is.
export type CropGroup = "fruit" | "veg" | "cereal" | "other";

export function cropGroup(type?: string | null): CropGroup {
    if (!type) return "other";
    if (type === "fruit") return "fruit";
    if (type.includes("cereal")) return "cereal";
    if (type.includes("vegetable") || type === "legume") return "veg";
    return "other";
}
