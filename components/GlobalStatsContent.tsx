"use client";

import { useEffect, useState } from "react";
import { Menu } from "./menu";
import SettingsSidebar from "./settings";
import { Chapter, GlobalStats, NavigateFn } from "@/app/types";
import { BACKEND_TYPES, getCurrentBackendType, getGlobalStats, getTotalTimeSeconds, isLevelPassed } from "@/database/persistentStats";
import { Clock3, Gauge, CircleAlert, Target, UserRound, ListChecks, Trophy } from "lucide-react";
import { allLevels } from "@/app/levelsUtils";
import { useLevelProgress } from "@/app/hooks/useLevelProgress";
import { SCORM_FIELDS, scormGet } from "@/database/scorm_utils";

export function GlobalStatsContent({ chapters, navigateFn, sessionSeconds }: { chapters: Chapter[], navigateFn: NavigateFn, sessionSeconds: number } ) {
  const [stats, setStats] = useState<GlobalStats | null>(null);
  const [name, setName] = useState("student");

  const [settingsOpen, setSettingsOpen] = useState(false);

  const allStats = useLevelProgress();
  const completedTasks = allLevels.filter(level => isLevelPassed(level, allStats)).length;
  const totalTasks = allLevels.length;
  const percentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const totalDuration = Math.round(stats?.totalDuration ?? 0);
  const hours = Math.floor(totalDuration / 3600);
  const minutes = Math.floor((totalDuration % 3600) / 60);
  const seconds = totalDuration % 60;

  useEffect(() => {
    getGlobalStats().then((data) => {
      getTotalTimeSeconds().then((totalTimeSeconds) => {
        switch (getCurrentBackendType()) {
          case (BACKEND_TYPES.SCORM):
            data.totalDuration = totalTimeSeconds + sessionSeconds;
          case (BACKEND_TYPES.LTI):
            data.totalDuration = totalTimeSeconds;
        }
        setStats(data);
      });
    });
  }, []);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BACKEND_TYPE !== "SCORM") return;

    let active = true;
    scormGet(SCORM_FIELDS.STUDENT_NAME).then((studentName) => {
      const trimmedName = studentName.trim();
      if (!active) return;

      if (trimmedName && trimmedName !== "null" && trimmedName !== "undefined") {
        setName(trimmedName);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  function previous() {
        window.history.back()
    }


  return (
    <div className="flex h-screen">

      {/* Sidebar menu */}
        <Menu chapters={chapters} navigateFn={navigateFn} resetLevelFn={() => {}}/>

      <SettingsSidebar
                  open={settingsOpen}
                  onClose={() => setSettingsOpen(false)}
                  onOpen={() => setSettingsOpen(true)}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center pt-20">

        {/* Stats Container */}
        <div className="flex w-full max-w-3xl flex-col items-center px-4">

          <div className="w-full">
            <section className="mb-8 overflow-hidden rounded-3xl p-5 shadow-lg sm:p-7">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-bg-surface/75 text-badge-primary-text shadow-sm">
                  <UserRound size={24} strokeWidth={2} />
                </div>

                <div className="min-w-0">
                  <h1 className="text-2xl font-bold tracking-tight text-badge-primary-text sm:text-3xl">
                    Cześć, {name}
                  </h1>

                  <p className="mt-1 text-sm leading-relaxed text-text-neutral sm:text-base">
                    Witaj w panelu BashHero. Sprawdź swoje statystyki i postępy.
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-badge-primary-border/70 bg-bg-surface/60 p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-badge-primary-text">
                    <ListChecks size={19} strokeWidth={2.2} />
                    <h2 className="text-sm font-semibold tracking-wide sm:text-base">Ukończone zadania w pełni</h2>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-bg-surface/80 px-3 py-1 text-lg font-bold tabular-nums text-badge-primary-text">
                    <Trophy size={15} strokeWidth={2.2} />
                    {completedTasks}/{totalTasks}
                  </span>

                </div>
                <div
                  className="h-3 overflow-hidden rounded-full bg-badge-neutral-bg/80"
                  role="progressbar"
                  aria-label="Postęp w zadaniach"
                  aria-valuemin={0}
                  aria-valuemax={totalTasks}
                  aria-valuenow={completedTasks}
                >

                  <div
                    className="h-full rounded-full bg-text-tertiary transition-all duration-300"
                    style={{ width: `${percentage}%` }}
                  />

                </div>
              </div>
            </section>


            <h2 className="mb-6 text-center text-3xl font-bold text-text-secondary/70">Statystyki globalne</h2>
            {stats ? (
              <div className="w-full space-y-4">

                {/* Duration */}
                <article className="flex items-center justify-between gap-5 rounded-2xl border border-badge-primary-border bg-linear-to-r from-badge-primary-from to-badge-primary-to p-6 shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-bg-surface/70 text-badge-primary-text">
                      <Clock3 size={25} strokeWidth={2.2} />
                    </div>
                    <p className="text-2xl font-semibold text-badge-primary-text">Całkowity czas</p>
                  </div>
                  <p className="text-4xl font-bold text-badge-primary-text">
                      {hours > 0 && (
                          <span>
                              {hours}<span className="ml-1 text-xl">h</span>{" "}
                          </span>
                      )}
                      {(hours > 0 || minutes > 0) && (
                          <span>
                              {minutes}<span className="ml-1 text-xl">min</span>{" "}
                          </span>
                      )}
                      {hours === 0 && (
                          <span>
                              {seconds}<span className="ml-1 text-xl">s</span>
                          </span>
                      )}
                  </p>
                  </article>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                  {/* WPM */}
                <article className="rounded-2xl border border-badge-primary-border bg-badge-primary-bg/40 p-5 shadow-lg transition-colors hover:bg-badge-primary-bg/60">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-badge-primary-text/10 text-text-secondary">
                      <Gauge size={24} strokeWidth={2.5} />
                    </div>
                    <span
                        title="Średnia szybkość pisania z ukończonych poziomów, w słowach na minutę (1 słowo = 5 znaków). Wzór dla poziomu: (liczba znaków / 5) / czas w minutach."
                        className="text-lg font-semibold text-gray-700 cursor-help underline decoration-dashed underline-offset-4"
                      >
                        Średni WPM
                      </span>
                  </div>

                  <div className="mt-4 flex justify-center gap-1.5">
                    <span className="text-5xl font-bold tracking-tight text-badge-primary-text tabular-nums">
                      {stats.averageWPM}
                    </span>
                  </div>
                </article>

                  {/* Errors */}
                <article className="rounded-2xl border border-badge-primary-border bg-badge-primary-bg/40 p-5 shadow-lg transition-colors hover:bg-badge-primary-bg/60">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-badge-primary-text/10 text-text-secondary">
                      <CircleAlert size={24} strokeWidth={2.5} />
                    </div>
                    <p className="text-lg tracking-wide font-semibold text-text-secondary">
                      Wszystie błędy
                    </p>
                  </div>

                  <div className="mt-4 flex justify-center gap-1.5">
                    <span className="text-5xl font-bold tracking-tight text-badge-primary-text tabular-nums">
                      {stats.totalErrors}
                    </span>
                  </div>
                </article>

                  {/* Accuracy */}
                <article className="rounded-2xl border border-badge-primary-border bg-badge-primary-bg/40 p-5 shadow-lg transition-colors hover:bg-badge-primary-bg/60">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-badge-primary-text/10 text-text-secondary">
                      <Target size={24} strokeWidth={2.5} />
                    </div>
                    <span
                      title="Średnia dokładność z ukończonych poziomów. Poprawione błędy też się liczą. Wzór dla poziomu: (liczba znaków - błędy) / liczba znaków × 100%."
                      className="text-lg font-semibold text-gray-700 cursor-help underline decoration-dashed underline-offset-4"
                    >
                      Średnia dokładność
                    </span>
                  </div>

                  <div className="mt-4 flex justify-center gap-1.5">
                    <span className="text-5xl font-bold tracking-tight text-badge-primary-text tabular-nums">
                      {stats.averageAccuracy} %
                    </span>
                  </div>
                </article>

                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-text-neutral">
                <p className="mb-4">Brak zapisanych statystyk</p>
                <p className="text-sm">Ukończ poziom, aby zobaczyć statystyki.</p>
              </div>
            )}
          </div>

          {/* Navigation Buttons */}
          <div className="mt-10 flex flex-col gap-3 w-lg">
            <button onClick={previous} className="w-full rounded-xl border-b-4 border-btn-primary-border bg-btn-primary-bg
              shadow-lg px-6 py-3 text-lg text-text-primary font-bold transition hover:bg-btn-primary-bg-hover
              active:border-b-0 active:translate-y-1">
              ← Wróć
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
