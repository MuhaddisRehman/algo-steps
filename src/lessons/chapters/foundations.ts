import type { LessonLoader } from "../types";

/** Built lessons of this chapter, in course order. Each loads as its own chunk on first visit. */
export const LOADERS: Record<string, LessonLoader> = {
    "big-o": () => import("../big-o").then(module => module.bigO),
    memory: () => import("../memory").then(module => module.memory),
    recursion: () => import("../recursion").then(module => module.recursion),
    "divide-and-conquer": () =>
        import("../divide-and-conquer").then(module => module.divideAndConquer),
};
