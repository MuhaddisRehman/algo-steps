import { useEffect, useRef, useState } from "react";

import { LANGUAGES } from "../lib/i18n";
import { useLanguage } from "../lib/use-language";
import { CheckIcon, ChevronDownIcon, GlobeIcon } from "./icons";

export function LanguageMenu() {
    const { language, setLanguage, t } = useLanguage();
    const [isOpen, setIsOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const current = LANGUAGES.find(item => item.code === language) ?? LANGUAGES[0];

    useEffect(() => {
        if (!isOpen) return undefined;
        const onPointer = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setIsOpen(false);
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") setIsOpen(false);
        };
        window.addEventListener("pointerdown", onPointer);
        window.addEventListener("keydown", onKey);
        return () => {
            window.removeEventListener("pointerdown", onPointer);
            window.removeEventListener("keydown", onKey);
        };
    }, [isOpen]);

    return (
        <div className="language" ref={root}>
            <button
                className="tool-button language-trigger"
                aria-haspopup="menu"
                aria-expanded={isOpen}
                aria-label={`${t("language")}: ${current.native}`}
                onClick={() => setIsOpen(open => !open)}
            >
                <GlobeIcon strokeWidth={2} />
                <span>{current.badge}</span>
                <ChevronDownIcon className="tool-caret" strokeWidth={2.4} />
            </button>
            {isOpen ? (
                <div className="language-menu pop-in" role="menu">
                    {LANGUAGES.map(item => (
                        <button
                            key={item.code}
                            role="menuitemradio"
                            aria-checked={item.code === language}
                            className="language-item"
                            onClick={() => {
                                setLanguage(item.code);
                                setIsOpen(false);
                            }}
                        >
                            <span className="language-badge">{item.badge}</span>
                            <span className="language-names">
                                <b>{item.native}</b>
                                <small>{item.english}</small>
                            </span>
                            {item.code === language ? <CheckIcon size={14} /> : null}
                        </button>
                    ))}
                </div>
            ) : null}
        </div>
    );
}
