import type { LessonLoader } from "../types";

/** Built lessons of this chapter, in course order. Each loads as its own chunk on first visit. */
export const LOADERS: Record<string, LessonLoader> = {
    "bits-and-masks": () => import("../bits-and-masks").then(module => module.bitsAndMasks),
    "bit-tricks": () => import("../bit-tricks").then(module => module.bitTricks),
    bitsets: () => import("../bitsets").then(module => module.bitsets),
};
