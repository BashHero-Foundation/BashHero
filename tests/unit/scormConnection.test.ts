import { describe, it, expect, vi, beforeAll, beforeEach } from "vitest";
import { readFileSync } from "node:fs";

// fake pipwerks: the SCORM library that connection.js talks to
const pipwerks = {
  SCORM: {
    version: "",
    connection: { isActive: false },
    init: vi.fn(() => true),
    get: vi.fn(),
    set: vi.fn(),
    save: vi.fn(),
    quit: vi.fn(() => true),
  },
};

let replyToGame: ReturnType<typeof vi.spyOn>;
let initCallsOnScriptLoad = 0;

// simulates the game (iframe) sending a message to connection.js
function sendFromGame(type: string, field: string, value = "") {
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { type, id: "request-1", payload: { field, value } },
    }),
  );
}

describe("connection.js", () => {
  beforeAll(() => {
    (globalThis as any).pipwerks = pipwerks;
    document.body.innerHTML = '<iframe id="app-iframe"></iframe>';

    // connection.js is a plain script, not a module: run its code like a <script> tag would
    const consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});
    new Function(readFileSync("appstarter/connection.js", "utf8"))();
    consoleLog.mockRestore();
    // the script connects as soon as it runs, remember it before beforeEach clears the mocks
    initCallsOnScriptLoad = pipwerks.SCORM.init.mock.calls.length;

    const iframe = document.getElementById("app-iframe") as HTMLIFrameElement;
    replyToGame = vi
      .spyOn(iframe.contentWindow!, "postMessage")
      .mockImplementation(() => {});
  });

  beforeEach(() => {
    vi.clearAllMocks();
    pipwerks.SCORM.connection.isActive = false;
  });

  it("forwards SET to LMS, saves it and confirms to the game", () => {
    sendFromGame("SET", "cmi.core.lesson_status", "passed");

    expect(pipwerks.SCORM.set).toHaveBeenCalledWith(
      "cmi.core.lesson_status",
      "passed",
    );
    expect(pipwerks.SCORM.save).toHaveBeenCalled();
    expect(replyToGame).toHaveBeenCalledWith({
      id: "request-1",
      message: "ok",
    });
  });

  it("reads GET from LMS and sends the value back to the game without saving", () => {
    pipwerks.SCORM.get.mockReturnValueOnce("Jan Kowalski");

    sendFromGame("GET", "cmi.core.student_name");

    expect(pipwerks.SCORM.get).toHaveBeenCalledWith("cmi.core.student_name");
    expect(replyToGame).toHaveBeenCalledWith({
      id: "request-1",
      message: "Jan Kowalski",
    });
    expect(pipwerks.SCORM.save).not.toHaveBeenCalled();
  });

  it("only logs LOG messages, without touching LMS or answering the game", () => {
    const consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});

    sendFromGame("LOG", "some text", "some text");

    expect(consoleLog).toHaveBeenCalledWith("IFrame Log: ", "some text");
    expect(pipwerks.SCORM.set).not.toHaveBeenCalled();
    expect(pipwerks.SCORM.get).not.toHaveBeenCalled();
    expect(pipwerks.SCORM.save).not.toHaveBeenCalled();
    expect(replyToGame).not.toHaveBeenCalled();

    consoleLog.mockRestore();
  });

  it("connects to LMS once, as soon as the script is loaded", () => {
    expect(initCallsOnScriptLoad).toBe(1);
  });

  // persisted: true means the page only goes to the back/forward cache and can come back
  describe("on page hide", () => {
    it("disconnects from LMS when the page is closed", () => {
      pipwerks.SCORM.connection.isActive = true;

      window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: false }));

      // in SCORM 1.2 quit() saves the data itself before LMSFinish, so no separate save() is needed
      expect(pipwerks.SCORM.quit).toHaveBeenCalled();
    });

    it("stays connected when the page only goes to the back/forward cache", () => {
      pipwerks.SCORM.connection.isActive = true;

      window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));

      expect(pipwerks.SCORM.quit).not.toHaveBeenCalled();
    });

    it("does nothing when not connected to LMS", () => {
      window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: false }));

      expect(pipwerks.SCORM.quit).not.toHaveBeenCalled();
    });
  });
});
