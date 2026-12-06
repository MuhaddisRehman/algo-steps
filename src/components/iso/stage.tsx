import type { ReactNode } from "react";

import { project, toPoints } from "../../lib/iso";

type StageProps = { view: string; caption?: string; label: string; children: ReactNode };

const FLOOR_SPAN = 60;

/** SVG canvas with the isometric floor grid and shared patterns. */
export function Stage({ view, caption, label, children }: StageProps) {
    const floorLines = [];
    for (let index = -FLOOR_SPAN; index <= FLOOR_SPAN; index += 1) {
        floorLines.push(
            [project(index, -FLOOR_SPAN, 0), project(index, FLOOR_SPAN, 0)],
            [project(-FLOOR_SPAN, index, 0), project(FLOOR_SPAN, index, 0)]
        );
    }

    return (
        <section className="panel stage fresh">
            <div className="stage-box">
                {/* the floor grid sits under the vignette; the scene sits above it */}
                <svg
                    className="stage-grid"
                    viewBox={view}
                    preserveAspectRatio="xMidYMid meet"
                    aria-hidden="true"
                >
                    {floorLines.map((line, index) => (
                        <polyline key={index} points={toPoints(line)} />
                    ))}
                </svg>
                <svg
                    className="stage-scene"
                    viewBox={view}
                    preserveAspectRatio="xMidYMid meet"
                    role="img"
                    aria-label={label}
                >
                    <defs>
                        <StripePattern id="stripes-accent" base="var(--block-right)" />
                        <StripePattern id="stripes-good" base="var(--good)" />
                        <StripePattern id="stripes-dark" base="var(--block-left)" />
                    </defs>
                    {children}
                </svg>
            </div>
            {caption ? <div className="stage-caption">{caption}</div> : null}
        </section>
    );
}

function StripePattern({ id, base }: { id: string; base: string }) {
    return (
        <pattern
            id={id}
            patternUnits="userSpaceOnUse"
            width={9}
            height={9}
            patternTransform="rotate(-35)"
        >
            <rect width={9} height={9} style={{ fill: base }} />
            <rect width={3.5} height={9} style={{ fill: "var(--block-stripe)", opacity: 0.55 }} />
        </pattern>
    );
}
