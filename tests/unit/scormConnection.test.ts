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
    new Function(readFileSync("appstarter/connection.js", "utf8"))();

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

  describe("on page load", () => {
    it("connects to LMS when not connected yet", () => {
      window.dispatchEvent(new Event("load"));

      expect(pipwerks.SCORM.init).toHaveBeenCalled();
    });

    it("does not connect again when already connected", () => {
      pipwerks.SCORM.connection.isActive = true;

      window.dispatchEvent(new Event("load"));

      expect(pipwerks.SCORM.init).not.toHaveBeenCalled();
    });
  });

  describe("on page unload", () => {
    // known bug: handleUnLoad uses `SCORM.connection` instead of `pipwerks.SCORM.connection`.
    // SCORM is not defined, so it throws ReferenceError and save() / quit() never run.
    it.fails(
      "saves and disconnects from LMS (known bug: SCORM is not defined)",
      () => {
        pipwerks.SCORM.connection.isActive = true;

        // an exception in an event listener does not reach the test: the browser (jsdom)
        // reports it as an "error" event. Catch it here, otherwise Vitest reports an unhandled error.
        const errors: unknown[] = [];
        const onError = (event: ErrorEvent) => {
          errors.push(event.error);
          event.preventDefault();
        };
        window.addEventListener("error", onError);

        try {
          window.dispatchEvent(new Event("unload"));
        } finally {
          window.removeEventListener("error", onError);
        }

        expect(errors).toEqual([]);
        expect(pipwerks.SCORM.save).toHaveBeenCalled();
        expect(pipwerks.SCORM.quit).toHaveBeenCalled();
      },
    );
  });
});
