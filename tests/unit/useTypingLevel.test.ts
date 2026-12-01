import { describe, it, expect } from "vitest";
import { renderHook, act, type RenderHookResult } from "@testing-library/react";
import { useTypingLevel } from "@/app/hooks/useTypingLevel";
import type { Command } from "@/app/types";

const changeEvent = (value: string) =>
  ({ target: { value } }) as unknown as React.ChangeEvent<HTMLTextAreaElement>;

type Typing = ReturnType<typeof useTypingLevel>;
type Hook = RenderHookResult<Typing, unknown>;

// simulates user typing character by character
function type(hook: Hook, text: string) {
  for (let i = 1; i <= text.length; i++) {
    act(() => hook.result.current.handleChange(changeEvent(text.slice(0, i))));
  }
}

// easier setup for tests
function testSetup(...texts: string[]): Hook {
  const commands: Command[] = texts.map((text) => ({ text }));
  return renderHook(() => useTypingLevel(commands));
}

describe("useTypingLevel", () => {
  it("starts at the first command with empty input and no errors", () => {
    const hook = testSetup("ls");

    expect(hook.result.current.currentIndex).toBe(0);
    expect(hook.result.current.text).toBe("");
    expect(hook.result.current.errors).toBe(0);
  });

  it("does not count errors when every character is correct", () => {
    const hook = testSetup("ls -la");

    type(hook, "ls -l");
    expect(hook.result.current.errors).toBe(0);
  });

  it("counts every wrong character", () => {
    const hook = testSetup("pwd");

    type(hook, "pdw");
    expect(hook.result.current.errors).toBe(2);
  });

  it("keeps counted errors after deleting the wrong character", () => {
    const hook = testSetup("pwd");
    type(hook, "pd");
    act(() => hook.result.current.handleChange(changeEvent("p")));
    type(hook, "pwd");
    expect(hook.result.current.errors).toBe(1);
  });

  it("does not count deleting characters as an error", () => {
    const hook = testSetup("pwd");
    type(hook, "pw");
    act(() => hook.result.current.handleChange(changeEvent("p")));
    expect(hook.result.current.errors).toBe(0);
  });
});

