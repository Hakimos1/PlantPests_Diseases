import { plantImageSrc, showPlaceholderOnError } from "../../lib/plantImage";
import type { Plant } from "../../lib/plantsApi";
import "./PlantFan.css";

/** Small overlapping plant photos that fan out when the row around them is hovered or focused. */
export default function PlantFan({ plants }: { plants: Plant[] }) {
    return (
        <span className="plant-fan" aria-hidden="true">
            {plants.map((p) => (
                <span key={p.plant_id} className="plant-fan-item">
                    <img src={plantImageSrc(p)} alt="" loading="lazy" onError={showPlaceholderOnError} />
                </span>
            ))}
        </span>
    );
}
