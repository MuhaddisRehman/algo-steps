import type { WorldPoint } from "../../lib/iso";
import { project } from "../../lib/iso";

type FloorEdgeProps = { from: WorldPoint; to: WorldPoint; isActive?: boolean };

export function FloorEdge({ from, to, isActive = false }: FloorEdgeProps) {
    const [x1, y1] = project(...from);
    const [x2, y2] = project(...to);
    return (
        <line
            className={`iso-edge${isActive ? " is-active" : ""}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            strokeLinecap="round"
        />
    );
}
