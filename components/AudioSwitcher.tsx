"use client";

import { useSyncExternalStore } from "react";

const SOUNDS_CHANGE_EVENT = "sounds-change";

function subscribeToSounds(onChange: () => void) {
  window.addEventListener(SOUNDS_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(SOUNDS_CHANGE_EVENT, onChange);
}

function getSoundsSnapshot() {
  return localStorage.getItem("sounds") !== "false";
}

function getServerSoundsSnapshot() {
  return true;
}

export default function AudioSwitcher() {
  const soundsEnabled = useSyncExternalStore(
    subscribeToSounds,
    getSoundsSnapshot,
    getServerSoundsSnapshot,
  );

  function handleSoundsChange(enabled: boolean) {
    localStorage.setItem("sounds", enabled ? "true" : "false");
    window.dispatchEvent(new Event(SOUNDS_CHANGE_EVENT));
  }

  return (
    <label className="flex items-center gap-3 text-text-neutral cursor-pointer">
      <span
        className={`w-8 h-5 rounded-full p-1 transition-colors ${
          soundsEnabled
            ? "bg-btn-primary-bg"
            : "bg-badge-neutral-bg"
        }`}
      >
        <input
          type="checkbox"
          checked={soundsEnabled}
          onChange={(event) => handleSoundsChange(event.target.checked)}
          className="sr-only"
        />
        <span
          className={`block w-3 h-3 rounded-full bg-white shadow transition-transform ${
            soundsEnabled ? "translate-x-3" : "translate-x-0"
          }`}
        />
      </span>
      <span className="font-bold">
        {soundsEnabled ? "ON" : "OFF"}
      </span>
    </label>
  );
}
