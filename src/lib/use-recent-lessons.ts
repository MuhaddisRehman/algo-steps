import { useCallback, useState } from "react";

import { readStorage, writeStorage } from "./safe-storage";

export type RecentLesson = { lessonId: string; step: number };

const STORAGE_KEY = "algo-steps.recent";
/** One more than the finder shows, because it hides the lesson that is open. */
const MAX_RECENT = 4;

function load(): RecentLesson[] {
    const stored = readStorage<unknown[]>(STORAGE_KEY, []);
    // older versions stored plain lesson ids
    return stored.map(item =>
        typeof item === "string" ? { lessonId: item, step: 0 } : (item as RecentLesson)
    );
}

export function useRecentLessons() {
    const [recent, setRecent] = useState<RecentLesson[]>(load);

    const remember = useCallback((lessonId: string, step: number) => {
        setRecent(previous => {
            if (previous[0]?.lessonId === lessonId && previous[0].step === step) return previous;
            const next = [
                { lessonId, step },
                ...previous.filter(item => item.lessonId !== lessonId),
            ].slice(0, MAX_RECENT);
            writeStorage(STORAGE_KEY, next);
            return next;
        });
    }, []);

    return { recent, remember };
}
