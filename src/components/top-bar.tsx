import type { ReactNode } from "react";
import type { MessageKey } from "../lib/i18n";

import { useLanguage } from "../lib/use-language";
import { LanguageMenu } from "./language-menu";
import {
    BookIcon,
    ChartIcon,
    CodeIcon,
    MenuIcon,
    MoonIcon,
    SearchIcon,
    SheetIcon,
    SunIcon,
    TrophyIcon,
    XLogoIcon,
    BrandGlyph,
} from "./icons";

const SOON_TABS: { key: MessageKey; icon: ReactNode }[] = [
    { key: "practice", icon: <CodeIcon /> },
    { key: "cheatsheets", icon: <SheetIcon /> },
    { key: "challenges", icon: <TrophyIcon /> },
    { key: "progress", icon: <ChartIcon /> },
];

type TopBarProps = {
    theme: "dark" | "light";
    isSidebarOpen: boolean;
    onToggleTheme: () => void;
    onToggleSidebar: () => void;
    onOpenFinder: () => void;
    onToast: (message: string) => void;
};

export function TopBar({
    theme,
    isSidebarOpen,
    onToggleTheme,
    onToggleSidebar,
    onOpenFinder,
    onToast,
}: TopBarProps) {
    const { t } = useLanguage();

    return (
        <header className="top-bar">
            <button
                className="tool-button is-square top-bar-menu"
                aria-label={t("courseContents")}
                aria-expanded={isSidebarOpen}
                title={t("courseContents")}
                onClick={onToggleSidebar}
            >
                <MenuIcon />
            </button>
            <a className="brand" href="#/">
                <span className="brand-mark">
                    <BrandGlyph />
                </span>
                <span className="brand-name">
                    Algo <mark>Steps</mark>
                </span>
            </a>
            <nav className="top-tabs" aria-label="Sections">
                <a className="top-tab" href="#/" aria-current="page">
                    <BookIcon />
                    <span>{t("learn")}</span>
                </a>
                {SOON_TABS.map(tab => (
                    <button
                        key={tab.key}
                        className="top-tab"
                        onClick={() => onToast(t("comingSoon", { name: t(tab.key) }))}
                    >
                        {tab.icon}
                        <span>{t(tab.key)}</span>
                    </button>
                ))}
            </nav>
            <div className="top-bar-tools">
                <button className="search-button" onClick={onOpenFinder}>
                    <SearchIcon strokeWidth={2.1} />
                    <span className="search-label">{t("searchButton")}</span>
                    <kbd>Ctrl K</kbd>
                </button>
                <LanguageMenu />
                <button
                    className="tool-button is-square"
                    onClick={onToggleTheme}
                    aria-label={t("toggleTheme")}
                    title={t("toggleTheme")}
                >
                    {theme === "dark" ? <SunIcon strokeWidth={2} /> : <MoonIcon strokeWidth={2} />}
                </button>
                <a
                    className="credit"
                    href="https://x.com/DilumSanjaya"
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${t("designedBy")} @DilumSanjaya`}
                >
                    <span className="credit-mark">
                        <XLogoIcon />
                    </span>
                    <span className="credit-text">
                        <small>{t("designedBy")}</small>
                        <b>
                            <mark>@DilumSanjaya</mark>
                        </b>
                    </span>
                </a>
            </div>
        </header>
    );
}
