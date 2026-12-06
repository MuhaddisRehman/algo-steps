import type { CourseLesson } from "../lessons";

import { useLanguage } from "../lib/use-language";
import { LessonThumbnail } from "./lesson-thumbnail";

export function LessonHeader({ lesson }: { lesson: CourseLesson }) {
    const { t } = useLanguage();
    return (
        <div className="lesson-head fresh">
            <h1>{lesson.title}</h1>
            <div className="lesson-meta">
                <div className="lesson-meta-text">
                    <div>
                        <span className="chip">{lesson.chapter.number}</span>
                        <strong>{lesson.chapter.title}</strong>
                    </div>
                    <div className="lesson-of">
                        {t("lessonOf", { index: lesson.number, total: lesson.chapterSize })}
                    </div>
                </div>
                <LessonThumbnail />
            </div>
        </div>
    );
}
