import type { CourseLesson } from "../lessons";

import { COURSE } from "../lessons";

import { useLanguage } from "../lib/use-language";
import { LessonThumbnail } from "./lesson-thumbnail";

type LessonHeaderProps = { lesson: CourseLesson; completed: string[] };

export function LessonHeader({ lesson, completed }: LessonHeaderProps) {
    const { t } = useLanguage();
    const siblings = COURSE.filter(item => item.chapterId === lesson.chapterId);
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
                <LessonThumbnail
                    count={siblings.length}
                    current={lesson.number - 1}
                    done={siblings.map(item => completed.includes(item.id))}
                />
            </nav>
        </header>
    );
}
