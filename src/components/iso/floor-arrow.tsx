import type { WorldPoint } from "../../lib/iso";

import { project } from "../../lib/iso";

type FloorArrowProps = { from: WorldPoint; to: WorldPoint; isActive?: boolean; isFaded?: boolean };

const HEAD = 9;

/** A pointer drawn on the floor: a line with an arrowhead at `to`. */
export function FloorArrow({ from, to, isActive = false, isFaded = false }: FloorArrowProps) {
    const [x1, y1] = project(...from);
    const [x2, y2] = project(...to);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const left = [x2 - HEAD * Math.cos(angle - 0.45), y2 - HEAD * Math.sin(angle - 0.45)];
    const right = [x2 - HEAD * Math.cos(angle + 0.45), y2 - HEAD * Math.sin(angle + 0.45)];
    const colour = isActive ? "var(--accent)" : "var(--text-muted)";
    return (
        <g className="iso-arrow" style={{ opacity: isFaded ? 0.25 : 1 }}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} style={{ stroke: colour }} strokeWidth={2.5} />
            <polygon
                points={`${x2},${y2} ${left[0]},${left[1]} ${right[0]},${right[1]}`}
                style={{ fill: colour }}
            />
        </g>
    );
}
