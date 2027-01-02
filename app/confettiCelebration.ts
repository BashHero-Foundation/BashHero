import confetti from "canvas-confetti";

function areParticlesEnabled() {
    if (typeof window === "undefined") return true;
    return window.localStorage.getItem("particles") !== "false";
}

function playCompletionSound() {
    if (typeof window === "undefined") return;
    if (window.localStorage.getItem("sounds") === "false") return;

    const audio = new Audio("/sounds/level_victory.mp3");

    audio.volume = 0.3;
    audio.play().catch(() => {});
}

export function celebrateCompletion(
    points: number,
    maxPoints: number
) {
    const ratio = maxPoints > 0
        ? Math.min(1, Math.max(0, points / maxPoints))
        : 0;

    if (ratio < 0.61) return;

    // completion sound
    playCompletionSound();

    if (!areParticlesEnabled()) return;

    const particleCount = Math.round(50 + ratio * 100);

    confetti({
        particleCount,
        spread: 75 + ratio * 45,
        startVelocity: 25 + ratio * 15,
        gravity: 0.65,
        ticks: 300,
        scalar: 1.2,
        drift: 0,
        origin: { y: 0.6 },
        disableForReducedMotion: true,
    });

    if (ratio >= 1) {
        setTimeout(() => {
            if (!areParticlesEnabled()) return;

            confetti({
                particleCount: 100,
                spread: 110,
                startVelocity: 40,
                gravity: 0.5,
                ticks: 250,
                scalar: 1.1,
                origin: { x: 0.1, y: 0.7 },
                disableForReducedMotion: true,
            });

            confetti({
                particleCount: 100,
                spread: 110,
                startVelocity: 40,
                gravity: 0.5,
                ticks: 250,
                scalar: 1.1,
                origin: { x: 0.9, y: 0.7 },
                disableForReducedMotion: true,
            });
        }, 200);
    }
}