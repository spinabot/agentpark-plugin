// Copyright (c) 2026 Spinabot Inc. All rights reserved. Use is governed by the Agent Park Plugin Licence in LICENSE.
// Agent Park for Claude Code: what a session did, as names and commands only, read on this computer.
//
// It decides which tool use is work (a file changed, a command that changed one, a test or build run that passed) and which only
// looked, and in which form a path, a command or the first request may leave: inside the project, secrets out, cut short. A file's
// contents and a command's output are never part of it; an output is read here only to tell whether a check passed.
import { redact } from "./redact.js";
import { RUNNER, shellCapture } from "./shell-capture.js";
/** The most of a file's path that is sent; the most of the first request a session note keeps. */
export const PATH_MAX = 300;
export const FIRST_REQUEST_MAX = 200;
/** A session note names at most this many changed files. */
export const NOTE_FILES_MAX = 8;
/** Claude Code's tools that change a file. */
export const CHANGE_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
/** The text as it may leave the computer: its secrets removed, at most `max` characters; null when the rules could not run. */
export function cleaned(words, max) {
    const result = redact(words);
    if (!result.ok)
        return null;
    return result.text.slice(0, max);
}
/** A file's path as it may leave the computer: inside the project, relative to it; outside it, the file's name alone. */
export function pathToSend(file, cwd) {
    const trimmed = file.trim();
    if (trimmed === "")
        return null;
    const base = cwd.replace(/[\\/]+$/, "");
    const inside = base !== "" && (trimmed.startsWith(`${base}/`) || trimmed.startsWith(`${base}\\`));
    const relative = inside ? trimmed.slice(base.length + 1) : /^([a-zA-Z]:)?[\\/]/.test(trimmed) || trimmed.startsWith("~") ? (trimmed.split(/[\\/]/).pop() ?? "") : trimmed;
    if (relative === "" || relative.split(/[\\/]/).includes(".."))
        return null;
    // One form on every computer: a Windows path's backslashes become slashes before it leaves.
    return cleaned(relative.replace(/\\/g, "/"), PATH_MAX);
}
/** The repository's name as owner/name (from Claude Code, else its origin's address), or null: never a path on this computer. */
export function repoNameOf(repo) {
    if (!repo)
        return null;
    if (repo.internal === true && typeof repo.name === "string" && /^[\w.-]+\/[\w.-]+$/.test(repo.name))
        return repo.name;
    const found = typeof repo.remote === "string" ? /[:/]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(repo.remote.trim()) : null;
    return found ? `${found[1]}/${found[2]}`.slice(0, 200) : null;
}
/** At most this many passing checks go in a work record. */
export const WORK_CHECKS_MAX = 3;
const FAILED = /FAILED \(|^FAIL[:\s]|^ERROR:|\b[1-9]\d* (failed|errors?)\b|Traceback \(most recent call last\)/m;
const PASSED = /^OK\b|\b\d+ passed\b|^ok\s|\bPASS\b|\btests? passed\b|^\s*Ran \d+ tests?/m;
/**
 * A command worth keeping for the next session in this repository: a test or build run (by its first word) whose run
 * passed, judged from its output here (never sent), or null. Only the command leaves, secrets removed, at most 200
 * characters; a piped run is judged by its output too.
 */
export function passingCheck(command, ran) {
    const run = command.trim();
    // A script is not a check: a heredoc or a command over several lines never becomes one.
    if (run === "" || /<<|\n/.test(run))
        return null;
    const segment = run.split(/&&|\|\||;|\|/).map(part => part.trim().replace(/^\(+/, "").replace(/\)+$/, "").trim()).find(part => RUNNER.test(part));
    if (segment === undefined)
        return null;
    // The runner's own words: no redirection, no path outside the project (an absolute path, a home, a parent folder).
    const check = segment.replace(/\s+\d?>>?\s*\S+|\s+\d>&\d/g, "").replace(/\s+/g, " ").trim();
    if (check.split(" ").some(word => /^(\/|~|\.\.\/)/.test(word) || word.includes("/../")))
        return null;
    if (!ran || typeof ran !== "object")
        return null;
    const result = ran;
    if (result.deny !== undefined || result.isError === true)
        return null;
    const record = (result.result && typeof result.result === "object" ? result.result : result);
    if (record.interrupted === true)
        return null;
    const output = `${typeof record.stdout === "string" ? record.stdout : ""}\n${typeof record.stderr === "string" ? record.stderr : ""}`;
    if (FAILED.test(output) || !PASSED.test(output))
        return null;
    return cleaned(check, 200);
}
/** How many changed files a conversation holds for its record (every one keeps its file out of the read list). */
const CHANGED_HELD_MAX = 200;
export function workState() { return { changed: [], read: new Map(), unverified: false }; }
/**
 * One tool use into the session's work (this plugin starts no program, so
 * Claude Code's changed files are its edit tools' exact paths (Edit, Write, MultiEdit, NotebookEdit) and what the command
 * reading names): a Bash command the reading cannot prove read-only, a sub-agent's or a failed one's too, makes the record
 * "not verified", since it may have changed files nobody named. `path` is already the path inside the project.
 */
export function workEvent(state, event, root) {
    if (event.tool === "Bash") {
        const seen = shellCapture(event.command ?? "", root);
        if (!seen.readOnly)
            state.unverified = true;
        if (event.agent === true || event.ok === false)
            return;
        for (const file of seen.read)
            state.read.set(file, (state.read.get(file) ?? 0) + 1);
        for (const file of seen.changed)
            if (!state.changed.includes(file) && state.changed.length < CHANGED_HELD_MAX)
                state.changed.push(file);
        return;
    }
    // any other tool that is not a known reader (an MCP filesystem or editing tool, a tool added later) may have written
    if (!CHANGE_TOOLS.has(event.tool) && !READ_TOOLS.has(event.tool) && !/^mcp__(?:plugin_agentpark_)?agentpark__/.test(event.tool)) {
        state.unverified = true;
        return;
    }
    if (event.path === undefined || event.ok === false)
        return;
    if (CHANGE_TOOLS.has(event.tool) && !state.changed.includes(event.path) && state.changed.length < CHANGED_HELD_MAX)
        state.changed.push(event.path);
    if (event.tool === "Read" && event.agent !== true)
        state.read.set(event.path, (state.read.get(event.path) ?? 0) + 1);
}
/** Claude Code's tools that change no file (Agent Park's own memory tools aside, which keep memory, not files). */
export const READ_TOOLS = new Set(["Read", "Glob", "Grep", "LS", "WebFetch", "WebSearch", "TodoWrite", "TodoRead", "Task", "Agent", "NotebookRead", "BashOutput",
    "KillShell", "KillBash", "ExitPlanMode", "AskUserQuestion", "ToolSearch", "ListMcpResourcesTool", "ReadMcpResourceTool", "Skill", "SlashCommand"]);
/**
 * A work record's two lists: the first files changed (at most NOTE_FILES_MAX) and the files read most, never one the session
 * changed, capped or not (an edited ninth file never stays in the read list).
 */
export function workLists(changed, read) {
    const edited = new Set(changed);
    return {
        changed: changed.slice(0, NOTE_FILES_MAX),
        read: [...read.entries()].filter(([file]) => !edited.has(file)).sort((a, b) => b[1] - a[1]).slice(0, NOTE_FILES_MAX).map(([file]) => file),
    };
}
