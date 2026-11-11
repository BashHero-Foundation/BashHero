import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  getAllLevelStats,
  getGlobalStats,
  getLevelStats,
  saveLevelStats,
} from "@/components/persistentStats";
import { setScormLevelWpm } from "@/app/scorm/scorm_database";
import type { LevelStats } from "@/app/types";

// SCORM module is replaced with a mock (the connection is not tested here).
vi.mock("@/app/scorm/scorm_database", () => ({
  setScormLevelWpm: vi.fn(),
}));

function stats(levelId: string, overrides: Partial<LevelStats> = {}): LevelStats {
  return {
    levelId,
    duration: 10,
    WPM: 30,
    Errors: 0,
    Accuracy: 100,
    timestamp: "2026-11-11T12:00:00.000Z",
    ...overrides,
  };
}

describe("persistentStats", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe("saving and reading a level", () => {
    it("returns null for a level that was never completed", () => {
      expect(getLevelStats("1")).toBeNull();
    });

    it("returns the same stats that were saved", () => {
      const saved = stats("1", { WPM: 12, Errors: 7, Accuracy: 34 });
      saveLevelStats(saved);
      expect(getLevelStats("1")).toEqual(saved);
    });

    it("reports the level id and WPM to SCORM when saving", () => {
      saveLevelStats(stats("7", { WPM: 55 }));
      expect(setScormLevelWpm).toHaveBeenCalledWith("7", 55);
    });

    it("keeps only one entry per level when it is completed again", () => {
      saveLevelStats(stats("1", { WPM: 20 }));
      saveLevelStats(stats("1", { WPM: 40 }));
      expect(getAllLevelStats()).toHaveLength(1);
    });

  });

  describe("global stats", () => {
    it("returns zeros when no level has been completed", () => {
      expect(getGlobalStats()).toEqual({
        levelsCompleted: 0,
        totalDuration: 0,
        averageWPM: 0,
        totalErrors: 0,
        averageAccuracy: 0,
      });
    });

    it("sums duration and errors, and averages WPM and accuracy", () => {
      saveLevelStats(stats("1", { duration: 10, WPM: 20, Errors: 1, Accuracy: 90 }));
      saveLevelStats(stats("2", { duration: 25, WPM: 40, Errors: 4, Accuracy: 80 }));

      expect(getGlobalStats()).toEqual({
        levelsCompleted: 2,
        totalDuration: 35,
        averageWPM: 30,
        totalErrors: 5,
        averageAccuracy: 85,
      });
    });

    it("rounds averages to whole numbers", () => {
      saveLevelStats(stats("1", { WPM: 20, Accuracy: 90 }));
      saveLevelStats(stats("2", { WPM: 21, Accuracy: 91 }));
      saveLevelStats(stats("3", { WPM: 21, Accuracy: 91 }));

      const global = getGlobalStats();
      expect(global.averageWPM).toBe(21); // 20.67 -> 21
      expect(global.averageAccuracy).toBe(91); // 90.67 -> 91
    });
  });
});
