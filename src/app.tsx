import { useCallback, useEffect, useRef, useState } from "react";

import type { ToastState } from "./components/toast";

import { Toast } from "./components/toast";
import { useTheme } from "./lib/use-theme";
import { Finder } from "./components/finder";
import { TopBar } from "./components/top-bar";
import { useProgress } from "./lib/use-progress";
import { useHashRoute } from "./lib/use-hash-route";
import { LessonPage } from "./pages/lesson-page";
import { findLesson, nextLessonAfter } from "./lessons";
import { CourseSidebar } from "./components/course-sidebar";
import { useRecentLessons } from "./lib/use-recent-lessons";
import { ComingSoonLesson } from "./pages/coming-soon-lesson";
import { LanguageContext, useLanguageState } from "./lib/use-language";

const TOAST_MS = 2500;

export function App() {
    const [first, second] = useHashRoute();
    const { theme, toggleTheme } = useTheme();
    const { completed, markComplete } = useProgress();
    const { recent, remember } = useRecentLessons();
    const languageState = useLanguageState();
    const [isFinderOpen, setIsFinderOpen] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [toast, setToast] = useState<ToastState>({ message: "", serial: 0, isOn: false });
    const toastTimer = useRef<number>(undefined);

    const lesson = findLesson(first);
    const nextLesson = nextLessonAfter(lesson.id);
    const stepIndex = Math.max(0, Number(second ?? 1) - 1) || 0;

    // the sidebar is a drawer on narrow screens; close it after picking a lesson
    useEffect(() => setIsSidebarOpen(false), [lesson.id]);

    useEffect(() => {
        document.title = `${lesson.title} · AlgoSteps`;
    }, [lesson.title]);

    useEffect(() => remember(lesson.id, stepIndex), [lesson.id, stepIndex, remember]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
                event.preventDefault();
                setIsFinderOpen(open => !open);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    const showToast = useCallback((message: string) => {
        // serial counts repeat calls while the toast is still showing
        setToast(previous => ({
            message,
            serial: previous.isOn ? previous.serial + 1 : 1,
            isOn: true,
        }));
        window.clearTimeout(toastTimer.current);
        toastTimer.current = window.setTimeout(
            () => setToast(previous => ({ ...previous, isOn: false })),
            TOAST_MS
        );
    }, []);

    return (
        <LanguageContext.Provider value={languageState}>
            <div className={`app${isSidebarOpen ? " is-menu-open" : ""}`}>
                <TopBar
                    theme={theme}
                    isSidebarOpen={isSidebarOpen}
                    onToggleTheme={toggleTheme}
                    onToggleSidebar={() => setIsSidebarOpen(open => !open)}
                    onOpenFinder={() => setIsFinderOpen(true)}
                    onToast={showToast}
                />
                <div className="workspace">
                    <CourseSidebar
                        key={`chapter-${lesson.chapterId}`}
                        currentLessonId={lesson.id}
                        completed={completed}
                    />
                    {lesson.module ? (
                        <LessonPage
                            key={`lesson-${lesson.id}`}
                            lesson={lesson}
                            module={lesson.module}
                            stepIndex={stepIndex}
                            nextLesson={nextLesson}
                            completed={completed}
                            onComplete={markComplete}
                        />
                    ) : (
                        <ComingSoonLesson
                            key={`soon-${lesson.id}`}
                            lesson={lesson}
                            nextLesson={nextLesson}
                            completed={completed}
                        />
                    )}
                </div>
                <div className="scrim" onClick={() => setIsSidebarOpen(false)} />
                <Toast toast={toast} />
                {isFinderOpen ? (
                    <Finder
                        recent={recent}
                        currentLessonId={lesson.id}
                        completed={completed}
                        onClose={() => setIsFinderOpen(false)}
                    />
                ) : null}
            </div>
        </LanguageContext.Provider>
    );
}
