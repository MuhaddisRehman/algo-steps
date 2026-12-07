import type { ReactNode } from "react";

import { useRef } from "react";

import { project, toPoints } from "../../lib/iso";
import { useFittedView } from "../../lib/use-fitted-view";

type StageProps = { caption?: string; label: string; children: ReactNode };

const FLOOR_SPAN = 60;

/**
 * SVG canvas with the isometric floor grid and shared patterns. The camera is automatic: the
 * stage measures where the scene settles on each step and fits it to its own size.
 */
export function Stage({ caption, label, children }: StageProps) {
    const boxRef = useRef<HTMLDivElement>(null);
    const sceneRef = useRef<SVGGElement>(null);
    const measureRef = useRef<SVGSVGElement>(null);
    const fittedView = useFittedView({
        content: children,
        box: boxRef,
        scene: sceneRef,
        measure: measureRef,
    });
    const floorLines = [];
    for (let index = -FLOOR_SPAN; index <= FLOOR_SPAN; index += 1) {
        floorLines.push(
            [project(index, -FLOOR_SPAN, 0), project(index, FLOOR_SPAN, 0)],
            [project(-FLOOR_SPAN, index, 0), project(FLOOR_SPAN, index, 0)]
        );
    }

    return (
        <section className="panel stage fresh">
            <div className="stage-box" ref={boxRef}>
                {/* the floor grid sits under the vignette; the scene sits above it */}
                <svg
                    className="stage-grid"
                    viewBox={fittedView}
                    preserveAspectRatio="xMidYMid meet"
                    aria-hidden="true"
                >
                    {floorLines.map((line, index) => (
                        <polyline key={index} points={toPoints(line)} />
                    ))}
                </svg>
                <svg
                    className="stage-scene"
                    viewBox={fittedView}
                    preserveAspectRatio="xMidYMid meet"
                    role="img"
                    aria-label={label}
                >
                    <defs>
                        <StripePattern id="stripes-accent" base="var(--block-right)" />
                        <StripePattern id="stripes-good" base="var(--good)" />
                        <StripePattern id="stripes-dark" base="var(--block-left)" />
                    </defs>
                    {/* hidden until the first fit, so the scene never flashes at the origin */}
                    <g ref={sceneRef} visibility={fittedView ? undefined : "hidden"}>
                        {children}
                    </g>
                </svg>
                {/* the camera measures a copy of the scene here, with all motion turned off */}
                <svg className="stage-measure" ref={measureRef} aria-hidden="true" />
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
            <rect width={4.5} height={9} style={{ fill: "var(--block-stripe)", opacity: 0.92 }} />
        </pattern>
    );
}
