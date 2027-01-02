import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { allLevels, chapters } from "@/app/levelsUtils";

// the game loads chapters from public/levels_manifest.json
const publicDir = join(process.cwd(), "public");
const manifest: string[] = JSON.parse(
  readFileSync(join(publicDir, "levels_manifest.json"), "utf-8"),
);

describe("level data", () => {
  it("contains at least one level", () => {
    expect(allLevels.length).toBeGreaterThan(0);
  });

  it("uses unique level ids across all chapters", () => {
    const ids = allLevels.map((level) => level.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses unique chapter ids", () => {
    const ids = chapters.map((chapter) => chapter.chapterId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("lists the same chapters in the manifest and in levelsUtils", () => {
    const manifestChapterIds = manifest.map(
      (path) =>
        JSON.parse(readFileSync(join(publicDir, path), "utf-8")).chapterId,
    );
    expect(manifestChapterIds).toEqual(
      chapters.map((chapter) => chapter.chapterId),
    );
  });

  describe.each(allLevels.map((level) => [level.id, level] as const))(
    "level %s",
    (_id, level) => {
      it("has at least one command", () => {
        expect(level.commands.length).toBeGreaterThan(0);
      });

      it("has commands that can be typed exactly as shown", () => {
        for (const command of level.commands) {
          expect(command.text, `command "${command.text}"`).toBe(
            command.text.trim(),
          );
        }
      });

      it("has sensible pass thresholds and points", () => {
        expect(level.points).toBeGreaterThan(0);
        if (level.category === "shortcuts") {
          // shortcut levels do not measure WPM, so they may not require any
          expect(level.min_wpm).toBeGreaterThanOrEqual(0);
        } else {
          expect(level.min_wpm).toBeGreaterThan(0);
        }
        expect(level.min_accuracy).toBeGreaterThanOrEqual(0);
        expect(level.min_accuracy).toBeLessThanOrEqual(100);
      });

      it("has a title, description and valid difficulty", () => {
        expect(level.title.trim()).not.toBe("");
        expect(level.description.trim()).not.toBe("");
        expect(["easy", "medium", "hard"]).toContain(level.difficulty);
      });
    },
  );
});
