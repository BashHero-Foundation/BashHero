import { vi } from "vitest";

// Fake LMS: pretends to be appstarter/connection.js.
// data is kept in a plain object { "cmi.field": "value" } that the test can read.
export function fakeLms() {
  const data: Record<string, string> = { "cmi.objectives._count": "0" };

  // in tests there is no parent page, so window.parent === window
  vi.spyOn(window, "postMessage").mockImplementation((message: any) => {
    const { type, id, payload } = message;
    if (type === "LOG") return;

    if (type === "SET") {
      data[payload.field] = payload.value;

      // a real LMS counts objectives itself: setting the next cmi.objectives.N.id adds one
      const count = data["cmi.objectives._count"];
      if (payload.field === `cmi.objectives.${count}.id`) {
        data["cmi.objectives._count"] = String(Number(count) + 1);
      }
    }

    // answer like connection.js does: { id, message }
    const answer = type === "GET" ? (data[payload.field] ?? "") : "ok";
    // answer asynchronously like real postMessage 
    // microtask instead of previous setTimeout keeps tests fast
    queueMicrotask(() =>
      window.dispatchEvent(
        new MessageEvent("message", { data: { id, message: answer } }),
      ),
    );
  });

  return data;
}
