import type { LessonLoader } from "../types";

/** Built lessons of this chapter, in course order. Each loads as its own chunk on first visit. */
export const LOADERS: Record<string, LessonLoader> = {
    stacks: () => import("../stacks").then(module => module.stacks),
    "balanced-brackets": () =>
        import("../balanced-brackets").then(module => module.balancedBrackets),
    queues: () => import("../queues").then(module => module.queues),
    "circular-buffer": () => import("../circular-buffer").then(module => module.circularBuffer),
    deques: () => import("../deques").then(module => module.deques),
    "monotonic-stack": () => import("../monotonic-stack").then(module => module.monotonicStack),
    "monotonic-queue": () => import("../monotonic-queue").then(module => module.monotonicQueue),
};
