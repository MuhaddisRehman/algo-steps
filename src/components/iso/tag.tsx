import type { WorldPoint } from "../../lib/iso";
import { project } from "../../lib/iso";

type TagProps = {
    at: WorldPoint;
    text: string;
    offset?: [number, number];
    isAccent?: boolean;
};

const CHAR_WIDTH = 7.6;

/** A flat label pinned to a world point by a short leader line. Moving `at` glides the tag. */
export function Tag({ at, text, offset = [40, -40], isAccent = false }: TagProps) {
    const [anchorX, anchorY] = project(...at);
    const width = Math.max(36, text.length * CHAR_WIDTH + 20);
    const [boxX, boxY] = offset;

    return (
        <g
            className={`iso-tag${isAccent ? " is-accent" : ""}`}
            style={{ transform: `translate(${anchorX}px, ${anchorY}px)` }}
        >
            <g className="iso-tag-body">
                <line
                    x1={0}
                    y1={0}
                    x2={boxX}
                    y2={boxY}
                    style={{ stroke: isAccent ? "var(--accent)" : "var(--text-muted)" }}
                    strokeWidth={1.5}
                />
                <circle
                    r={4}
                    style={{
                        fill: isAccent ? "var(--accent)" : "var(--panel-raised)",
                        stroke: "var(--block-edge)",
                    }}
                />
                <rect x={boxX - width / 2} y={boxY - 14} width={width} height={28} rx={6} />
                <text x={boxX} y={boxY} textAnchor="middle" dominantBaseline="central">
                    {text}
                </text>
            </g>
        </g>
    );
}
