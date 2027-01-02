import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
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

// simulates pressing enter
function pressEnter(hook: Hook) {
    act(() => hook.result.current.handleEnter());
}

describe("useTypingLevel", () => {
    it("starts at the first command with empty input and no errors", () => {
        const hook = testSetup("ls");

        expect(hook.result.current.currentIndex).toBe(0);
        expect(hook.result.current.text).toBe("");
        expect(hook.result.current.errors).toBe(0);
    });
    describe("error counting", () => {

        it("does not count errors when every character is correct", () => {
            const hook = testSetup("ls -la");

            type(hook, "ls -la");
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

    describe("moving between commands", () => {
        it("does not accept a command that does not match exactly", () => {
            const hook = testSetup("cd ..", "ls");
            type(hook, "cd .");
            pressEnter(hook);
            expect(hook.result.current.currentIndex).toBe(0);
            expect(hook.result.current.text).toBe("cd .");
        });

        it("moves to the next command and clears the input after a correct command", () => {
            const hook = testSetup("cd ..", "ls");
            type(hook, "cd ..");
            pressEnter(hook);
            expect(hook.result.current.currentIndex).toBe(1);
            expect(hook.result.current.text).toBe("");
            expect(hook.result.current.currentCommand.text).toBe("ls");
        });

        it("blocks input longer than 2x the length", () => {
            const hook = testSetup("ls");
            type(hook, "abcd");
            act(() => hook.result.current.handleChange(changeEvent("abcde")));
            expect(hook.result.current.text).toBe("abcd");
        });
    });

    describe("timing and level finishing", () => {
        // fake timers to simulate time passing
        beforeEach(() => {
            vi.useFakeTimers();
            vi.setSystemTime(1_000);
        });

        // resetting to real timers after each test
        afterEach(() => {
            vi.useRealTimers();
        });

        it("starts the timer on the first character typed", () => {
            const hook = testSetup("ls");
            expect(hook.result.current.startTime).toBeNull();

            vi.setSystemTime(2_000);
            type(hook, "l");
            expect(hook.result.current.startTime).toBe(2_000);
        });

        it("measures time from first character to last enter press", () => {
            const hook = testSetup("cd ..", "ls");
            type(hook, "cd ..");
            pressEnter(hook);
            type(hook, "ls");
            vi.setSystemTime(3_000);
            pressEnter(hook);
            expect(hook.result.current.duration).toBe(2.0);
        });
    });

    describe("resetting the level", () => {
        // fake timers to simulate time passing
        beforeEach(() => {
            vi.useFakeTimers();
            vi.setSystemTime(1_000);
        });

        // resetting to real timers after each test
        afterEach(() => {
            vi.useRealTimers();
        });

        it("returns a finished level to its initial state", () => {
            const hook = testSetup("cd ..", "ls");
            type(hook, "cd ..");
            pressEnter(hook);
            type(hook, "ls");
            vi.setSystemTime(3_000);
            pressEnter(hook);
            expect(hook.result.current.isFinished).toBe(true);

            act(() => hook.result.current.reset());

            expect(hook.result.current.currentIndex).toBe(0);
            expect(hook.result.current.text).toBe("");
            expect(hook.result.current.startTime).toBeNull();
            expect(hook.result.current.duration).toBe(0);
            expect(hook.result.current.isFinished).toBe(false);
        });

        it("clears the error count when resetting", () => {
            const hook = testSetup("pwd");
            type(hook, "pdw");
            expect(hook.result.current.errors).toBe(2);

            act(() => hook.result.current.reset());

            expect(hook.result.current.errors).toBe(0);
        });
    });
});