import type { Face, WorldPoint } from "../../lib/iso";
import { faceTransform, project } from "../../lib/iso";

type FloorTextProps = {
    at: WorldPoint;
    text: string;
    size?: number;
    isAccent?: boolean;
    /** Plane the text lies on: the floor ("top") or a block's front face ("left"). */
    face?: Face;
    tone?: "muted" | "light";
};

/** Text painted flat on a plane of the isometric world. */
export function FloorText({
    at,
    text,
    size = 14,
    isAccent = false,
    face = "top",
    tone = "muted",
}: FloorTextProps) {
    let fill = tone === "light" ? "var(--block-text-on-dark)" : undefined;
    if (isAccent) fill = "var(--accent)";
    return (
        <text
            className="iso-floor-text"
            transform={faceTransform(face, project(...at))}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={size}
            style={fill ? { fill, fontWeight: isAccent ? 700 : 600 } : undefined}
        >
            {text}
        </text>
    );
}
