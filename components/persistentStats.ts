import {
    getScormAllLevelStats,
    getScormLevelStats,
    getScormTotalTime,
    saveScormLevelStats,
    setScormSessionTime,
} from "@/app/scorm/scorm_database";
import { GlobalStats, LevelStats } from "@/app/types";
import { allLevels } from "@/app/levelsUtils";


// HERE YOU CAN SET MOCKED STATS FOR LOCAL TESTS
// indices from 1: [1, 2, 5, 10, 22, ...]
const MOCK_LEVEL_INDICES = [1,2,3,4,5, 10, 11, 12, 13, 14, 15, 16, 17, 24,25,26,27,28,29];

const MOCK_LEVEL_STATS: Record<string, LevelStats> = Object.fromEntries(
    MOCK_LEVEL_INDICES.map((levelIndex, mockIndex) => {
        const level = allLevels[levelIndex - 1];
        if (!level) return null;

        return [level.id, {
                levelId: level.id,
                duration: 12 + mockIndex,
                WPM: 20 + mockIndex * 4,
                Errors: 20 + mockIndex,
                Accuracy: 90 - mockIndex * 2,
                earnedPoints: Math.round(level.points),
                timestamp: "2026-01-01T00:00:00.000Z",
        }] as [string, LevelStats];
    }).filter((entry): entry is [string, LevelStats] => entry !== null),
);

function isLocalMode(): boolean {
    return process.env.NEXT_PUBLIC_SCORM !== "true";
}

export async function getGlobalStats(): Promise<GlobalStats> {
    const allStats: Record<string, LevelStats> = await getAllLevelStats();
    const allStatsList: LevelStats[] = Object.values(allStats);

    const statsWithWpm = allStatsList.filter((stat) => stat.WPM !== -1);
    const statsWithErrors = allStatsList.filter((stat) => stat.Errors !== -1);
    const statsWithAccuracy = allStatsList.filter((stat) => stat.Accuracy !== -1);

    if (allStatsList.length === 0) {
        return {
            levelsCompleted: 0,
            totalDuration: 0,
            averageWPM: 0,
            totalErrors: 0,
            averageAccuracy: 0,
        };
    }

    return {
        levelsCompleted: allStatsList.length,

        totalDuration: allStatsList.reduce(
            (sum, stat) => sum + stat.duration,
            0,
        ),

        averageWPM: Math.round(
        statsWithWpm.reduce((sum, stat) => sum + stat.WPM, 0) /
        (statsWithWpm.length || 1)
        ),

        totalErrors: statsWithErrors.reduce(
        (sum, stat) => sum + stat.Errors,
        0
        ),

        averageAccuracy: Math.round(
        statsWithAccuracy.reduce((sum, stat) => sum + stat.Accuracy, 0) /
        (statsWithAccuracy.length || 1)
        ),
    };
}

export async function getLevelStats(
    levelId: string,
): Promise<LevelStats | null> {
    if (isLocalMode()) {
        return MOCK_LEVEL_STATS[levelId] ?? null;
    }

    const savedStats = await getScormLevelStats(levelId);
    if (savedStats) {
        return savedStats;
    }
    return null;
}

export const LEVEL_PROGRESS_EVENT = "level-progress-changed";

export async function saveLevelStats(stats: LevelStats) {
    await saveScormLevelStats(stats);
    window.dispatchEvent(new Event(LEVEL_PROGRESS_EVENT));
}
// saved stats keep the best attempt, so a worse retry doesn't remove it
export function isLevelPassed(
    level: { id: string; points: number },
    allStats: Record<string, LevelStats>,
): boolean {
    return getLevelStatus(level, allStats) === "passed";
}

export type LevelStatus = "passed" | "partial" | "none";

export function getLevelStatus(
    level: { id: string; points: number },
    allStats: Record<string, LevelStats>,
): LevelStatus {
    const stats = allStats[level.id];
    if (stats === undefined) return "none";
    if (typeof stats.earnedPoints === "number" && stats.earnedPoints >= level.points) return "passed";
    return "partial";
}

export async function getAllLevelStats(): Promise<Record<string, LevelStats>> {
    if (isLocalMode()) {
        return { ...MOCK_LEVEL_STATS };
    }

    const allStats = await getScormAllLevelStats();
    return allStats;
}

export async function getTotalTime(): Promise<string> {
    return getScormTotalTime();
}

export async function getTotalTimeSeconds(): Promise<number> {
    const totalTime = await getScormTotalTime();

    const [hours, minutes, seconds] = totalTime.split(":").map(Number);

    return hours * 3600 + minutes * 60 + seconds;
}

export async function setSessionTime(sessionTime: string) {
    await setScormSessionTime(sessionTime)
}
