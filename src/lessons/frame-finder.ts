/**
 * Picks tour frames by what they show instead of by counting, so a step keeps pointing at the
 * right frame when the input or makeFrames changes. Throws when no frame matches, which fails
 * the page load straight away instead of quietly showing the wrong frame.
 */
export function frameFinder<Frame>(frames: Frame[], lessonId: string) {
    return (predicate: (frame: Frame) => boolean): number => {
        const index = frames.findIndex(predicate);
        if (index === -1) throw new Error(`${lessonId}: no tour frame matches ${predicate}`);
        return index;
    };
}
