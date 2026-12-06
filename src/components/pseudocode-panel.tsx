import type { CSSProperties } from "react";

import { Fragment } from "react";

import { CodeIcon } from "./icons";
import { useLanguage } from "../lib/use-language";

const KEYWORDS = new Set([
    "if",
    "else",
    "else:",
    "while",
    "for",
    "return",
    "in",
    "and",
    "or",
    "not",
]);

type PseudocodePanelProps = { lines: string[]; activeLines: number[]; isHighlighted?: boolean };

/** A function header: no indent and ends with a colon, e.g. `search(a, x):`. */
const isHead = (line: string) => /^\S.*:$/.test(line);

export function PseudocodePanel({ lines, activeLines, isHighlighted }: PseudocodePanelProps) {
    const { t } = useLanguage();
    const hasFocus = activeLines.length > 0;
    return (
        <section className={`card code-panel fresh${isHighlighted ? " is-highlighted" : ""}`}>
            <header className="code-panel-head">
                <CodeIcon className="code-panel-icon" strokeWidth={2} />
                <h2 className="card-title">{t("pseudocode")}</h2>
            </header>
            <pre className={`code${hasFocus ? " has-focus" : ""}`}>
                <code>
                    {lines.map((line, index) => {
                        const indent = line.length - line.trimStart().length;
                        let className = "code-line";
                        if (isHead(line)) className += " is-head";
                        if (activeLines.includes(index + 1)) className += " is-focus";
                        return (
                            <span key={index} className={className}>
                                <i>{index + 1}</i>
                                <span style={{ "--indent": indent } as CSSProperties}>
                                    {line
                                        .trimStart()
                                        .split(/(\s+)/)
                                        .map((word, wordIndex) => (
                                            <Fragment key={wordIndex}>
                                                {KEYWORDS.has(word) ? (
                                                    <span className="token-keyword">{word}</span>
                                                ) : (
                                                    word
                                                )}
                                            </Fragment>
                                        ))}
                                </span>
                            </span>
                        );
                    })}
                </code>
            </pre>
        </section>
    );
}
