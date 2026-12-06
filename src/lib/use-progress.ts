import { useCallback, useState } from "react";

import { readStorage, writeStorage } from "./safe-storage";

const STORAGE_KEY = "algo-steps.completed";

export function useProgress() {
    const [completed, setCompleted] = useState<string[]>(() => readStorage(STORAGE_KEY, []));

    const markComplete = useCallback((lessonId: string) => {
        setCompleted(previous => {
            if (previous.includes(lessonId)) return previous;
            const next = [...previous, lessonId];
            writeStorage(STORAGE_KEY, next);
            return next;
        });
    }, []);

    return { completed, markComplete };
}
