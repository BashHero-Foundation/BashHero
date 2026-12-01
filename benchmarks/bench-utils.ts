import { LevelStats, ScormStorageStruct } from "@/app/types";
import { existsSync, mkdirSync, writeFile } from "fs";

export type BenchmarkResult = {
    algorithm: string;
    experiment: string;
    xs: number[];
    ys: number[];
};

export function generateRandomLevelStats(levelIndex: number): LevelStats {
    const randomLevel: LevelStats = {
        levelId: levelIndex.toString(),
        duration: Number((10 + Math.random() * 150).toFixed(2)),
        WPM: 10 + Math.floor(Math.random() * 150),
        Errors: Math.floor(Math.random() * 150),
        Accuracy: Math.ceil(Math.random() * 100),
        timestamp: new Date(
            Math.floor(Math.random() * 2000000000000),
        ).toISOString(),
    };

    return randomLevel;
}

export function generateRandomScormStorageStruct(
    numberOfLevelStats: number,
): ScormStorageStruct {
    const scormStorageStruct: ScormStorageStruct = {};
    for (let i = 0; i < numberOfLevelStats; i++) {
        const randomLevelStats = generateRandomLevelStats(i);
        scormStorageStruct[randomLevelStats.levelId] = randomLevelStats;
    }
    return scormStorageStruct;
}

export function saveBenchmarkResult(
    filename: string,
    benchmarkResult: BenchmarkResult,
) {
    const resultsDir = "benchmark-results/";

    if (!existsSync(resultsDir)) {
        mkdirSync(resultsDir);
    }

    const benchmarkResultString = JSON.stringify(benchmarkResult);

    writeFile(resultsDir + filename, benchmarkResultString, (err) => {
        if (err) {
            console.error("Error writing file:", err);
        } else {
            console.log("File written successfully");
        }
    });
}

export type ScormStorageStructColumnar = {
    i: string[];
    d: number[];
    w: number[];
    e: number[];
    a: number[];
    t: string[];
};

export function ScormStorageStructToColumnar(
    storageStruct: ScormStorageStruct,
): ScormStorageStructColumnar {
    const columnar: ScormStorageStructColumnar = {
        i: [],
        d: [],
        w: [],
        e: [],
        a: [],
        t: [],
    };

    for (const level of Object.values(storageStruct)) {
        columnar.i.push(level.levelId);
        columnar.d.push(level.duration);
        columnar.w.push(level.WPM);
        columnar.e.push(level.Errors);
        columnar.a.push(level.Accuracy);
        columnar.t.push(level.timestamp);
    }

    return columnar;
}

export function ColumnarToScormStorageStruct(
    columnar: ScormStorageStructColumnar,
): ScormStorageStruct {
    const storageStruct: ScormStorageStruct = {};

    for (const [i, levelId] of columnar.i.entries()) {
        storageStruct[levelId] = {
            levelId,
            duration: columnar.d[i],
            WPM: columnar.w[i],
            Errors: columnar.e[i],
            Accuracy: columnar.a[i],
            timestamp: columnar.t[i],
        };
    }
    return storageStruct;
}
