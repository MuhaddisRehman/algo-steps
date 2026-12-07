import type { AnyLesson } from "../lessons/types";

import { useEffect, useState } from "react";

import { loadAllLessons } from "../lessons";

const NONE = new Map<string, AnyLesson>();

/**
 * Starts loading every lesson module, for the finder's step title search. Returns the lessons
 * keyed by id: empty at first, then all of them once they are in.
 */
export function useLoadedLessons(): Map<string, AnyLesson> {
    const [lessons, setLessons] = useState(NONE);

    useEffect(() => {
        let isActive = true;
        loadAllLessons()
            .then(loaded => {
                if (isActive) setLessons(loaded);
            })
            .catch(() => undefined);
        return () => {
            isActive = false;
        };
    }, []);

    return lessons;
}
