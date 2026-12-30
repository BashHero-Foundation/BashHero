import { describe, it, expect, afterEach, vi } from "vitest";
import {
  setScormLevelWpm,
  saveScormLevelStats,
  getScormLevelStats,
  getScormAllLevelStats,
  getScormTotalTime,
  setScormSessionTime,
} from "@/app/scorm/scorm_database";
import { fakeLms } from "../helpers/fakeLms";
import { allLevels } from "@/app/levelsUtils";
import { makeStats } from "../helpers/makeStats";

describe("scorm_database", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("setScormLevelWpm", () => {
    it("creates an objective with the WPM score and passed status for a first completed level", async () => {
      const lms = fakeLms();

      await setScormLevelWpm("1", 40);

      expect(lms["cmi.objectives._count"]).toBe("1");
      expect(lms["cmi.objectives.0.id"]).toBe("1");
      expect(lms["cmi.objectives.0.score.raw"]).toBe("40");
      expect(lms["cmi.objectives.0.status"]).toBe("passed");
    });

    it("overwrites the score when the same level is completed with a higher WPM", async () => {
      const lms = fakeLms();

      await setScormLevelWpm("1", 40);
      await setScormLevelWpm("1", 55);

      expect(lms["cmi.objectives._count"]).toBe("1"); // still one objective
      expect(lms["cmi.objectives.0.score.raw"]).toBe("55");
    });

    it("keeps the best score when the same level is completed with a lower WPM", async () => {
      const lms = fakeLms();

      await setScormLevelWpm("1", 40);
      await setScormLevelWpm("1", 30);

      expect(lms["cmi.objectives._count"]).toBe("1");
      expect(lms["cmi.objectives.0.score.raw"]).toBe("40");
    });

    it("creates a separate objective with its own id and score for each level", async () => {
      const lms = fakeLms();

      await setScormLevelWpm("ls-basics", 40);
      await setScormLevelWpm("cd-intro", 55);
      await setScormLevelWpm("grep", 30);

      expect(lms["cmi.objectives._count"]).toBe("3");
      expect(lms["cmi.objectives.0.id"]).toBe("ls-basics");
      expect(lms["cmi.objectives.1.id"]).toBe("cd-intro");
      expect(lms["cmi.objectives.2.id"]).toBe("grep");

      expect(lms["cmi.objectives.0.score.raw"]).toBe("40");
      expect(lms["cmi.objectives.1.score.raw"]).toBe("55");
      expect(lms["cmi.objectives.2.score.raw"]).toBe("30");
    });

    it("marks a shortcut level (WPM -1) as passed, overwriting any previous score", async () => {
      const lms = fakeLms();

      await setScormLevelWpm("ls-basics", 40);
      await setScormLevelWpm("ls-basics", -1);

      expect(lms["cmi.objectives._count"]).toBe("1");
      expect(lms["cmi.objectives.0.status"]).toBe("passed");
      expect(lms["cmi.objectives.0.score.raw"]).toBe("-1");
    });
  });

  describe("updateScormGlobalScore", () => {
    it("marks the course as incomplete with a partial score when not all levels are passed", async () => {
      const lms = fakeLms();

      await setScormLevelWpm(allLevels[0].id, 40);

      expect(lms["cmi.core.lesson_status"]).toBe("incomplete");
      expect(lms["cmi.core.score.raw"]).toBe(String(1 / allLevels.length));
      expect(lms["cmi.core.score.min"]).toBe("0");
      expect(lms["cmi.core.score.max"]).toBe("1");
    });

    it("marks the course as passed with full score when all levels are passed", async () => {
      const lms = fakeLms();

      for (const level of allLevels) {
        await setScormLevelWpm(level.id, 40);
      }

      expect(lms["cmi.core.lesson_status"]).toBe("passed");
      expect(lms["cmi.core.score.raw"]).toBe("1");
    });
  });

  describe("saveScormLevelStats and getScormLevelStats", () => {
    it("saves and retrieves the same stats except tabs", async () => {
      const lms = fakeLms();

      const stats = makeStats("1");

      await saveScormLevelStats(stats);
      const retrieved = await getScormLevelStats("1");

      expect(retrieved).toEqual(stats);
    });

    it.fails(
      "keeps the Tabs field (known bug: Tabs is missing from SCORM short keys)",
      async () => {
        const lms = fakeLms();

        const stats = makeStats("1", { Tabs: 2 });
        await saveScormLevelStats(stats);
        const retrieved = await getScormLevelStats("1");

        expect(retrieved).toEqual(stats); // fails because Tabs is missing from retrieved
      },
    );

    it("keeps previously saved levels when saving a new level", async () => {
      const lms = fakeLms();

      const stats1 = makeStats("1", { WPM: 20 });
      const stats2 = makeStats("2", { WPM: 67 });

      await saveScormLevelStats(stats1);
      await saveScormLevelStats(stats2);

      const all = await getScormAllLevelStats();
      expect(all).toEqual({
        "1": stats1,
        "2": stats2,
      });
    });

    it("returns null when retrieving stats for a level that has not been saved", async () => {
      const lms = fakeLms();

      const retrieved = await getScormLevelStats("1");

      expect(retrieved).toBeNull();

      const stats = makeStats("1");
      await saveScormLevelStats(stats);

      const retrieved2 = await getScormLevelStats("2");
      expect(retrieved2).toBeNull();
    });

    it("fits within the SCORM suspend data limit of 4096 characters", async () => {
      const lms = fakeLms();

      // different values for every level to check compression
      for (const [i, level] of allLevels.entries()) {
        const stats = makeStats(level.id, {
          duration: Number((95.5 + i * 41.137).toFixed(3)),
          WPM: 25 + ((i * 7) % 90),
          Errors: (i * 13) % 150,
          Accuracy: Number((60 + ((i * 3.71) % 40)).toFixed(2)),
          earnedPoints: 1 + (i % 10),
          timestamp: new Date(
            Date.UTC(2026, 10, 1) + i * 86_399_123,
          ).toISOString(),
        });
        await saveScormLevelStats(stats);
      }

      expect(lms["cmi.suspend_data"].length).toBeLessThanOrEqual(4096);
    });

    it.fails(
      "updates the objective and course score before resolving (known bug: setScormLevelWpm is not awaited)",
      async () => {
        const lms = fakeLms();

        await saveScormLevelStats(makeStats("1", { WPM: 40 }));

        // without await the objective isn't created yet at this point: _count is still "0"
        expect(lms["cmi.objectives._count"]).toBe("1");
        expect(lms["cmi.objectives.0.id"]).toBe("1");
        expect(lms["cmi.objectives.0.status"]).toBe("passed");
        expect(lms["cmi.core.lesson_status"]).toBe("incomplete");
      },
    );
  });

  describe("total and session time", () => {
    it("reads total course time from cmi.core.total_time", async () => {
      const lms = fakeLms();
      const totalTime = "0001:23:45.67";
      lms["cmi.core.total_time"] = totalTime;

      expect(await getScormTotalTime()).toBe(totalTime);
    });

    it("saves session time to cmi.core.session_time", async () => {
      const lms = fakeLms();
      const sessionTime = "0000:12:34.56";

      await setScormSessionTime(sessionTime);

      expect(lms["cmi.core.session_time"]).toBe(sessionTime);
      expect(lms["cmi.core.total_time"]).toBeUndefined();
    });
  });
});
