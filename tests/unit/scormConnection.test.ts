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
});
