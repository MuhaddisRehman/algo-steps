import { useMemo, useState } from "react";

import type { AnyLesson } from "../lessons/types";

export type Page = "learn" | "practice" | "cheatsheet" | "progress";

const TABS: { page: Page; label: string; href: string }[] = [
    { page: "learn", label: "Learn", href: "#/" },
    { page: "practice", label: "Practice", href: "#/practice" },
    { page: "cheatsheet", label: "Cheatsheet", href: "#/cheatsheet" },
    { page: "progress", label: "Progress", href: "#/progress" },
];

type TopBarProps = {
    page: Page;
    lessons: AnyLesson[];
    theme: "dark" | "light";
    onToggleTheme: () => void;
};

export function TopBar({ page, lessons, theme, onToggleTheme }: TopBarProps) {
    const [query, setQuery] = useState("");
    const matches = useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (!needle) return [];
        return lessons.filter(lesson =>
            `${lesson.title} ${lesson.summary}`.toLowerCase().includes(needle)
        );
    }, [query, lessons]);

    return (
        <header className="top-bar">
            <a className="brand" href="#/">
                <img src="/favicon.svg" width={22} height={22} alt="" />
                <span className="brand-text">
                    Algo<span className="brand-badge">Steps</span>
                </span>
            </a>
            <nav className="top-tabs" aria-label="Sections">
                {TABS.map(tab => (
                    <a
                        key={tab.page}
                        className="top-tab"
                        href={tab.href}
                        aria-current={page === tab.page ? "page" : undefined}
                    >
                        {tab.label}
                    </a>
                ))}
            </nav>
            <div className="top-bar-right">
                <div className="search">
                    <input
                        type="search"
                        placeholder="Search lessons…"
                        aria-label="Search lessons"
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                        onKeyDown={event => {
                            if (event.key === "Escape") setQuery("");
                        }}
                    />
                    {matches.length > 0 ? (
                        <div className="search-results">
                            {matches.map(lesson => (
                                <a
                                    key={lesson.id}
                                    href={`#/${lesson.id}/1`}
                                    onClick={() => setQuery("")}
                                >
                                    {lesson.title}
                                    <small>{lesson.summary}</small>
                                </a>
                            ))}
                        </div>
                    ) : null}
                </div>
                <button
                    className="icon-button"
                    onClick={onToggleTheme}
                    aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
                    title="Toggle theme"
                >
                    {theme === "dark" ? "☀" : "☾"}
                </button>
            </div>
        </header>
    );
}
