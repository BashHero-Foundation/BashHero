"use client";
import { useEffect, useState } from "react";
import { Chapter, Level, NavigateFn } from "./types";
import { TypingView } from "@/components/TypingView";
import StartView from "@/components/StartView";
import { StatsPageContent } from "@/components/StatsPageContent";
import Loading from "./loading";
import { GlobalStatsContent } from "@/components/GlobalStatsContent";
import { setSessionTime } from "@/components/persistentStats";

export default function Home() {
    const [levels, setLevels] = useState<Level[]>([]);
    const [chapters, setChapters] = useState<Chapter[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [selectedLevelId, setSelectedLevelId] = useState<string | null>(null);
    const [statsPage, setStatsPage] = useState<boolean>(false);
    const [sessionSeconds, setSessionSeconds] = useState(0);

    function addSessionTime(seconds: number) {
        setSessionSeconds((previous) => previous + seconds);
    }

    useEffect(() => {
        const hours = Math.floor(sessionSeconds / 3600);
        const minutes = Math.floor(sessionSeconds / 60) % 60;
        const wholeSeconds = Math.floor(sessionSeconds) % 60;
        const hundredths = (sessionSeconds * 100) % 100;

        const pad = (value: number) => String(value).padStart(2, "0");

        setSessionTime(
            `${pad(hours)}:${pad(minutes)}:${pad(wholeSeconds)}.${pad(hundredths)}`,
        );
    }, [sessionSeconds]);

    useEffect(() => {
        async function loadAllLevels() {
            setLoading(true);

            const manifestResponse = await fetch(`./levels_manifest.json`);
            const levelsPaths: string[] = await manifestResponse.json();

            const chapterData: Chapter[] = await Promise.all(
                levelsPaths.map(async (path) => {
                    const response = await fetch(path);
                    return response.json();
                }),
            );

            setChapters(chapterData);

            const allLevels = chapterData.flatMap((chapter) => chapter.levels);
            setLevels(allLevels);

            setLoading(false);
        }

        loadAllLevels();
    }, []);

    useEffect(() => {
        const handleHashChange = () => {
            const hash = window.location.hash.replace("#", "");
            const params = new URLSearchParams(hash);
            const levelId = params.get("levelId");
            const statsPage = params.get("statsPage");

            setSelectedLevelId(levelId);
            if (statsPage !== null && statsPage === "true") {
                setStatsPage(true);
            } else {
                setStatsPage(false);
            }
        };

        handleHashChange();

        window.addEventListener("hashchange", handleHashChange);
        return () => window.removeEventListener("hashchange", handleHashChange);
    }, []);

    const currentLevelIndex = levels.findIndex((t) => t.id === selectedLevelId);
    const currentLevel = levels[currentLevelIndex];

    let nextLevelId: string | null;
    if (currentLevelIndex + 1 < levels.length) {
        nextLevelId = levels[currentLevelIndex + 1].id;
    } else {
        nextLevelId = null;
    }

    const navigateFn: NavigateFn = {
        setLevelIdFn: setSelectedLevelId,
        setStatsPageFn: setStatsPage,
    };

    if (loading) {
        return <Loading />;
    }

    if (selectedLevelId === null && statsPage) {
        return (
            <GlobalStatsContent chapters={chapters} navigateFn={navigateFn} sessionSeconds={sessionSeconds} />
        );
    }

    if (selectedLevelId && currentLevel) {
        if (statsPage) {
            return (
                <StatsPageContent
                    level={currentLevel}
                    chapters={chapters}
                    navigateFn={navigateFn}
                />
            );
        } else {
            return (
                <TypingView
                    key={currentLevel.id}
                    level={currentLevel}
                    nextLevelId={nextLevelId}
                    chapters={chapters}
                    navigateFn={navigateFn}
                    addSessionTime={addSessionTime}
                />
            );
        }
    } else {
        return (
            <StartView firstLevelId={levels[0].id} navigateFn={navigateFn} />
        );
    }
}
