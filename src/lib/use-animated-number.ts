import { useEffect, useRef, useState } from "react";

const DEFAULT_DURATION_MS = 450;

function easeOutCubic(progress: number): number {
    return 1 - (1 - progress) ** 3;
}

/** Smoothly follows `target`, so a size change animates instead of jumping. */
export function useAnimatedNumber(target: number, duration = DEFAULT_DURATION_MS): number {
    const [value, setValue] = useState(target);
    const valueRef = useRef(target);

    useEffect(() => {
        const start = valueRef.current;
        if (start === target) return undefined;
        const startedAt = performance.now();
        let frameId = 0;
        const tick = (now: number) => {
            const progress = Math.min(1, (now - startedAt) / duration);
            const next = start + (target - start) * easeOutCubic(progress);
            valueRef.current = next;
            setValue(next);
            if (progress < 1) frameId = requestAnimationFrame(tick);
        };
        frameId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frameId);
    }, [target, duration]);

    return value;
}
