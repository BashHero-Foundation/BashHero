import { LevelStats, ScormStorageStruct } from "@/app/types";

// needs additional tables in db
export async function getLtiTotalTime(): Promise<string> {
  throw new Error("not implemented yet");
}

// needs additional tables in db
export async function setLtiSessionTime(sessionTime: string) {
  throw new Error("not implemented yet");
}

export async function saveLtiLevelStats(stats: LevelStats) {
  await fetch(`${process.env.NEXT_PUBLIC_LTI_API_URL ?? ""}/api/results`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(stats),
  });
}

export async function getLtiLevelStats(
  levelId: string,
): Promise<LevelStats | null> {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_LTI_API_URL ?? ""}/api/results?levelId=${encodeURIComponent(levelId)}`,
    {
      method: "GET",
      credentials: "include",
    },
  );
  if (!response.ok) {
    return null;
  }
  return (await response.json()) as LevelStats;
}

export async function getLtiAllLevelStats(): Promise<ScormStorageStruct> {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_LTI_API_URL ?? ""}/api/results`,
    {
      method: "GET",
      credentials: "include",
    },
  );
  const results = (await response.json()) as LevelStats[];

  const allStats: ScormStorageStruct = {};

  for (const result of results) {
    if (!allStats[result.levelId]) {
      allStats[result.levelId] = result;
    }
  }

  return allStats;
}

export async function updateLtiGlobalScore() {
  throw new Error("not implemented yet");
}
