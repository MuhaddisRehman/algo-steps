import { useEffect, useState } from "react";

import type { QuizQuestion } from "../lessons/types";

type QuizPanelProps = { questions: QuizQuestion[]; onComplete: () => void };

export function QuizPanel({ questions, onComplete }: QuizPanelProps) {
    const [picks, setPicks] = useState<(number | null)[]>(() => questions.map(() => null));
    const answeredCount = picks.filter(pick => pick !== null).length;
    const rightCount = picks.filter((pick, index) => pick === questions[index].answer).length;
    const isFinished = answeredCount === questions.length;

    useEffect(() => {
        if (isFinished) onComplete();
    }, [isFinished, onComplete]);

    return (
        <div>
            {questions.map((question, questionIndex) => {
                const pick = picks[questionIndex];
                return (
                    <div className="quiz-question" key={questionIndex}>
                        <p>
                            {questionIndex + 1}. {question.question}
                        </p>
                        {question.options.map((option, optionIndex) => {
                            let state = "";
                            if (pick !== null && optionIndex === question.answer)
                                state = " is-right";
                            else if (pick === optionIndex) state = " is-wrong";
                            return (
                                <button
                                    key={optionIndex}
                                    className={`quiz-option${state}`}
                                    disabled={pick !== null}
                                    onClick={() =>
                                        setPicks(previous =>
                                            previous.map((value, index) =>
                                                index === questionIndex ? optionIndex : value
                                            )
                                        )
                                    }
                                >
                                    {option}
                                </button>
                            );
                        })}
                        {pick !== null ? <div className="quiz-why">{question.why}</div> : null}
                    </div>
                );
            })}
            {isFinished ? (
                <p className="quiz-score">
                    {rightCount} / {questions.length} right · lesson marked complete
                </p>
            ) : null}
        </div>
    );
}
