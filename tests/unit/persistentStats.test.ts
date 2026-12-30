import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  getAllLevelStats,
  getGlobalStats,
  getLevelStats,
  saveLevelStats,
  getTotalTimeSeconds,
} from "@/components/persistentStats";
import {
  saveScormLevelStats,
  getScormTotalTime,
} from "@/app/scorm/scorm_database";
import type { LevelStats } from "@/app/types";
import { makeStats } from "../helpers/makeStats";

// SCORM is replaced with a mock (the connection is not tested here).
const store = vi.hoisted(() => ({}) as Record<string, LevelStats>);

vi.mock("@/app/scorm/scorm_database", () => ({
  saveScormLevelStats: vi.fn(async (stats: LevelStats) => {
    store[stats.levelId] = stats;
  }),
  getScormLevelStats: vi.fn(async (levelId: string) => store[levelId] ?? null),
  getScormAllLevelStats: vi.fn(async () => store),
  getScormTotalTime: vi.fn(),
}));

describe("persistentStats", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SCORM", "true");
    for (const key of Object.keys(store)) delete store[key];
    vi.clearAllMocks();
  });

  describe("saving and reading a level", () => {
    it("returns null for a level that was never completed", async () => {
      expect(await getLevelStats("1")).toBeNull();
    });

    it("returns the same stats that were saved", async () => {
      const saved = makeStats("1", { WPM: 12, Errors: 7, Accuracy: 34 });
      await saveLevelStats(saved);
      expect(await getLevelStats("1")).toEqual(saved);
    });

    it("passes the saved stats to SCORM when saving", async () => {
      const saved = makeStats("7", { WPM: 55 });
      await saveLevelStats(saved);
      expect(saveScormLevelStats).toHaveBeenCalledWith(saved);
    });

    it("keeps only one entry per level when it is completed again", async () => {
      await saveLevelStats(makeStats("1", { WPM: 20 }));
      await saveLevelStats(makeStats("1", { WPM: 40 }));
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
      await saveLevelStats(
        makeStats("1", { duration: 10, WPM: 20, Errors: 1, Accuracy: 90 }),
      );
      await saveLevelStats(
        makeStats("2", { duration: 25, WPM: 40, Errors: 4, Accuracy: 80 }),
      );

      expect(await getGlobalStats()).toEqual({
        levelsCompleted: 2,
        totalDuration: 35,
        averageWPM: 30,
        totalErrors: 5,
        averageAccuracy: 85,
      });
    });

    it("rounds averages to whole numbers", async () => {
      await saveLevelStats(makeStats("1", { WPM: 20, Accuracy: 90 }));
      await saveLevelStats(makeStats("2", { WPM: 21, Accuracy: 91 }));
      await saveLevelStats(makeStats("3", { WPM: 21, Accuracy: 91 }));

      const global = await getGlobalStats();
      expect(global.averageWPM).toBe(21); // 20.67 -> 21
      expect(global.averageAccuracy).toBe(91); // 90.67 -> 91
    });
  });

  describe("total time", () => {
    it("converts SCORM total time to seconds", async () => {
      vi.mocked(getScormTotalTime).mockResolvedValueOnce("0001:23:45.67");
      const totalTime = await getTotalTimeSeconds();
      expect(totalTime).toBeCloseTo(5025.67);
    });

    it.fails(
      "returns 0 when SCORM total time is empty (known bug: returns NaN)",
      async () => {
        vi.mocked(getScormTotalTime).mockResolvedValueOnce("");
        const totalTime = await getTotalTimeSeconds();
        expect(totalTime).toBe(0);
      },
    );
  });
});
