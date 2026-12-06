import type { CourseLesson } from "../lessons";

import { viewFor } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { Shelf } from "../components/iso/shelf";
import { Stage } from "../components/iso/stage";
import { navigate } from "../lib/use-hash-route";
import { useLanguage } from "../lib/use-language";
import { SidePanel } from "../components/side-panel";
import { LessonHeader } from "../components/lesson-header";
import { ArrowRightIcon, InfoIcon } from "../components/icons";

type ComingSoonLessonProps = { lesson: CourseLesson; nextLesson?: CourseLesson };

const SLOTS = 6;

/** Same layout as a lesson, for the outline entries whose simulation is not built yet. */
export function ComingSoonLesson({ lesson, nextLesson }: ComingSoonLessonProps) {
    const { t } = useLanguage();
    const view = viewFor([{ x: 0, y: -0.6, z: 0, w: SLOTS * 1.3, d: 2.6, h: 1.2 }], 70, 40);
    return (
        <>
            <main className="centre">
                <LessonHeader lesson={lesson} />
                <Stage view={view} label={`${lesson.title} (coming soon)`}>
                    <Shelf count={SLOTS} gap={1.3} />
                    <Tag
                        at={[(SLOTS * 1.3) / 2, 0.5, 0.5]}
                        text={t("soon")}
                        offset={[40, -70]}
                        isAccent
                    />
                </Stage>
            </main>
            <aside className="rail">
                <section className="card step-card fresh">
                    <h2 className="step-title">{t("soonTitle")}</h2>
                    <p>
                        <strong>{lesson.title}</strong>: {lesson.subtitle}.
                    </p>
                    <p className="muted">{t("soonBody")}</p>
                    {nextLesson ? (
                        <div className="step-nav">
                            <span />
                            <button
                                className="button button-primary"
                                onClick={() => navigate(`${nextLesson.id}/1`)}
                            >
                                <span className="button-text">
                                    {t("nextLesson", { title: nextLesson.title })}
                                </span>
                                <ArrowRightIcon size={14} />
                            </button>
                        </div>
                    ) : null}
                </section>
                <SidePanel title={lesson.chapter.title} icon={<InfoIcon size={15} />}>
                    <p className="muted">
                        {t("lessonOf", { index: lesson.number, total: lesson.chapterSize })}
                    </p>
                </SidePanel>
            </aside>
        </>
    );
}
