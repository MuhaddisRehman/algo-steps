import type { ReactNode, RefObject } from "react";

import { useRef, useState, useLayoutEffect } from "react";

/** Share of the stage's width or height the drawn scene may fill. */
const FILL = 0.72;
/** Most screen pixels per SVG unit, so a small scene does not blow its tags and text up. */
const MAX_SCALE = 2;
const DURATION_MS = 600;
/** Ignore bounding-box changes smaller than this, in SVG units, so the camera does not twitch. */
const SETTLE = 2;

export type ViewBox = [number, number, number, number];

/** Frame for a step with nothing drawn yet, such as an empty heap: the floor around the origin. */
const EMPTY_SCENE: ViewBox = [-160, -100, 320, 200];

function easeOutCubic(progress: number): number {
    return 1 - (1 - progress) ** 3;
}

function prefersReducedMotion(): boolean {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Grow the scene's box to the stage's aspect ratio, centred, so the scene fills the stage. */
function fit(scene: ViewBox, stageWidth: number, stageHeight: number): ViewBox {
    const [x, y, width, height] = scene;
    const aspect = stageWidth / stageHeight;
    const fittedWidth = Math.max(
        width / FILL,
        (height / FILL) * aspect,
        stageWidth / MAX_SCALE
    );
    const fittedHeight = fittedWidth / aspect;
    const centreX = x + width / 2;
    const centreY = y + height / 2;
    return [centreX - fittedWidth / 2, centreY - fittedHeight / 2, fittedWidth, fittedHeight];
}

/**
 * Bounding box of the scene once every block has landed: a copy of the scene is measured in a
 * hidden SVG whose CSS turns animations and transitions off.
 */
function measureSettled(scene: SVGGElement, measure: SVGSVGElement): ViewBox {
    const copy = scene.cloneNode(true) as SVGGElement;
    measure.appendChild(copy);
    const box = copy.getBBox();
    copy.remove();
    if (box.width === 0 || box.height === 0) return EMPTY_SCENE;
    return [box.x, box.y, box.width, box.height];
}

function isSameBox(left: ViewBox | null, right: ViewBox | null): boolean {
    if (!left || !right) return left === right;
    return left.every((value, index) => Math.abs(value - right[index]) < SETTLE);
}

type StageParts = {
    /** The scene's children: a new value means a new step to measure. */
    content: ReactNode;
    box: RefObject<HTMLElement | null>;
    scene: RefObject<SVGGElement | null>;
    measure: RefObject<SVGSVGElement | null>;
};

/**
 * Camera for the stage: after each render it measures where the scene will settle, fits that
 * to the stage's size and eases there, so every step fills the stage like the original.
 */
export function useFittedView({ content, box, scene, measure }: StageParts): string | undefined {
    const [stageSize, setStageSize] = useState<[number, number]>([0, 0]);
    const [sceneBox, setSceneBox] = useState<ViewBox | null>(null);
    const [shown, setShown] = useState<ViewBox | null>(null);
    const shownRef = useRef<ViewBox | null>(null);
    const lastSizeRef = useRef<[number, number]>([0, 0]);

    useLayoutEffect(() => {
        const element = box.current;
        if (!element) return undefined;
        const rect = element.getBoundingClientRect();
        setStageSize([rect.width, rect.height]);
        const observer = new ResizeObserver(([entry]) => {
            const { width, height } = entry.contentRect;
            setStageSize([width, height]);
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, [box]);

    useLayoutEffect(() => {
        if (!scene.current || !measure.current) return;
        const measured = measureSettled(scene.current, measure.current);
        setSceneBox(previous => (isSameBox(previous, measured) ? previous : measured));
    }, [content, scene, measure]);

    const [stageWidth, stageHeight] = stageSize;

    useLayoutEffect(() => {
        if (!sceneBox || stageWidth <= 0 || stageHeight <= 0) return undefined;
        const target = fit(sceneBox, stageWidth, stageHeight);
        const start = shownRef.current;
        const [lastWidth, lastHeight] = lastSizeRef.current;
        const hasResized = lastWidth !== stageWidth || lastHeight !== stageHeight;
        lastSizeRef.current = [stageWidth, stageHeight];

        if (!start || hasResized || prefersReducedMotion()) {
            shownRef.current = target;
            setShown(target);
            return undefined;
        }

        const startedAt = performance.now();
        let frameId = 0;
        const tick = (now: number) => {
            const progress = Math.min(1, (now - startedAt) / DURATION_MS);
            const eased = easeOutCubic(progress);
            const next = start.map(
                (value, index) => value + (target[index] - value) * eased
            ) as ViewBox;
            shownRef.current = next;
            setShown(next);
            if (progress < 1) frameId = requestAnimationFrame(tick);
        };
        frameId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frameId);
    }, [sceneBox, stageWidth, stageHeight]);

    return shown?.map(value => value.toFixed(2)).join(" ");
}
