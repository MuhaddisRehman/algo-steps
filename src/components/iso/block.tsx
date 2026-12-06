import type { ReactNode } from "react";

import { faceTransform, project, toPoints } from "../../lib/iso";

export type BlockTone = "plain" | "hot" | "good" | "dark" | "ghost";

type BlockProps = {
    x: number;
    y: number;
    z?: number;
    w?: number;
    d?: number;
    h?: number;
    tone?: BlockTone;
    opacity?: number;
    label?: ReactNode;
    labelFace?: "top" | "left";
    labelSize?: number;
};

const TONES: Record<BlockTone, { top: string; left: string; right: string; text: string }> = {
    plain: {
        top: "var(--block-top)",
        left: "var(--block-left)",
        right: "url(#stripes-accent)",
        text: "var(--block-text)",
    },
    hot: {
        top: "var(--accent)",
        left: "var(--block-left)",
        right: "url(#stripes-accent)",
        text: "#ffffff",
    },
    good: {
        top: "var(--good)",
        left: "var(--block-left)",
        right: "url(#stripes-good)",
        text: "#0d2216",
    },
    dark: {
        top: "#44474f",
        left: "var(--block-left)",
        right: "url(#stripes-dark)",
        text: "var(--block-text-on-dark)",
    },
    ghost: { top: "none", left: "none", right: "none", text: "var(--text-muted)" },
};

/** An isometric cuboid. Moving x/y/z animates through a CSS transform. */
export function Block({
    x,
    y,
    z = 0,
    w = 1,
    d = 1,
    h = 1,
    tone = "plain",
    opacity = 1,
    label,
    labelFace = "top",
    labelSize = 18,
}: BlockProps) {
    const [originX, originY] = project(x, y, z);
    const corner = (dx: number, dy: number, dz: number) => project(dx, dy, dz);
    const colours = TONES[tone];
    const isGhost = tone === "ghost";
    const edge = {
        stroke: isGhost ? "var(--text-muted)" : "var(--block-edge)",
        strokeWidth: 1.4,
        strokeLinejoin: "round" as const,
        strokeDasharray: isGhost ? "4 4" : undefined,
    };

    const top = [corner(0, 0, h), corner(w, 0, h), corner(w, d, h), corner(0, d, h)];
    const left = [corner(0, d, 0), corner(w, d, 0), corner(w, d, h), corner(0, d, h)];
    const right = [corner(w, 0, 0), corner(w, d, 0), corner(w, d, h), corner(w, 0, h)];
    const labelAt = labelFace === "top" ? corner(w / 2, d / 2, h) : corner(w / 2, d, h / 2);

    return (
        <g
            className="iso-block"
            style={{ transform: `translate(${originX}px, ${originY}px)`, opacity }}
        >
            <polygon points={toPoints(left)} style={{ fill: colours.left }} {...edge} />
            <polygon points={toPoints(right)} style={{ fill: colours.right }} {...edge} />
            <polygon points={toPoints(top)} style={{ fill: colours.top }} {...edge} />
            {label !== undefined ? (
                <text
                    className="iso-label"
                    transform={faceTransform(labelFace, labelAt)}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={labelSize}
                    style={{
                        fill: labelFace === "left" ? "var(--block-text-on-dark)" : colours.text,
                    }}
                >
                    {label}
                </text>
            ) : null}
        </g>
    );
}
