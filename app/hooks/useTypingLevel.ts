"use client";
import { useState } from "react";
import { Command } from "../types";
import { normalizePath, getDirectoryNode, getPrefix, getAutocompleteMatches, getCommandMatches, getCommandContext } from "../autocompleteMatches";
import { mockFileSystem, homeDirectory } from "../types/mockFileSystem";
import { pathCommands } from "../commandOptions";

export function useTypingLevel(commands: Command[], autocompleteEnabled = true, addSessionTime?: (seconds: number) => void) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [resetCount, setResetCount] = useState(0);
    const [text, setText] = useState(commands[0]?.initialText ?? "");
    const [startTime, setStartTime] = useState<number | null>(null);
    const [duration, setDuration] = useState(0);
    const [penaltyTime, setPenaltyTime] = useState(0);
    const [errors, setErrors] = useState(0);
    const [typedChars, setTypedChars] = useState(0);
    const [tabCount, setTabCount] = useState(0);
    const [currentDirectory, setCurrentDirectory] = useState(homeDirectory);

    const currentCommand = commands[currentIndex];
    const targetText = currentCommand?.text || "";

    const isFinished = currentIndex >= commands.length || (currentIndex === commands.length - 1 && duration > 0);

    const addPenaltyTime = (seconds: number) => {
        if (startTime === null || isFinished) return;
        setPenaltyTime(prev => prev + seconds);
    };

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        if (isFinished || !currentCommand) return; // do not allow to change text if level is finished

        const newText = e.target.value;

        if (newText.length > 2 * targetText.length) return; // not allow to write more

        // start with first character
        if (startTime === null) {
            setStartTime(Date.now());
        }

        if (newText.length > text.length) {

            const newCharIndex = newText.length - 1;
            const typedChar = newText[newCharIndex];
            const expectedChar = currentCommand.text[newCharIndex];

            if (typedChar !== expectedChar) {
                setErrors(prev => prev + 1);
            }

            setTypedChars(prev => prev + (newText.length - text.length));
        }

        setText(newText);
    };

    // TAB AUTOCOMPLETE
    const handleAutocomplete = () => {
        if (!autocompleteEnabled || isFinished || !currentCommand || text.length === 0) return;

        // start of actual word
        const lastSpaceIndex = text.lastIndexOf(" ");
        const lastPipeIndex = text.lastIndexOf("|");

        const wordStart = Math.max(lastSpaceIndex, lastPipeIndex) + 1;
        const currentWord = text.slice(wordStart);

        // do not complete command arguments
        if (currentWord.startsWith("-")) {
            return;
        }

        if (currentWord.length === 0) return;

        const { isCommand, commandName } = getCommandContext(text);


        // COMMANDS
        if (isCommand && !currentWord.includes("/")) {
            const matches = getCommandMatches(currentWord);

            if (matches.length === 0) return;

            // one match: complete whole word
            // many matches: complete only prefix
            const completion =
                matches.length === 1
                    ? matches[0]
                    : getPrefix(matches);

            // works with pipes (|)
            const completedText = text.slice(0, wordStart) + completion;

            if (completion.length > currentWord.length) {
                setText(completedText);
                setTabCount(prev => prev + 1);
            }

            return;
        }

        // --- FILE SYSTEM ---
        if (!pathCommands.includes(commandName) && !(isCommand && currentWord.includes("/"))) {
            return;
        }

        const matches = getAutocompleteMatches(text, currentDirectory);

        if (matches.length === 0) return;

        const lastSlashIndex = currentWord.lastIndexOf("/");
        const currentFragment = currentWord.slice(lastSlashIndex + 1);

        // one match: complete whole word
        // many matches: complete only prefix
        const completion =
            matches.length === 1
                ? matches[0]
                : getPrefix(matches);


        if (completion.startsWith(currentFragment) && completion.length > currentFragment.length) {
            const pathPrefix =
            lastSlashIndex === -1
                ? ""
                : currentWord.slice(0, lastSlashIndex + 1);

            const completedWord = pathPrefix + completion;
            const newText = text.slice(0, wordStart) + completedWord;

            if (newText !== text) {
                setText(newText);
                setTabCount(prev => prev + 1);
            }
        }

        return;

        }


    // return matches - current directories and commands
    const getCurrentAutocompleteMatches = () => {
        if (!autocompleteEnabled || !text) return [];

        const lastSpaceIndex = text.lastIndexOf(" ");
        const lastPipeIndex = text.lastIndexOf("|");

        const wordStart = Math.max(lastSpaceIndex, lastPipeIndex) + 1;
        const currentWord = text.slice(wordStart);

        if (!currentWord || currentWord.startsWith("-")) return [];

        const { isCommand, commandName } = getCommandContext(text);

        if (isCommand && !currentWord.includes("/")) {
            return getCommandMatches(currentWord);
        }

        // autocomplete for commands allowed to have paths
        if (!pathCommands.includes(commandName) && !(isCommand && currentWord.includes("/"))) {
            return [];
        }

        return getAutocompleteMatches(text, currentDirectory);
    };


    const handleEnter = () => {
        if (isFinished || !currentCommand) return; //  not allow to change text if finished

        // -------  text.trim() will allow spaces at end of text ------
        if (text !== targetText) return; // nothing when not correct

        // check is it cd command
        const cdMatch = targetText.match(/^cd(?:\s+(.+))?$/);

        if (cdMatch) {
        const destination = cdMatch[1] ?? homeDirectory;

        const nextDirectory = normalizePath(
            destination.startsWith("/") || destination.startsWith("~")
                ? destination
                : `${currentDirectory}/${destination}`
        );

        // change directory if exists
        const directoryNode = getDirectoryNode(
            nextDirectory,
            mockFileSystem
        );

        if (directoryNode) {
            setCurrentDirectory(nextDirectory);
        }
    }

        if (currentIndex < commands.length - 1) {
            // next command
            const nextIndex = currentIndex + 1;
            setCurrentIndex(nextIndex);
            setText(commands[nextIndex].initialText ?? "");
            } else {
            // end of level
                if (startTime !== null) {
                    const end = Date.now();
                    const elapsed_seconds = Number(((end - startTime) / 1000).toFixed(2));

                    setDuration(elapsed_seconds);
                    addSessionTime?.(elapsed_seconds);
                }
            }

    };

    const reset = () => {
        setText(commands[0]?.initialText ?? "");
        setCurrentIndex(0);
        setResetCount(prev => prev + 1);
        setStartTime(null);
        setDuration(0);
        setPenaltyTime(0);
        setErrors(0);
        setTypedChars(0);
        setTabCount(0);
        setCurrentDirectory(homeDirectory);
    };

    return {
        text,
        errors,
        typedChars,
        tabCount,
        currentDirectory,
        getCurrentAutocompleteMatches,
        handleChange,
        handleEnter,
        handleAutocomplete,
        addPenaltyTime,
        reset,
        duration,
        penaltyTime,
        startTime,
        currentCommand,
        currentIndex,
        resetCount,
        totalCommands: commands.length,
        isFinished
    };
}
