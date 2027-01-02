"use client";

import { useState } from "react";
import { ChevronDown, GraduationCap } from "lucide-react";
import { allLevels, chapters } from "@/app/levelsUtils";
import { useLevelProgress } from "@/app/hooks/useLevelProgress";
import { isLevelPassed } from "@/database/persistentStats";


export default function ProgressPanel() {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const allStats = useLevelProgress();
    const totalChapters = chapters.length;
    const completedChapters = chapters.filter(
        (chapter) =>
            chapter.levels.length > 0 &&
            chapter.levels.every((level) => isLevelPassed(level, allStats))
    ).length;
    const totalLevels = allLevels.length;
    const completedLevels = allLevels.filter(level => isLevelPassed(level, allStats)).length;
    const progress = totalLevels > 0 ? Math.round((completedLevels / totalLevels) * 100) : 0;

    return (
        <section
            aria-label="Postęp kursu"
            className="absolute left-20 top-6 z-30 w-65 rounded-2xl border border-border-separator bg-bg-body shadow-xl"
        >
            <div className="flex flex-col items-center">

                <div className="flex flex-row gap-2 items-center w-full px-3 py-2">
                    {/* Name and colapse button */}
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-text-secondary bg-badge-neutral-bg">
                        <GraduationCap size={20} strokeWidth={2.2} />
                    </div>
                    <h2 className="text-lg font-bold text-text-secondary">Twój postęp</h2>
                    <span
                        className={`text-lg font-extrabold text-bg-main transition-all duration-200 ease-out 
                            ${ isCollapsed
                                ? "opacity-100 translate-z-0 scale-100"
                                : "opacity-0 -translate-z-2 scale-95 pointer-events-none"
                        }`}
                    >
                        {progress}%
                    </span>
                    <button
                        type="button"
                        onClick={() => setIsCollapsed((collapsed) => !collapsed)}
                        className="ml-auto grid size-8 shrink-0 place-items-center rounded-lg text-text-neutral transition-colors hover:bg-badge-neutral-bg hover:text-text-secondary"
                        aria-expanded={!isCollapsed}
                        aria-label={isCollapsed ? "Rozwiń panel postępu" : "Zwiń panel postępu"}
                    >
                        <ChevronDown
                            size={18}
                            strokeWidth={2}
                            className={`transition-transform duration-300 ${isCollapsed ? "rotate-180" : "rotate-0"}`}
                        />
                    </button>
                </div>

                {/* Progress content  */}
                <div className={`grid w-full transition-[grid-template-rows] duration-400 ease-in-out ${isCollapsed ? "grid-rows-[0fr]" : "grid-rows-[1fr]"}`}>
                    <div className="min-h-0 overflow-hidden">
                        {/* Progress circle and level */}
                        <div className="flex w-full flex-row items-center gap-4 border-b border-border-separator px-3 py-2">
                            <div
                                className="grid size-18 rounded-full place-items-center"
                                style={{
                                    background: `conic-gradient(var(--bg-main) 0 ${progress}%, var(--badge-neutral-bg) ${progress}% 100%)`,
                                }}
                            >
                                <div className="grid size-15 rounded-full place-items-center bg-bg-body">
                                    <span className="text-lg font-bold text-text-secondary">{progress}%</span>
                                </div>
                            </div>

                            <div className="flex flex-col">
                                <p className="text-sm font-medium text-text-secondary">
                                    Ukończono {progress}%
                                </p>
                                <p className="text-xs font-mono text-text-neutral">{completedLevels}/{totalLevels} zadania</p>
                            </div>
                        </div>

                        {/* Progress for chapters */}
                        <div className="flex w-full flex-col gap-2 px-3 pt-3 pb-0.5">
                            <div className="flex w-full items-baseline justify-between">
                                <p className="text-sm font-semibold leading-tight text-text-secondary">Rozdziały</p>
                                <p className="font-mono text-xs text-text-neutral">{completedChapters}/{totalChapters}</p>
                            </div>

                            <div
                                className="relative h-auto mb-2 w-full"
                                role="progressbar"
                                aria-label="Postęp rozdziałów"
                                aria-valuemin={0}
                                aria-valuemax={totalChapters}
                                aria-valuenow={completedChapters}
                            >
                                <div
                                    className="grid h-6 w-full"
                                    style={{
                                        gridTemplateColumns: `repeat(${totalChapters}, minmax(0, 1fr))`,
                                        columnGap: totalChapters > 10 ? "3px" : "8px",
                                    }}
                                >
                                    {chapters.map((chapter, index) => {
                                        const isCompleted =
                                            chapter.levels.length > 0 &&
                                            chapter.levels.every((level) => isLevelPassed(level, allStats));

                                        return (
                                            <div
                                                key={index}
                                                title={`Rozdział ${index + 1}${isCompleted ? " – ukończony" : ""}`}
                                                className="relative h-6 min-w-0"
                                            >
                                                <div
                                                    className={`h-3 w-full rounded transition-colors duration-300 ${
                                                        isCompleted
                                                            ? "bg-bg-main"
                                                            : "bg-badge-neutral-bg"
                                                    }`}
                                                />
                                                {totalChapters <= 10 &&
                                                <span className="absolute top-4 left-1/2 -translate-x-1/2 font-mono text-[9px] leading-none text-text-neutral">
                                                    {index + 1}
                                                </span>
                                                }
                                            </div>
                                        );
                                    })}
                                </div>

                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

