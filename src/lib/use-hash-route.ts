import { useEffect, useState } from "react";

/** Reads "#/lesson-id/3" style routes. */
export function useHashRoute(): string[] {
    const [hash, setHash] = useState(() => window.location.hash);

    useEffect(() => {
        const onChange = () => setHash(window.location.hash);
        window.addEventListener("hashchange", onChange);
        return () => window.removeEventListener("hashchange", onChange);
    }, []);

    return hash.replace(/^#\/?/, "").split("/").filter(Boolean);
}

export function navigate(path: string): void {
    window.location.hash = `#/${path}`;
}
