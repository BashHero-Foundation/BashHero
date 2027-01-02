import type { LevelStats } from "@/app/types";

export function makeStats(levelId: string, overrides: Partial<LevelStats> = {}): LevelStats {
  return {
    levelId,
    duration: 10,
    WPM: 30,
    Errors: 3,
    Accuracy: 67,
    earnedPoints: 1,
    timestamp: "2026-11-11T12:00:00.000Z",
    ...overrides,
  };
}