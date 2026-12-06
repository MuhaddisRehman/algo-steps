import type { WorldPoint } from "../../lib/iso";
import { faceTransform, project } from "../../lib/iso";

type FloorTextProps = { at: WorldPoint; text: string; size?: number; isAccent?: boolean };

/** Text painted flat on the floor (or on any horizontal plane). */
export function FloorText({ at, text, size = 14, isAccent = false }: FloorTextProps) {
    return (
        <text
            className="iso-floor-text"
            transform={faceTransform("top", project(...at))}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={size}
            style={isAccent ? { fill: "var(--accent)", fontWeight: 700 } : undefined}
        >
            {text}
        </text>
    );
}
