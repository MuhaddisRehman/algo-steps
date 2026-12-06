import { useCallback, useState } from "react";

import { readStorage, writeStorage } from "./safe-storage";

const STORAGE_KEY = "algo-steps.recent";
const MAX_RECENT = 3;

export function useRecentLessons() {
    const [recent, setRecent] = useState<string[]>(() => readStorage(STORAGE_KEY, []));

    const remember = useCallback((lessonId: string) => {
        setRecent(previous => {
            if (previous[0] === lessonId) return previous;
            const next = [lessonId, ...previous.filter(id => id !== lessonId)].slice(0, MAX_RECENT);
            writeStorage(STORAGE_KEY, next);
            return next;
        });
    }, []);

    return { recent, remember };
}
