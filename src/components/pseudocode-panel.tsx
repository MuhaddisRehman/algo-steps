import { Fragment } from "react";

import { CodeIcon } from "./icons";
import { SidePanel } from "./side-panel";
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

export function PseudocodePanel({ lines, activeLines, isHighlighted }: PseudocodePanelProps) {
    const { t } = useLanguage();
    return (
        <SidePanel
            title={t("pseudocode")}
            icon={<CodeIcon size={15} />}
            isHighlighted={isHighlighted}
        >
            <pre className="pseudocode">
                {lines.map((line, index) => (
                    <div
                        key={index}
                        className={`pseudocode-line${activeLines.includes(index + 1) ? " is-active" : ""}`}
                    >
                        <code>
                            {line.split(/(\s+)/).map((word, wordIndex) => (
                                <Fragment key={wordIndex}>
                                    {KEYWORDS.has(word) ? (
                                        <span className="keyword">{word}</span>
                                    ) : (
                                        word
                                    )}
                                </Fragment>
                            ))}
                        </code>
                    </div>
                ))}
            </pre>
        </SidePanel>
    );
}
