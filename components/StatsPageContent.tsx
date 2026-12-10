"use client";
import { useEffect, useState } from "react";
import { Menu } from "./menu";
import { Chapter, Level, LevelStats, NavigateFn } from "@/app/types";
import SettingsSidebar from "./settings";
import { navigateToFn, navigateToUrl } from "@/app/scorm/scorm_utils";
import { ArrowLeft, CheckCircle2, Clock3, Sparkles, Star, Terminal, XCircle } from "lucide-react";
import { getLevelStats } from "./persistentStats";
import { useLevelProgress } from "@/app/hooks/useLevelProgress";
import { getLevelStatus } from "./persistentStats";
import { CircleCheck, CircleDashed, FileExclamationPoint} from "lucide-react";

export function StatsPageContent({ level, chapters, navigateFn }: { level: Level, chapters: Chapter[], navigateFn: NavigateFn } ) {
  const [stats, setStats] = useState<LevelStats | null>(null);
  const showTypingMetrics = level.category !== "shortcuts";

const duration = Math.round(stats?.duration ?? 0);
const minutes = Math.floor(duration / 60);
const seconds = duration % 60;

  const wpmProgress = level.min_wpm > 0
    ? Math.min(((stats?.WPM ?? 0) / level.min_wpm) * 100, 100)
    : 0;
  const accuracyProgress = Math.min(Math.max(stats?.Accuracy ?? 0, 0), 100);

  const savedStats = useLevelProgress();
  const levelStatus = getLevelStatus(level, savedStats);
  const bestPoints = savedStats[level.id]?.earnedPoints ?? 0;

  const wpmPassed = level.min_wpm > 0 ? (stats?.WPM ?? 0) >= level.min_wpm : true;
  const accuracyPassed = level.min_accuracy > 0 ? (stats?.Accuracy ?? 0) >= level.min_accuracy : true;

  // settings sidebar
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    // Get stats from SCORM 
      getLevelStats(level.id).then((savedStats) => {
        if (savedStats) {
          setStats(savedStats);
        }
    })
  }, [level.id]);


  return (
    <div className="flex">

      {/* Sidebar menu */}
        <Menu chapters={chapters} navigateFn={navigateFn} resetLevelFn={() => {}} currentLevelId={level.id} />

      <SettingsSidebar
                  open={settingsOpen}
                  onClose={() => setSettingsOpen(false)}
                  onOpen={() => setSettingsOpen(true)}
      />



      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center">
          {/* Level Statistics */}
          <div className="flex flex-col items-center w-full max-w-4xl mx-auto gap-8">

              {stats ? (
                  <div className="w-full rounded-2xl sm:p-8 space-y-3">

                      {/* Header */}
                      <div className="flex flex-col items-center text-center gap-2 mb-5">

                           {/* Level status */}
                          {levelStatus === "passed" && (
                              <>
                                  <span
                                      className="px-3 py-1 rounded-full bg-terminal-success/10 text-terminal-success border border-terminal-success/40 flex items-center gap-1 font-semibold"
                                      title="Wszystkie warunki poziomu zostały spełnione"
                                  >
                                      <CircleCheck size={14} strokeWidth={2.5} />
                                      Zaliczony
                                  </span>
                              </>
                          )}

                          {levelStatus === "partial" && (
                              <>
                                  <span
                                      className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/40 flex items-center gap-1 font-semibold"
                                      title="Poziom ukończony, ale nie wszystkie warunki zostały spełnione"
                                  >
                                      <CircleDashed size={14} strokeWidth={2.5} />
                                      Częściowo: {bestPoints}/{level.points} pkt
                                  </span>
                              </>
                          )}

                          <h1 className="text-3xl font-bold text-text-secondary">
                              {level.title}
                          </h1>

                      </div>


                    {/* Points */}
                    <div className="flex flex-col items-center gap-3">

                        <div className="flex items-center gap-2 text-sm font-bold text-text-neutral uppercase tracking-widest">
                            Zdobyte punkty
                        </div>

                        <div className="relative flex items-baseline gap-2">

                            {/* Glow */}
                            <div className="absolute inset-0 blur-2xl bg-badge-primary/80 rounded-full" />

                            <span className="relative text-7xl font-extrabold text-badge-primary-text drop-shadow-sm">
                                {stats.earnedPoints}
                            </span>

                            <span className="relative text-3xl font-semibold text-text-neutral/70">
                                / {level.points}
                            </span>

                        </div>

                        {stats.earnedPoints === level.points && (
                            <div className="flex items-center gap-1.5 text-sm font-semibold text-amber-500">
                                <Sparkles size={16} />
                                Komplet punktów!
                            </div>
                        )}
                    </div>

              {showTypingMetrics && (
                <>
                      <div className="border-t border-border-separator" />
                      {/* Statistics */}
                      <div className={`grid grid-cols-1 sm:grid-cols-2 ${showTypingMetrics ? "" : "sm:grid-cols-1"} gap-4`}>
                                  {/* WPM */}
                                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-badge-primary-border bg-badge-primary-bg/40 p-5 shadow-lg transition-all duration-300 hover:shadow-xl ">

                                  {wpmPassed ? (
                                    <div className="flex flex-row text-green-500 font-bold tracking-widest">
                                        <CheckCircle2 size={20} className="inline-block mr-1" />
                                        <p>ZALICZONE</p>
                                    </div>
                                    ) : (
                                    <div className="flex flex-row text-red-500 font-bold tracking-widest">
                                        <XCircle size={20} className="inline-block mr-1" />
                                        <p>NIEZALICZONE</p>
                                    </div>
                                    )}


                                      <div
                                          className="grid h-28 w-28 place-items-center rounded-full"
                                          style={{
                                              background: `conic-gradient(
                                                  var(--color-badge-primary-text) ${wpmProgress}%,
                                                  var(--color-badge-primary-from) ${wpmProgress}% 100%
                                              )`
                                          }}
                                      >
                                          <div className="w-24 h-24 rounded-full bg-bg-surface flex flex-col items-center justify-center">
                                              <span className="text-3xl font-bold text-text-secondary">
                                                  {stats.WPM}
                                              </span>
                                            <span
                                            title="Szybkość pisania w słowach na minutę (1 słowo = 5 znaków). Wzór: (liczba znaków / 5) / czas w minutach."
                                            className="text-lg font-semibold text-gray-700 cursor-help underline decoration-dashed underline-offset-4"
                                            >
                                            WPM
                                            </span>
                                          </div>
                                      </div>

                                      <span className="text-lg font-semibold text-text-secondary">
                                          Szybkość
                                      </span>

                                      <span className="text-lg text-text-neutral font-medium">
                                          Wymagane: {level.min_wpm} WPM
                                      </span>
                                  </div>

                                  {/* Accuracy */}
                                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-badge-primary-border bg-badge-primary-bg/40 p-5 shadow-lg transition-all duration-300 hover:shadow-xl">

                                  {accuracyPassed ? (
                                    <div className="flex flex-row text-green-500 font-bold tracking-widest">
                                        <CheckCircle2 size={20} className="inline-block mr-1" />
                                        <p>ZALICZONE</p>
                                    </div>
                                    ) : (
                                    <div className="flex flex-row text-red-500 font-bold tracking-widest">
                                        <XCircle size={20} className="inline-block mr-1" />
                                        <p>NIEZALICZONE</p>
                                    </div>
                                    )}


                                      <div
                                          className="grid h-28 w-28 place-items-center rounded-full"
                                          style={{
                                              background: `conic-gradient(
                                                  var(--color-badge-primary-text) ${accuracyProgress}%,
                                                  var(--color-badge-primary-from) ${accuracyProgress}% 100%
                                              )`
                                          }}
                                      >
                                          <div className="w-24 h-24 rounded-full bg-bg-surface flex flex-col items-center justify-center">
                                              <span className="text-3xl font-bold text-text-secondary">
                                                  {stats.Accuracy}%
                                              </span>
                                          </div>
                                      </div>

                                            <span
                                            title="Procent znaków wpisanych bez błędu. Poprawione błędy też się liczą. Wzór: (liczba znaków - błędy) / liczba znaków × 100%."
                                            className="text-lg font-semibold text-gray-700 cursor-help underline decoration-dashed underline-offset-4"
                                            >
                                            Dokładność
                                            </span>

                                      <span className="text-lg text-text-neutral font-medium">
                                          Wymagane: {level.min_accuracy}%
                                      </span>
                                  </div>

                                  
                                {/* Errors */}
                                <div className="sm:col-span-2 flex items-center justify-center-safe gap-5 p-2">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-text-neutral bg-badge-neutral-border/20">
                                            <FileExclamationPoint size={25} strokeWidth={2.2} />
                                        </div>
                                        <span className="text-2xl font-semibold text-text-neutral">
                                            Liczba błędów:
                                        </span>
                                    </div>
                                    <span className="text-4xl font-bold tabular-nums text-text-neutral">
                                        {stats.Errors}
                                    </span>
                                </div>
                          {/* Duration */}
                          <div className="sm:col-span-2 flex items-center justify-center-safe gap-5 p-2">
                              <div className="flex items-center gap-3">
                                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-text-secondary bg-badge-primary-border/20">
                                      <Clock3 size={25} strokeWidth={2.2} />
                                  </div>
                                  <span className="text-2xl font-semibold text-text-secondary">
                                      Czas wykonania:
                                  </span>
                              </div>
                                <span className="text-4xl font-bold tabular-nums text-badge-primary-text">
                                    {minutes > 0
                                        ? `${minutes}min ${seconds}s`
                                        : `${seconds}s`}
                                </span>
                          </div>
  
                      </div>

                  </>
                  )}

                      {/* Timestamp */}
                      <div className="pt-5 text-center">
                          <span className="text-sm text-text-neutral">
                              Najlepszy wynik z dnia:{" "}
                              {new Date(stats.timestamp).toLocaleDateString("pl-PL", {
                                  year: "numeric",
                                  month: "long",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit"
                              })}
                          </span>
                      </div>
                  </div>
              ) : (

                  /* No stats available */
                  <div className="flex w-full flex-col items-center justfy-content py-8 px-4 gap-8">
                      <h1 className="text-3xl font-bold text-text-secondary">
                          {level.title}
                      </h1>

                      <div className="w-full rounded-2xl border border-badge-primary-border bg-badge-primary-bg/40 p-12 text-center shadow-lg">
                          <Terminal size={40} className="mx-auto mb-4 text-badge-primary-text" />

                          <p className="text-xl font-semibold text-text-secondary">
                              Poziom nie został jeszcze ukończony
                          </p>

                          <p className="mt-2 text-lg text-text-neutral">
                              Brak zapisanych statystyk. Ukończ poziom, aby zobaczyć swoje wyniki.
                          </p>
                      </div>
                  </div>
              )}
          </div>

          {/* Navigation Buttons */}
          <div className="w-2xl pb-5">
                      <a
                          href={navigateToUrl(level.id, false)}
                          onClick={(e) => {
                              e.preventDefault();
                              navigateToFn(level.id, false, navigateFn);
                          }}
                          className="w-full">
              <button className="w-full rounded-xl border-b-4 border-btn-primary-border bg-btn-primary-bg
              shadow-lg px-6 py-3 text-lg text-text-primary font-bold transition hover:bg-btn-primary-bg-hover
              active:border-b-0 active:translate-y-1">
                <div className="flex flex-row items-center gap-5">
                  <ArrowLeft size={18} strokeWidth={4} />
                  Wróć do poziomu
                </div>
              </button>
            </a>
          </div>
      </div>
    </div>
  );
}
