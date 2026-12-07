import type { LessonLoader } from "../types";

/** Built lessons of this chapter, in course order. Each loads as its own chunk on first visit. */
export const LOADERS: Record<string, LessonLoader> = {
    "interval-scheduling": () =>
        import("../interval-scheduling").then(module => module.intervalScheduling),
    "huffman-coding": () => import("../huffman-coding").then(module => module.huffmanCoding),
    "when-greedy-fails": () =>
        import("../when-greedy-fails").then(module => module.whenGreedyFails),
};
