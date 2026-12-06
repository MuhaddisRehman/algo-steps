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
} from "./icons";

const SOON_TABS: { key: MessageKey; icon: ReactNode }[] = [
    { key: "practice", icon: <CodeIcon size={15} /> },
    { key: "cheatsheets", icon: <SheetIcon size={15} /> },
    { key: "challenges", icon: <TrophyIcon size={15} /> },
    { key: "progress", icon: <ChartIcon size={15} /> },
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
                className="icon-button"
                aria-label={t("courseContents")}
                aria-expanded={isSidebarOpen}
                title={t("courseContents")}
                onClick={onToggleSidebar}
            >
                <MenuIcon size={17} />
            </button>
            <a className="brand" href="#/">
                <img src="/favicon.svg" width={22} height={22} alt="" />
                <span className="brand-text">
                    Algo<span className="brand-badge">Steps</span>
                </span>
            </a>
            <nav className="top-tabs" aria-label="Sections">
                <a className="top-tab" href="#/" aria-current="page">
                    <BookIcon size={15} />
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
            <div className="top-bar-right">
                <button className="search-button" onClick={onOpenFinder}>
                    <SearchIcon size={15} />
                    <span className="search-label">{t("searchButton")}</span>
                    <kbd>Ctrl K</kbd>
                </button>
                <LanguageMenu />
                <button
                    className="icon-button"
                    onClick={onToggleTheme}
                    aria-label={t("toggleTheme")}
                    title={t("toggleTheme")}
                >
                    {theme === "dark" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
                </button>
                <a
                    className="credit"
                    href="https://x.com/DilumSanjaya"
                    target="_blank"
                    rel="noreferrer"
                >
                    {t("designedBy")} <b>@DilumSanjaya</b>
                </a>
            </div>
        </header>
    );
}
