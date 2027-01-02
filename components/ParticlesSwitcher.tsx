"use client";

import { useSyncExternalStore } from "react";

const PARTICLES_CHANGE_EVENT = "particles-change";

function subscribeToParticles(onChange: () => void) {
  window.addEventListener(PARTICLES_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(PARTICLES_CHANGE_EVENT, onChange);
}

function getParticlesSnapshot() {
  return localStorage.getItem("particles") !== "false";
}

function getServerParticlesSnapshot() {
  return true;
}

export default function ParticlesSwitcher() {
  const particlesEnabled = useSyncExternalStore(
    subscribeToParticles,
    getParticlesSnapshot,
    getServerParticlesSnapshot,
  );

  function handleParticlesChange(enabled: boolean) {
    localStorage.setItem("particles", enabled ? "true" : "false");
    window.dispatchEvent(new Event(PARTICLES_CHANGE_EVENT));
  }

  return (
    <label className="flex items-center gap-3 text-text-neutral cursor-pointer">
      <span
        className={`w-8 h-5 rounded-full p-1 transition-colors ${
          particlesEnabled
            ? "bg-btn-primary-bg"
            : "bg-badge-neutral-bg"
        }`}
      >
        <input
          type="checkbox"
          checked={particlesEnabled}
          onChange={(event) => handleParticlesChange(event.target.checked)}
          className="sr-only"
        />
        <span
          className={`block w-3 h-3 rounded-full bg-white shadow transition-transform ${
            particlesEnabled ? "translate-x-3" : "translate-x-0"
          }`}
        />
      </span>
      <span className="font-bold">
        {particlesEnabled ? "ON" : "OFF"}
      </span>
    </label>
  );
}
