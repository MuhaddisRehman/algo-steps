import { useEffect, useState } from "react";

import { readStorage, writeStorage } from "./safe-storage";

export type Theme = "dark" | "light";
const STORAGE_KEY = "algo-steps.theme";

export function useTheme() {
    const [theme, setTheme] = useState<Theme>(() => readStorage<Theme>(STORAGE_KEY, "dark"));

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        writeStorage(STORAGE_KEY, theme);
    }, [theme]);

    const toggleTheme = () => setTheme(current => (current === "dark" ? "light" : "dark"));
    return { theme, toggleTheme };
}
