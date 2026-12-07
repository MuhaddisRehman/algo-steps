import type { LessonLoader } from "../types";

/** Built lessons of this chapter, in course order. Each loads as its own chunk on first visit. */
export const LOADERS: Record<string, LessonLoader> = {
    "binary-heaps": () => import("../binary-heaps").then(module => module.binaryHeaps),
    "building-a-heap": () => import("../building-a-heap").then(module => module.buildingAHeap),
    "priority-queues": () => import("../priority-queues").then(module => module.priorityQueues),
    "top-k": () => import("../top-k").then(module => module.topK),
    "median-of-a-stream": () =>
        import("../median-of-a-stream").then(module => module.medianOfAStream),
    "heap-sort": () => import("../heap-sort").then(module => module.heapSort),
};
