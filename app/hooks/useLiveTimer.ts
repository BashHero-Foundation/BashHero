import { useEffect, useState } from "react";

export function useLiveTimer(startTime: number | null, isFinished: boolean, penaltyTime: number = 0) {
    const [liveTime, setLiveTime] = useState(0);

    useEffect(() => {
        if (!startTime || isFinished) {
            setLiveTime(0);
            return;
        }
        

        const interval = setInterval(() => {
            setLiveTime((Date.now() - startTime) / 1000 + penaltyTime);
        }, 100);

        return () => clearInterval(interval);
    }, [startTime, isFinished, penaltyTime]);

    return liveTime;
}