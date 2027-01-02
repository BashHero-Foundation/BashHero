"use client";

import { useEffect, useRef, useState } from "react";
import { Timer } from "lucide-react";

type LiveTimerObjectProps = {
    penaltyTime: number;
    timeLabel: string;
};

export default function LiveTimerObject({ penaltyTime, timeLabel }: LiveTimerObjectProps) {
    const [feedback, setFeedback] = useState({
        penaltyTime,
        version: 0,
        amount: 0,
    });
    
    const previousPenaltyTime = useRef(penaltyTime);

    useEffect(() => {
        const previous = previousPenaltyTime.current;
        previousPenaltyTime.current = penaltyTime;

        if (penaltyTime > previous) {
            setFeedback((current) => ({
                penaltyTime,
                version: current.version + 1,
                amount: penaltyTime - previous,
            }));
        } else if (penaltyTime < previous) {
            setFeedback({
                penaltyTime,
                version: 0,
                amount: 0,
            });
        }
    }, [penaltyTime]);

    useEffect(() => {
        if (feedback.amount === 0) return;

        const timeout = window.setTimeout(() => {
            setFeedback((current) => ({ ...current, amount: 0 }));
        }, 650);

        return () => window.clearTimeout(timeout);
    }, [feedback.amount, feedback.version]);

    return (
        <div className={`relative inline-flex items-center gap-3 ${feedback.amount > 0 ? "text-terminal-wrong" : "text-text-neutral"} transition-colors duration-300 motion-reduce:transition-none`}>
            <span
                key={feedback.version}
                className={`inline-block ${feedback.amount > 0 ? "penalty-shake" : ""}`}
            >
                <Timer size={25} strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="leading-none">{timeLabel}</span>
            {feedback.amount > 0 && (
                <span
                    key={`feedback-${feedback.version}`}
                    role="status"
                    aria-live="polite"
                    className="penalty-float pointer-events-none absolute -right-1 -top-5 z-10 text-xs font-bold text-terminal-wrong"
                >
                    +{feedback.amount}s
                </span>
            )}
        </div>
    );
}
