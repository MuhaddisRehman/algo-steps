import type { CourseLesson } from "../lessons";

import { useLanguage } from "../lib/use-language";
import { LessonThumbnail } from "./lesson-thumbnail";

export function LessonHeader({ lesson }: { lesson: CourseLesson }) {
    const { t } = useLanguage();
    return (
        <header className="lesson-head fresh">
            <h1>{lesson.title}</h1>
            <nav className="trail" aria-label={lesson.chapter.title}>
                <ol className="trail-text">
                    <li className="trail-chapter">
                        <span className="trail-number">{lesson.chapter.number}</span>
                        {lesson.chapter.title}
                    </li>
                    <li className="trail-lesson eyebrow">
                        {t("lessonOf", { index: lesson.number, total: lesson.chapterSize })}
                    </li>
                </ol>
                <LessonThumbnail />
            </nav>
        </header>
    );
}
