import type { ReactNode } from "react";

import { useAnimatedNumber } from "../../lib/use-animated-number";
import { faceTransform, project, toPoints } from "../../lib/iso";

export type BlockTone = "plain" | "hot" | "tint" | "good" | "dark" | "faded" | "ghost" | "strip";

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
    /** Milliseconds to wait before the block drops into place when it first appears. */
    enterDelay?: number;
    /** Skip the drop-in animation (for large static platforms). */
    isStatic?: boolean;
};

type ToneColours = { top: string; left: string; right: string; text: string; edge: string };

const EDGE = "var(--block-edge)";

const TONES: Record<BlockTone, ToneColours> = {
    plain: {
        top: "var(--block-top)",
        left: "var(--block-left)",
        right: "url(#stripes-accent)",
        text: "var(--block-text)",
        edge: EDGE,
    },
    hot: {
        top: "var(--accent)",
        left: "var(--block-left)",
        right: "url(#stripes-accent)",
        text: "#ffffff",
        edge: EDGE,
    },
    tint: {
        top: "var(--block-tint)",
        left: "var(--block-left)",
        right: "url(#stripes-accent)",
        text: "var(--block-text)",
        edge: EDGE,
    },
    good: {
        top: "var(--good)",
        left: "var(--block-left)",
        right: "url(#stripes-good)",
        text: "#0d2216",
        edge: EDGE,
    },
    dark: {
        top: "#44474f",
        left: "var(--block-left)",
        right: "url(#stripes-dark)",
        text: "var(--block-text-on-dark)",
        edge: EDGE,
    },
    faded: {
        top: "var(--block-faded-top)",
        left: "var(--block-faded-side)",
        right: "var(--block-faded-side)",
        text: "var(--block-faded-text)",
        edge: "var(--block-faded-edge)",
    },
    ghost: {
        top: "none",
        left: "none",
        right: "none",
        text: "var(--text-muted)",
        edge: "var(--text-muted)",
    },
    strip: {
        top: "url(#stripes-accent)",
        left: "var(--accent)",
        right: "var(--accent)",
        text: "#ffffff",
        edge: "none",
    },
};

/**
 * An isometric cuboid. Position changes animate with a CSS transform, size changes with a
 * tween, and a new block drops in from above.
 */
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
    enterDelay = 0,
    isStatic = false,
}: BlockProps) {
    const width = useAnimatedNumber(w);
    const depth = useAnimatedNumber(d);
    const height = useAnimatedNumber(h);
    const [originX, originY] = project(x, y, z);
    const colours = TONES[tone];
    const edge = {
        strokeWidth: 1.4,
        strokeLinejoin: "round" as const,
        strokeDasharray: tone === "ghost" ? "4 4" : undefined,
    };
    const paint = (fill: string) => ({
        fill,
        stroke: colours.edge,
        transition: "fill 0.35s, stroke 0.35s",
    });

    const top = [
        project(0, 0, height),
        project(width, 0, height),
        project(width, depth, height),
        project(0, depth, height),
    ];
    const left = [
        project(0, depth, 0),
        project(width, depth, 0),
        project(width, depth, height),
        project(0, depth, height),
    ];
    const right = [
        project(width, 0, 0),
        project(width, depth, 0),
        project(width, depth, height),
        project(width, 0, height),
    ];
    // a front-face label sits near the top of a tall face, where a block in front cannot hide it
    const labelAt =
        labelFace === "top"
            ? project(width / 2, depth / 2, height)
            : project(width / 2, depth, height - Math.min(height / 2, 0.45));

    return (
        <g
            className="iso-block"
            style={{ transform: `translate(${originX}px, ${originY}px)`, opacity }}
        >
            <g
                className={isStatic ? undefined : "iso-enter"}
                style={isStatic ? undefined : { animationDelay: `${enterDelay}ms` }}
            >
                <polygon points={toPoints(left)} {...edge} style={paint(colours.left)} />
                <polygon points={toPoints(right)} {...edge} style={paint(colours.right)} />
                <polygon points={toPoints(top)} {...edge} style={paint(colours.top)} />
                {label !== undefined ? (
                    <text
                        className="iso-label"
                        transform={faceTransform(labelFace, labelAt)}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={labelSize}
                        style={{
                            fill: labelFace === "left" ? "var(--block-text-on-dark)" : colours.text,
                            transition: "fill 0.35s",
                        }}
                    >
                        {label}
                    </text>
                ) : null}
            </g>
        </g>
    );
}
