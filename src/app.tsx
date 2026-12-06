import { useTheme } from "./lib/use-theme";
import { LESSONS } from "./lessons/index";
import { CHAPTERS } from "./lessons/chapters";
import { useProgress } from "./lib/use-progress";
import { useHashRoute } from "./lib/use-hash-route";
import { TopBar } from "./components/top-bar";
import { CourseSidebar } from "./components/course-sidebar";
import { LessonPage } from "./pages/lesson-page";
import { CheatsheetPage } from "./pages/cheatsheet-page";
import { PracticePage } from "./pages/practice-page";
import { ProgressPage } from "./pages/progress-page";
import type { Page } from "./components/top-bar";

export function App() {
    const [first, second] = useHashRoute();
    const { theme, toggleTheme } = useTheme();
    const { completed, markComplete } = useProgress();

    const PAGES: Page[] = ["practice", "cheatsheet", "progress"];
    const page: Page = PAGES.find(item => item === first) ?? "learn";
    const lesson = LESSONS.find(item => item.id === first) ?? LESSONS[0];
    const stepIndex = Math.max(0, Number(second ?? 1) - 1) || 0;
    const chapter = CHAPTERS.find(item => item.id === lesson.chapterId) ?? CHAPTERS[0];
    const chapterLessons = LESSONS.filter(item => item.chapterId === lesson.chapterId);
    const nextLesson = LESSONS[LESSONS.indexOf(lesson) + 1];

    return (
        <div className="app">
            <TopBar page={page} lessons={LESSONS} theme={theme} onToggleTheme={toggleTheme} />
            <div className="layout">
                {page === "cheatsheet" ? (
                    <CheatsheetPage chapters={CHAPTERS} lessons={LESSONS} />
                ) : null}
                {page === "practice" ? (
                    <PracticePage chapters={CHAPTERS} lessons={LESSONS} onComplete={markComplete} />
                ) : null}
                {page === "progress" ? (
                    <ProgressPage chapters={CHAPTERS} lessons={LESSONS} completed={completed} />
                ) : null}
                {page === "learn" ? (
                    <>
                        <CourseSidebar
                            chapters={CHAPTERS}
                            lessons={LESSONS}
                            currentLessonId={lesson.id}
                            completed={completed}
                        />
                        <LessonPage
                            key={lesson.id}
                            lesson={lesson}
                            chapter={chapter}
                            lessonNumber={chapterLessons.indexOf(lesson) + 1}
                            chapterSize={chapterLessons.length}
                            stepIndex={stepIndex}
                            nextLesson={nextLesson}
                            onComplete={markComplete}
                        />
                    </>
                ) : null}
            </div>
        </div>
    );
}
