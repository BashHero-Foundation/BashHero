import { describe, it, expect, afterEach, vi } from "vitest";
import { scormGet, scormSet } from "@/app/scorm/scorm_utils";

// sends an answer to the app, like connection.js does
function answer(id: string, message: string) {
  window.dispatchEvent(new MessageEvent("message", { data: { id, message } }));
}

describe("scorm_utils", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe.each([
    { name: "scormGet", send: () => scormGet("cmi.core.student_name") },
    {
      name: "scormSet",
      send: () => scormSet("cmi.core.session_time", "0000:12:34.56"),
    },
  ])("$name", ({ send }) => {
    it("ignores an answer with a different id", async () => {
      const post = vi.spyOn(window, "postMessage").mockImplementation(() => {});
      const promise = send();
      const id = post.mock.calls[0][0].id;
      answer("different-id", "wrong");
      answer(id, "correct");
      expect(await promise).toBe("correct");
    });
    it("correctly removes the event listener after receiving the answer", async () => {
      const post = vi.spyOn(window, "postMessage").mockImplementation(() => {});
      const add = vi.spyOn(window, "addEventListener");
      const remove = vi.spyOn(window, "removeEventListener");
      const promise = send();
      const listener = add.mock.calls[0][1];
      expect(remove).not.toHaveBeenCalled();
      const id = post.mock.calls[0][0].id;
      answer(id, "correct");
      expect(remove).toHaveBeenCalledWith("message", listener);
      expect(await promise).toBe("correct");
    });
  });
});
