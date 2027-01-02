import { describe, it, expect } from "vitest";
import { useLevelMetrics } from "@/app/hooks/useLevelMetrics";

const commands = (...texts: string[]) => texts.map((text) => ({ text }));

describe("useLevelMetrics", () => {
  it("computes WPM using the 5-characters-per-word convention", () => {
    // 50 characters = 10 words, typed in 30 s = 0.5 min -> 20 WPM
    const result = useLevelMetrics({
      commands: commands("a".repeat(50)),
      duration: 30,
      errors: 0,
      typedChars: 50,
    });
    expect(result.WPM).toBe(20);
  });

  it("counts characters from all commands in the level", () => {
    // 2 commands x 25 characters = 50 characters in 60 s -> 10 WPM
    const result = useLevelMetrics({
      commands: commands("a".repeat(25), "b".repeat(25)),
      duration: 60,
      errors: 0,
      typedChars: 50,
    });
    expect(result.WPM).toBe(10);
  });

  it("does not lower WPM when part of the text was filled in with TAB", () => {
    // 50 characters in the level, only 20 typed by hand -> WPM still counts all 50
    const result = useLevelMetrics({
      commands: commands("a".repeat(50)),
      duration: 30,
      errors: 0,
      typedChars: 20,
    });
    expect(result.WPM).toBe(20);
  });

  it("returns 0 WPM when no time has passed, instead of dividing by zero", () => {
    const result = useLevelMetrics({
      commands: commands("ls"),
      duration: 0,
      errors: 0,
      typedChars: 2,
    });
    expect(result.WPM).toBe(0);
  });

  it("returns 0 WPM and 100% accuracy for a level without commands", () => {
    const result = useLevelMetrics({
      commands: [],
      duration: 10,
      errors: 0,
      typedChars: 0,
    });
    expect(result.WPM).toBe(0);
    expect(result.accuracy).toBe(100);
  });

  it("gives 100% accuracy when there are no errors", () => {
    const result = useLevelMetrics({
      commands: commands("cd .."),
      duration: 5,
      errors: 0,
      typedChars: 5,
    });
    expect(result.accuracy).toBe(100);
  });

  it("rounds accuracy to a whole percent", () => {
    // 1 error in 3 characters -> 66.67% -> 67%
    const result = useLevelMetrics({
      commands: commands("pwd"),
      duration: 5,
      errors: 1,
      typedChars: 3,
    });
    expect(result.accuracy).toBe(67);
  });

  it("never returns negative accuracy when errors exceed the number of characters", () => {
    const result = useLevelMetrics({
      commands: commands("ls"),
      duration: 5,
      errors: 10,
      typedChars: 2,
    });
    expect(result.accuracy).toBe(0);
  });

  it("counts errors properly", () => {
    const result = useLevelMetrics({
      commands: commands("ls"),
      duration: 5,
      errors: 3,
      typedChars: 2,
    });
    expect(result.errors).toBe(3);
  });
});
