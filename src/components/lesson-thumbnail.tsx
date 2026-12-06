import type { Point } from "../lib/iso";

import { project, toPoints } from "../lib/iso";

type LessonThumbnailProps = {
    /** Lessons in the chapter: one step each. */
    count: number;
    /** Position of this lesson, starting at 0. */
    current: number;
    /** Which lessons are finished, by position. */
    done: boolean[];
};

const STEP_WIDTH = 0.78;
const STEP_DEPTH = 1.15;
const BASE_HEIGHT = 0.3;
const STEP_RISE = 0.3;
const PADDING = 3;

type Step = { index: number; top: Point[]; front: Point[]; side: Point[] };

/** Lesson 1 is the low step at the front; each later lesson is one step higher behind it. */
function buildSteps(count: number): Step[] {
    const steps: Step[] = [];
    for (let index = count - 1; index >= 0; index -= 1) {
        // steps run back along y: lesson 1 nearest (front-left), later lessons up and to the right
        const y = (count - 1 - index) * STEP_WIDTH;
        const height = BASE_HEIGHT + index * STEP_RISE;
        const [x0, x1, y0, y1] = [0, STEP_DEPTH, y, y + STEP_WIDTH];
        steps.push({
            index,
            top: [
                project(x0, y0, height),
                project(x1, y0, height),
                project(x1, y1, height),
                project(x0, y1, height),
            ],
            front: [
                project(x0, y1, height),
                project(x1, y1, height),
                project(x1, y1, 0),
                project(x0, y1, 0),
            ],
            side: [
                project(x1, y0, height),
                project(x1, y1, height),
                project(x1, y1, 0),
                project(x1, y0, 0),
            ],
        });
    }
    // built from the back (tallest) to the front, so nearer steps are drawn over farther ones
    return steps;
}

function viewBoxFor(steps: Step[]): string {
    const points = steps.flatMap(step => [...step.top, ...step.front, ...step.side]);
    const xs = points.map(point => point[0]);
    const ys = points.map(point => point[1]);
    const minX = Math.min(...xs) - PADDING;
    const minY = Math.min(...ys) - PADDING;
    const width = Math.max(...xs) - minX + PADDING;
    const height = Math.max(...ys) - minY + PADDING;
    return `${minX.toFixed(1)} ${minY.toFixed(1)} ${width.toFixed(1)} ${height.toFixed(1)}`;
}

const centre = (points: Point[]): Point => [
    points.reduce((sum, point) => sum + point[0], 0) / points.length,
    points.reduce((sum, point) => sum + point[1], 0) / points.length,
];

/** A small staircase beside the chapter name: one step per lesson, this lesson in coral. */
export function LessonThumbnail({ count, current, done }: LessonThumbnailProps) {
    const steps = buildSteps(Math.max(count, 1));
    const currentStep = steps.find(step => step.index === current);
    const marker = currentStep ? centre(currentStep.top) : undefined;

    return (
        <svg className="lesson-thumb" viewBox={viewBoxFor(steps)} aria-hidden="true">
            <defs>
                <pattern
                    id="thumb-hatch"
                    patternUnits="userSpaceOnUse"
                    width={5}
                    height={5}
                    patternTransform="rotate(-35)"
                >
                    <rect width={5} height={5} className="thumb-blush" />
                    <rect width={2.4} height={5} className="thumb-coral" />
                </pattern>
            </defs>
            {steps.map(step => {
                let className = "thumb-step";
                if (step.index === current) className += " is-current";
                else if (done[step.index]) className += " is-done";
                return (
                    <g key={step.index} className={className}>
                        <polygon className="thumb-riser" points={toPoints(step.front)} />
                        <polygon points={toPoints(step.side)} fill="url(#thumb-hatch)" />
                        <polygon className="thumb-tread" points={toPoints(step.top)} />
                    </g>
                );
            })}
            {marker ? (
                <circle className="thumb-marker" cx={marker[0]} cy={marker[1]} r={4.4} />
            ) : null}
        </svg>
    );
}
