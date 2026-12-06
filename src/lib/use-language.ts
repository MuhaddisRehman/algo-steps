import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import type { LanguageCode, MessageKey } from "./i18n";

import { format, LANGUAGES, messagesFor } from "./i18n";
import { readStorage, writeStorage } from "./safe-storage";

const STORAGE_KEY = "algo-steps.language";

export type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;

export type LanguageState = {
    language: LanguageCode;
    setLanguage: (code: LanguageCode) => void;
    t: Translate;
};

function isKnown(code: string): code is LanguageCode {
    return LANGUAGES.some(language => language.code === code);
}

/** Owns the chosen language; the app shares it through LanguageContext. */
export function useLanguageState(): LanguageState {
    const [language, setLanguage] = useState<LanguageCode>(() => {
        const stored = readStorage<string>(STORAGE_KEY, "en");
        return isKnown(stored) ? stored : "en";
    });

    useEffect(() => {
        const entry = LANGUAGES.find(item => item.code === language);
        document.documentElement.lang = language;
        document.documentElement.dir = entry?.isRtl ? "rtl" : "ltr";
        writeStorage(STORAGE_KEY, language);
    }, [language]);

    const t = useCallback<Translate>(
        (key, values) => format(messagesFor(language)[key], values),
        [language]
    );

    return useMemo(() => ({ language, setLanguage, t }), [language, t]);
}

export const LanguageContext = createContext<LanguageState>({
    language: "en",
    setLanguage: () => undefined,
    t: (key, values) => format(messagesFor("en")[key], values),
});

export function useLanguage(): LanguageState {
    return useContext(LanguageContext);
}
