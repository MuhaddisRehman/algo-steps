import type { WorldPoint } from "../../lib/iso";
import { project } from "../../lib/iso";

type TagProps = {
    at: WorldPoint;
    text: string;
    offset?: [number, number];
    isAccent?: boolean;
};

const CHAR_WIDTH = 7.6;

/** A flat speech-bubble label pinned to a world point by a short leader line. */
export function Tag({ at, text, offset = [40, -40], isAccent = false }: TagProps) {
    const [anchorX, anchorY] = project(...at);
    const width = Math.max(36, text.length * CHAR_WIDTH + 20);
    const boxX = anchorX + offset[0];
    const boxY = anchorY + offset[1];

    return (
        <g
            className={`iso-tag${isAccent ? " is-accent" : ""}`}
            style={{ transition: "transform 0.45s" }}
        >
            <line
                x1={anchorX}
                y1={anchorY}
                x2={boxX}
                y2={boxY}
                stroke={isAccent ? "var(--accent)" : "var(--text-muted)"}
                strokeWidth={1.5}
            />
            <circle
                cx={anchorX}
                cy={anchorY}
                r={4}
                style={{ fill: isAccent ? "var(--accent)" : "var(--panel-raised)" }}
                stroke="var(--block-edge)"
            />
            <rect x={boxX - width / 2} y={boxY - 14} width={width} height={28} rx={6} />
            <text x={boxX} y={boxY} textAnchor="middle" dominantBaseline="central">
                {text}
            </text>
        </g>
    );
}
