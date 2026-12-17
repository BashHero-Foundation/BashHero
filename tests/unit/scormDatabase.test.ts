import { describe, it, expect, afterEach, vi } from "vitest";
import {
  setScormLevelWpm,
  saveScormLevelStats,
  getScormLevelStats,
} from "@/app/scorm/scorm_database";
import { fakeLms } from "../helpers/fakeLms";
import { allLevels } from "@/app/levelsUtils";
import type { LevelStats } from "@/app/types";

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

      const stats: LevelStats = {
        levelId: "1",
        duration: 10,
        WPM: 30,
        Errors: 3,
        Accuracy: 67,
        earnedPoints: 5,
        timestamp: "2026-11-11T12:00:00.000Z",
      };

      await saveScormLevelStats(stats);
      const retrieved = await getScormLevelStats("1");

      expect(retrieved).toEqual(stats);
    });

    it.fails(
      "keeps the Tabs field (known bug: Tabs is missing from SCORM short keys)",
      async () => {
        const lms = fakeLms();

        const stats: LevelStats = {
          levelId: "1",
          duration: 10,
          WPM: 30,
          Errors: 3,
          Accuracy: 67,
          earnedPoints: 5,
          Tabs: 2,
          timestamp: "2026-11-11T12:00:00.000Z",
        };
        await saveScormLevelStats(stats);
        const retrieved = await getScormLevelStats("1");

        expect(retrieved).toEqual(stats); // fails because Tabs is missing from retrieved
      },
    );
  });
});
