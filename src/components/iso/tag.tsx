import type { WorldPoint } from "../../lib/iso";
import { project } from "../../lib/iso";

type TagProps = {
    at: WorldPoint;
    text: string;
    offset?: [number, number];
    isAccent?: boolean;
};

const CHAR_WIDTH = 8.4;

/** A flat label pinned to a world point by a short leader line. Moving `at` glides the tag. */
export function Tag({ at, text, offset = [40, -40], isAccent = false }: TagProps) {
    const [anchorX, anchorY] = project(...at);
    const width = Math.max(36, text.length * CHAR_WIDTH + 26);
    const [boxX, boxY] = offset;

    return (
        <g
            className={`iso-tag${isAccent ? " is-accent" : ""}`}
            style={{ transform: `translate(${anchorX}px, ${anchorY}px)` }}
        >
            <g className="iso-tag-body">
                <line className="iso-tag-lead" x1={0} y1={0} x2={boxX} y2={boxY} />
                <circle className="iso-tag-dot" r={4} />
                <rect x={boxX - width / 2} y={boxY - 16} width={width} height={32} rx={7} />
                <text x={boxX} y={boxY} textAnchor="middle" dominantBaseline="central">
                    {text}
                </text>
            </g>
        </g>
    );
}
