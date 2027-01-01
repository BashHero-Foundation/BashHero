import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  getAllLevelStats,
  getGlobalStats,
  getLevelStats,
  saveLevelStats,
} from "@/components/persistentStats";
import { saveScormLevelStats } from "@/app/scorm/scorm_database";
import type { LevelStats } from "@/app/types";

// SCORM is replaced with a mock (the connection is not tested here).
const store = vi.hoisted(() => ({} as Record<string, LevelStats>));

vi.mock("@/app/scorm/scorm_database", () => ({
  saveScormLevelStats: vi.fn(async (stats: LevelStats) => { store[stats.levelId] = stats; }),
  getScormLevelStats: vi.fn(async (levelId: string) => store[levelId] ?? null),
  getScormAllLevelStats: vi.fn(async () => store),
}));

function stats(levelId: string, overrides: Partial<LevelStats> = {}): LevelStats {
  return {
    levelId,
    duration: 10,
    WPM: 30,
    Errors: 0,
    Accuracy: 100,
    earnedPoints: 1,
    timestamp: "2026-11-11T12:00:00.000Z",
    ...overrides,
  };
}

describe("persistentStats", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_BACKEND_TYPE", "SCORM");
    for (const key of Object.keys(store)) delete store[key];
    vi.clearAllMocks();
  });

  describe("saving and reading a level", () => {
    it("returns null for a level that was never completed", async () => {
      expect(await getLevelStats("1")).toBeNull();
    });

    it("returns the same stats that were saved", async () => {
      const saved = stats("1", { WPM: 12, Errors: 7, Accuracy: 34 });
      await saveLevelStats(saved);
      expect(await getLevelStats("1")).toEqual(saved);
    });

    it("passes the saved stats to SCORM when saving", async () => {
      const saved = stats("7", { WPM: 55 });
      await saveLevelStats(saved);
      expect(saveScormLevelStats).toHaveBeenCalledWith(saved);
    });

    it("keeps only one entry per level when it is completed again", async () => {
      await saveLevelStats(stats("1", { WPM: 20 }));
      await saveLevelStats(stats("1", { WPM: 40 }));
      expect(Object.keys(await getAllLevelStats())).toHaveLength(1);
    });

  });

  describe("global stats", () => {
    it("returns zeros when no level has been completed", async () => {
      expect(await getGlobalStats()).toEqual({
        levelsCompleted: 0,
        totalDuration: 0,
        averageWPM: 0,
        totalErrors: 0,
        averageAccuracy: 0,
      });
    });

    it("sums duration and errors, and averages WPM and accuracy", async () => {
      await saveLevelStats(stats("1", { duration: 10, WPM: 20, Errors: 1, Accuracy: 90 }));
      await saveLevelStats(stats("2", { duration: 25, WPM: 40, Errors: 4, Accuracy: 80 }));

      expect(await getGlobalStats()).toEqual({
        levelsCompleted: 2,
        totalDuration: 35,
        averageWPM: 30,
        totalErrors: 5,
        averageAccuracy: 85,
      });
    });

    it("rounds averages to whole numbers", async () => {
      await saveLevelStats(stats("1", { WPM: 20, Accuracy: 90 }));
      await saveLevelStats(stats("2", { WPM: 21, Accuracy: 91 }));
      await saveLevelStats(stats("3", { WPM: 21, Accuracy: 91 }));

      const global = await getGlobalStats();
      expect(global.averageWPM).toBe(21); // 20.67 -> 21
      expect(global.averageAccuracy).toBe(91); // 90.67 -> 91
    });
  });
});
