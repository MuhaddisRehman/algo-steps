import type { CSSProperties } from "react";

import { useRef, useState, useEffect } from "react";

import { LANGUAGES } from "../lib/i18n";
import { useLanguage } from "../lib/use-language";
import { CheckIcon, GlobeIcon, ChevronDownIcon } from "./icons";

const GAP_BELOW_BUTTON = 8;

export function LanguageMenu() {
    const { language, setLanguage, t } = useLanguage();
    const [anchor, setAnchor] = useState<DOMRect>();
    const button = useRef<HTMLButtonElement>(null);
    const current = LANGUAGES.find(item => item.code === language) ?? LANGUAGES[0];
    const isOpen = anchor !== undefined;
    const rows = Math.ceil(LANGUAGES.length / 2);

    useEffect(() => {
        if (!isOpen) return undefined;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") setAnchor(undefined);
        };
        const onResize = () => setAnchor(undefined);
        window.addEventListener("keydown", onKey);
        window.addEventListener("resize", onResize);
        return () => {
            window.removeEventListener("keydown", onKey);
            window.removeEventListener("resize", onResize);
        };
    }, [isOpen]);

    // the panel's right edge lines up with the button's right edge
    const panelStyle: CSSProperties | undefined = anchor
        ? {
              top: anchor.bottom + GAP_BELOW_BUTTON,
              right: Math.max(8, window.innerWidth - anchor.right),
          }
        : undefined;

    return (
        <>
            <button
                ref={button}
                className="tool-button language-trigger"
                aria-haspopup="menu"
                aria-expanded={isOpen}
                aria-label={`${t("language")}: ${current.native}`}
                onClick={() =>
                    setAnchor(isOpen ? undefined : button.current?.getBoundingClientRect())
                }
            >
                <GlobeIcon strokeWidth={2} />
                <span>{current.badge}</span>
                <ChevronDownIcon className="tool-caret" strokeWidth={2.4} />
            </button>
            {isOpen ? (
                <div className="langs" onPointerDown={() => setAnchor(undefined)}>
                    <div
                        className="langs-panel"
                        style={panelStyle}
                        role="menu"
                        onPointerDown={event => event.stopPropagation()}
                    >
                        <h2 className="eyebrow langs-head">{t("language")}</h2>
                        <ul className="langs-list" style={{ "--rows": rows } as CSSProperties}>
                            {LANGUAGES.map(item => {
                                const isCurrent = item.code === language;
                                return (
                                    <li key={item.code}>
                                        <button
                                            role="menuitemradio"
                                            aria-checked={isCurrent}
                                            className={`langs-item${isCurrent ? " is-current" : ""}`}
                                            onClick={() => {
                                                setLanguage(item.code);
                                                setAnchor(undefined);
                                            }}
                                        >
                                            <span className="langs-badge">
                                                {isCurrent ? (
                                                    <CheckIcon strokeWidth={2.6} />
                                                ) : (
                                                    item.badge
                                                )}
                                            </span>
                                            <span className="langs-names">
                                                <b lang={item.code}>{item.native}</b>
                                                <small>{item.english}</small>
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </div>
            ) : null}
        </>
    );
}
