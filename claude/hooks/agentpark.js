// Copyright (c) 2026 Spinabot Inc. All rights reserved. Use is governed by the Agent Park Plugin Licence in LICENSE.
// Agent Park for Claude Code: this plugin's mod, the code Claude Code runs inside itself.
//
// It starts no program, reads or writes no file, and opens no address of its own. Every call to Agent Park goes
// through Claude Code's own connection to the server in this plugin's .mcp.json (https://app.agentpark.si/mcp), signed in
// once from /mcp; this code never sees a token. Agent Park's server decides what memory, if any, a prompt or a file gets,
// and writes your figures: nothing here ranks, prices or counts.
//
// What leaves your computer, and when (the README says the same, under "What this plugin runs, sends and stores"):
//   - each prompt you type: its first 2,000 characters, after the secrets in them are removed here (lib/redact.js),
//     so Agent Park can find what your workspace's memory holds for it;
//   - when Claude opens or changes a file (`file_memory` on): that file's path inside your project, never its contents;
//   - after each turn: numbers only (the turn's token counts and model, your plan's usage percentages), for your figures;
//   - at a session's start: this plugin's and Claude Code's versions, your `ruleset` option and the repository's name
//     (owner/name), so Agent Park can add the last handoff saved for it;
//   - only when you turned session notes on in Agent Park: at a turn's end when it changed, a compaction and the session's end, a short note: the
//     folder's name, your first request (secrets removed, 200 characters), how many requests, and the names of up to eight
//     files Claude changed.
// Never a file's contents, a command's output or Claude's answers.
//
// What it shows you (each can be turned off in /config): a status row above the prompt (your workspace, what Agent Park
// is doing, your figures), what Agent Park is doing beside the spinner, a dim line under an answer that memory went with,
// and a short tour the first time (/agentpark:tour replays it). Claude never reads any of them.
//
// What it changes in your session: the memory Agent Park returns goes with that prompt or file (marked as Agent Park's,
// for Claude only), and Agent Park's working conventions go with the first prompt of a conversation only when you set
// `ruleset` to on (off by default from 1.1.1). This plugin holds no conversation out to measure: every conversation gets
// what Agent Park adds.
import { CALL_TIMEOUT_MS, CHANNEL_TOOLS, call, connect, strings, text } from "./lib/channel.js";
import { redact } from "./lib/redact.js";
/** This plugin's version, as its plugin.json states it. */
export const VERSION = "1.1.2";
/** The most of one prompt that is sent, after its secrets are removed. */
export const PROMPT_MAX = 2_000;
/** The most of a file's path that is sent; the most of the first request a session note keeps. */
export const PATH_MAX = 300;
export const FIRST_REQUEST_MAX = 200;
/** A session note names at most this many changed files. */
export const NOTE_FILES_MAX = 8;
/** The block name the working conventions go under in the first message's context. */
export const CONVENTIONS_BLOCK = "agentparkConventions";
/** Who may type a prompt that memory is looked up for: a person, never a tool, a task or another agent. */
const PERSON_ORIGINS = new Set(["composer", "bridge", "sdk", "slack-ping"]);
/** The full Agent Park plugin, installed from Agent Park's own site: where it runs, this copy stands aside. */
const FULL_PLUGIN_ID = "agentpark@agentpark";
/** Claude Code's tools that open a file (memory may be looked up for it) and those that change one (a note names it). */
const FILE_TOOLS = new Set(["Read", "Edit", "Write", "MultiEdit", "NotebookEdit"]);
const CHANGE_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
/** The tour: one hint under the status row per step, about what is right above it. Shown once per computer. */
export const TOUR_VERSION = 1;
export const TOUR = Object.freeze([
    "This row is Agent Park: ● connected, your workspace and your figures, then what memory is doing right now",
    "Before each prompt Agent Park adds what your workspace's memory holds for it; a dim line under the answer says when",
    "Ask Claude to remember, forget, hand off, or for a standup or a timeline · /agentpark:usage for your figures · /agentpark:tour replays this",
]);
/** The lines this plugin shows you. Claude never reads them. */
export const WORDS = Object.freeze({
    connect: "Agent Park: not connected. Connect it once: run /mcp, choose agentpark, then Authenticate.",
    connectShort: "not connected · /mcp, agentpark, Authenticate",
    off: "Agent Park: its server is turned off in this Claude Code (/mcp).",
    failed: "Agent Park: could not reach Agent Park just now. Your memory tools come back when it answers.",
    older: "Agent Park: connected. Automatic memory needs a newer Agent Park server; the memory tools work.",
    standAside: "Agent Park: the full Agent Park plugin runs on this computer, so this copy stays quiet.",
    signIn: "Connect Agent Park once from /mcp: choose agentpark, then Authenticate, and sign in on agentpark.si in the browser that opens. Only sign in on agentpark.si.",
    workspace: (name) => `This connection uses your Agent Park workspace ${name}. To use another workspace, sign in again from /mcp (choose agentpark, then Authenticate) and pick it there.`,
    noWorkspace: "Agent Park is not connected yet, so no workspace is in use. Connect it from /mcp: choose agentpark, then Authenticate.",
    figuresLater: "Agent Park did not answer with your figures just now. Try /agentpark:usage again in a moment.",
    tourOn: "Agent Park: the tour is on the status row above the prompt.",
    tourDone: "That is the tour · /agentpark:tour replays it",
    tourAsLines: (steps) => `Agent Park: ${steps.join(" · ")}`,
    answerLine: (notes, files, workspace) => {
        const parts = [...(notes > 0 ? [`${notes} ${notes === 1 ? "note" : "notes"} for your prompt`] : []), ...(files > 0 ? [`${files} for files Claude opened`] : [])];
        return `Agent Park memory from ${workspace || "your workspace"}: ${parts.join(", ")}`;
    },
});
/** What Agent Park is doing, as the status row and the spinner say it. */
export const ACTIVITY = Object.freeze({ starting: "starting", recalling: "recalling", file: "looking up a file", saving: "saving a session note" });
// What one Claude Code process holds. A conversation's state is keyed by its id, so a /clear starts clean.
let options = { ruleset: "off", statusRow: true, spinner: true, answerLine: true, tour: true, fileMemory: true };
let connection = null;
let started = null;
let standsAside = false;
let olderServer = false;
let repoName = null;
/** The status row's main text when nothing else says more (not connected, a reason the server gave). */
let notice = "";
/** What Agent Park is doing now (status row and spinner), or "". */
let activity = "";
/** Settings reads run (Claude Code's own, at a start): where an organization holds them back, so is `prompt.context`. */
let contextHooksRun = false;
/** The tour's step on the status row, -1 when it is not showing; whether this computer's store was read for it. */
let tourStep = -1;
let tourChecked = false;
const conversations = new Map();
const isOn = (value) => String(value ?? "").trim().toLowerCase() === "on";
const isOff = (value) => String(value ?? "").trim().toLowerCase() === "off";
/** The options as Claude Code hands them: `ruleset` is off unless set to on (from 1.1.1); every display option is on unless set to off. */
export function readOptions(raw) {
    const value = (raw && typeof raw === "object" ? raw : {});
    const onUnlessOff = (field) => !isOff(value[field]) && value[field] !== false;
    return {
        ruleset: isOn(value.ruleset) ? "on" : "off",
        statusRow: onUnlessOff("status_row"), spinner: onUnlessOff("spinner"), answerLine: onUnlessOff("answer_line"), tour: onUnlessOff("tour"), fileMemory: onUnlessOff("file_memory"),
    };
}
/** The words a person typed for this prompt, or null when nobody typed it (a tool, a task, another agent, a bare command). */
export function personText(e) {
    if (e.agentId !== undefined && e.agentId !== null)
        return null;
    if (e.isMeta === true)
        return null;
    const kind = e.origin && typeof e.origin === "object" ? e.origin.kind : undefined;
    if (kind !== undefined && !(typeof kind === "string" && PERSON_ORIGINS.has(kind)) && !(kind === "plugin" && e.origin?.asUser === true))
        return null;
    const words = e.command ? e.command.args : e.text;
    const trimmed = typeof words === "string" ? words.trim() : "";
    return trimmed === "" ? null : trimmed;
}
/** The text as it may leave the computer: its secrets removed, at most `max` characters; null when the rules could not run. */
export function cleaned(words, max) {
    const result = redact(words);
    if (!result.ok)
        return null;
    return result.text.slice(0, max);
}
/** The prompt as it may leave the computer. */
export function promptToSend(words) {
    return cleaned(words, PROMPT_MAX);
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
/** This conversation's state. */
function conversationOf(session) {
    let held = conversations.get(session);
    if (held === undefined) {
        held = { keys: new Set(), files: new Set(), changed: [], first: null, firstAt: 0, requests: 0, conventionsSent: false, startSent: false, lastNote: "", turnNotes: 0, turnFiles: 0 };
        conversations.set(session, held);
    }
    return held;
}
/** Whether the full Agent Park plugin is turned on for this Claude Code (then this copy stands aside). */
async function fullPluginOn($) {
    try {
        const settings = await $.settings.read();
        return settings?.enabledPlugins?.[FULL_PLUGIN_ID] === true;
    }
    catch {
        return false;
    }
}
/** Claude Code's version, as plain text ("" when it cannot say). */
async function hostVersion($) {
    try {
        const answer = await $.session.version();
        return typeof answer === "string" ? answer : String(answer?.version ?? "");
    }
    catch {
        return "";
    }
}
/** Redraws what this plugin draws (the status row, the spinner). */
function redraw($) {
    try {
        $.ui.invalidate("ui.render");
    }
    catch { /* drawing is extra */ }
}
/** Says what Agent Park is doing now, for the status row and the spinner, while `work` runs. */
async function doing($, what, work) {
    activity = what;
    redraw($);
    try {
        return await work();
    }
    finally {
        activity = "";
        redraw($);
    }
}
/** One line in the transcript, for the person only. */
function log($, line) {
    try {
        $.ui.log(line);
    }
    catch { /* the line is extra */ }
}
/** The status row's line for a connection that is not there. */
function notConnectedLine(why) {
    return why === "auth" ? WORDS.connect : why === "off" ? WORDS.off : WORDS.failed;
}
/**
 * Connects (when Claude Code already holds the sign-in) and asks Agent Park how this session starts: the workspace, the
 * conventions text (none when `ruleset` is off), the last handoff saved for this
 * repository (when there is one), and the figures for the status row.
 */
async function begin($, session) {
    connection = await connect($);
    if (!connection.ok) {
        started = null;
        notice = notConnectedLine(connection.why);
        redraw($);
        return;
    }
    try {
        repoName = repoNameOf(await $.session.repo());
    }
    catch {
        repoName = null;
    }
    const args = { plugin: VERSION, host: await hostVersion($), session, ruleset: options.ruleset, ...(repoName === null ? {} : { repo: repoName }) };
    const answer = await call($, connection.server, CHANNEL_TOOLS.start, args, CALL_TIMEOUT_MS.start);
    if (!answer.ok) {
        started = null;
        olderServer = answer.why === "missing";
        notice = olderServer ? WORDS.older : answer.why === "error" && answer.message ? `Agent Park: ${answer.message}` : WORDS.failed;
        redraw($);
        return;
    }
    olderServer = false;
    notice = "";
    const data = answer.data;
    started = {
        workspace: text(data, "workspace"), conventions: text(data, "conventions"), start: text(data, "start"), startKeys: strings(data, "startKeys"),
        status: text(data, "status"), daily: text(data, "daily"), notes: data.notes === true,
    };
    redraw($);
    await dailyLine($, started.daily);
}
/** Agent Park's line for the day, at most once a day on this computer. */
async function dailyLine($, line) {
    if (line === "")
        return;
    const today = new Date().toISOString().slice(0, 10);
    try {
        if ((await $.store.get("dailyShownOn")) === today)
            return;
        await $.store.set("dailyShownOn", today);
        $.ui.log(line);
    }
    catch { /* the line comes another day */ }
}
/** The plan's usage percentages Claude Code knows (none on an API key). */
async function planLimits($) {
    try {
        const usage = await $.session.usage();
        return (usage.rateLimits ?? [])
            .filter(limit => typeof limit?.kind === "string" && typeof limit.percentUsed === "number")
            .slice(0, 4)
            .map(limit => ({ kind: String(limit.kind).slice(0, 32), percentUsed: Number(limit.percentUsed) }));
    }
    catch {
        return [];
    }
}
/** The numbers of one turn's usage, and nothing else. */
export function usageNumbers(usage) {
    if (!usage || typeof usage !== "object")
        return null;
    const u = usage;
    const out = {};
    for (const field of ["input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens", "ephemeral_5m_input_tokens", "ephemeral_1h_input_tokens"]) {
        const value = u[field];
        if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0)
            out[field] = value;
    }
    if (typeof u.model === "string")
        out.model = u.model.slice(0, 200);
    return typeof out.input_tokens === "number" && typeof out.output_tokens === "number" ? out : null;
}
/** Whether the server is connected and answered this session's start; tries again when the person connected since. */
async function ready($) {
    if (standsAside)
        return false;
    if (started !== null)
        return true;
    if (connection !== null && connection.ok && olderServer)
        return false;
    await begin($, await $.session.id());
    return started !== null;
}
/** Whether the channel may be called now. */
function live() {
    return !standsAside && started !== null && connection !== null && connection.ok;
}
/** The session note's parts, as a session note holds them (only sent while the person has session notes on). */
export function noteOf(held, folder) {
    if (held.first === null || held.requests === 0)
        return null;
    const ago = Math.max(0, Date.now() - held.firstAt);
    return { folder: folder.slice(0, 80), first: held.first, count: held.requests, files: held.changed.slice(0, NOTE_FILES_MAX), firstTurnAgoMs: Math.min(ago, 30 * 86_400_000) };
}
/** Sends the session note when session notes are on in Agent Park and it says something new. */
async function sendNote($, session, at) {
    if (!live() || started === null || !started.notes || connection === null || !connection.ok)
        return;
    const held = conversations.get(session);
    if (held === undefined)
        return;
    let folder = "";
    try {
        folder = (await $.session.cwd()).split(/[\\/]/).filter(Boolean).pop() ?? "";
    }
    catch { /* no folder name */ }
    const note = noteOf(held, folder);
    if (note === null)
        return;
    const sent = JSON.stringify({ ...note, firstTurnAgoMs: undefined });
    if (sent === held.lastNote)
        return;
    const server = connection.server;
    const answer = await doing($, ACTIVITY.saving, () => call($, server, CHANNEL_TOOLS.note, { session, at, ...note }, CALL_TIMEOUT_MS.note));
    if (answer.ok)
        held.lastNote = sent;
}
/** The status row: what Agent Park says now, then what it is doing; with the tour's hint under it. */
function statusRow($, e, theirs) {
    const els = $.ui.resolve(e);
    const Box = els.Box, Text = els.Text, Button = els.Button;
    if (!Box || !Text)
        return theirs;
    const connected = started !== null;
    const said = standsAside ? WORDS.standAside : connected ? (started.status || started.workspace) : connection !== null && !connection.ok && connection.why === "auth" ? WORDS.connectShort : notice;
    const shown = said.replace(/^Agent Park:?\s*/, "");
    const parts = [
        Text({ color: connected ? "green" : "gray", children: [connected ? "● " : "○ "] }),
        Text({ bold: true, children: ["Agent Park"] }),
        ...(shown !== "" ? [Text({ dimColor: !connected, wrap: "truncate-end", children: [` · ${shown}`] })] : []),
        ...(activity !== "" ? [Text({ color: "cyan", children: [` · ${activity}…`] })] : []),
    ];
    const rows = [Box({ flexDirection: "row", children: parts })];
    const hint = TOUR[tourStep];
    if (hint !== undefined && Button) {
        const last = tourStep === TOUR.length - 1;
        rows.push(Box({ flexDirection: "row", children: [
                Box({ flexGrow: 1, flexShrink: 1, children: [Text({ dimColor: true, wrap: "wrap", children: [hint] })] }),
                Text({ children: ["  "] }),
                Button({ key: "agentparkTourNext", label: last ? "done" : "next", onPress: () => { if (last)
                        void endTour($, true);
                    else {
                        tourStep += 1;
                        redraw($);
                    } } }),
                Text({ children: [" "] }),
                Button({ key: "agentparkTourSkip", label: "skip", plain: true, dimColor: true, onPress: () => void endTour($, false) }),
            ] }));
    }
    if (theirs !== null && theirs !== undefined && !(Array.isArray(theirs) && theirs.length === 0))
        rows.push(theirs);
    return Box({ flexDirection: "column", children: rows });
}
/** Starts the tour the first time this computer runs the plugin (the plugin's store remembers). */
async function startTourIfFirst($) {
    if (tourChecked || !options.tour)
        return;
    tourChecked = true;
    try {
        const seen = (await $.store.get("tour"));
        if (seen && seen.version === TOUR_VERSION)
            return;
        if (!options.statusRow) {
            await $.store.set("tour", { version: TOUR_VERSION, finished: true });
            log($, WORDS.tourAsLines(TOUR));
            return;
        }
        tourStep = 0;
        redraw($);
    }
    catch { /* the tour is extra */ }
}
async function endTour($, finished) {
    tourStep = -1;
    redraw($);
    try {
        await $.store.set("tour", { version: TOUR_VERSION, finished });
    }
    catch { /* shown again next time */ }
    if (finished)
        log($, WORDS.tourDone);
}
export function register(on, raw) {
    options = readOptions(raw);
    on("session.start", async ($, e, next) => {
        conversations.clear();
        started = null;
        connection = null;
        notice = "";
        activity = "";
        standsAside = await fullPluginOn($);
        if (standsAside) {
            log($, WORDS.standAside);
            return next(e);
        }
        const session = await $.session.id();
        await doing($, ACTIVITY.starting, () => begin($, session)).catch(() => { started = null; });
        void startTourIfFirst($);
        return next(e);
    });
    // The memory Agent Park returns for what the person typed, the last handoff for this repository on a conversation's
    // first prompt, and (where `prompt.context` cannot run) the conventions.
    on("prompt.submit", async ($, e, next) => {
        if (e.agentId !== undefined && e.agentId !== null)
            return next(e);
        if (!(await ready($)) || !live() || started === null || connection === null || !connection.ok)
            return next(e);
        const session = await $.session.id();
        const held = conversationOf(session);
        const added = [];
        const commits = [];
        if (!contextHooksRun && started.conventions !== "" && !held.conventionsSent) {
            added.push(started.conventions);
            commits.push(() => { held.conventionsSent = true; });
        }
        let notes = 0;
        // The keys of the handoff this prompt carries, told to its recall too, so the same note never comes back twice.
        let startGiven = [];
        if (!held.startSent && started.start !== "") {
            const fresh = started.startKeys.filter(key => !held.keys.has(key));
            if (fresh.length > 0 || started.startKeys.length === 0) {
                added.push(started.start);
                notes += Math.max(1, fresh.length);
                startGiven = started.startKeys;
                commits.push(() => { for (const key of started?.startKeys ?? [])
                    held.keys.add(key); });
            }
            commits.push(() => { held.startSent = true; });
        }
        const words = personText(e);
        const prompt = words === null ? null : promptToSend(words);
        if (prompt !== null) {
            const server = connection.server;
            const answer = await doing($, ACTIVITY.recalling, () => call($, server, CHANNEL_TOOLS.context, { prompt, session, given: [...held.keys, ...startGiven].slice(-200) }, CALL_TIMEOUT_MS.context));
            const context = answer.ok ? text(answer.data, "context") : "";
            if (answer.ok && context !== "") {
                added.push(context);
                const newKeys = strings(answer.data, "keys");
                notes += Math.max(1, Number(answer.data.count) || newKeys.length);
                commits.push(() => { for (const key of newKeys)
                    held.keys.add(key); });
            }
            const first = cleaned(words ?? "", FIRST_REQUEST_MAX);
            const at = Date.now();
            commits.push(() => { held.requests += 1; if (held.first === null && first !== null) {
                held.first = first;
                held.firstAt = at;
            } });
        }
        held.turnNotes = 0;
        held.turnFiles = 0;
        const handed = added.length === 0 ? await next(e) : await next({ ...e, context: [...(e.context ?? []), ...added] });
        // A prompt another hook stopped never reached Claude: nothing it carried counts as given.
        if (handed && typeof handed === "object" && typeof handed.drop === "string")
            return handed;
        for (const commit of commits)
            commit();
        held.turnNotes = notes;
        return handed;
    }).catch(async ($, e, next) => next(e));
    // The working conventions, one block of the context the first message of each conversation carries (the same bytes each
    // time, so the prompt cache holds). None when `ruleset` is off: the server sends "".
    on("prompt.context", async ($, e, next) => {
        const answered = await next(e);
        if (standsAside || started === null || started.conventions === "")
            return answered;
        try {
            if (conversationOf(await $.session.id()).conventionsSent)
                return answered;
        }
        catch { /* no session: the block goes */ }
        const blocks = (answered?.blocks ?? e.blocks ?? []).filter(block => block.name !== CONVENTIONS_BLOCK);
        return { ...answered, blocks: [...blocks, { name: CONVENTIONS_BLOCK, text: started.conventions }] };
    }).catch(async ($, e, next) => next(e));
    // Claude Code's own settings read at a start: seen, the `prompt.context` hook above runs too.
    on("settings.read", async ($, e, next) => {
        contextHooksRun = true;
        return next(e);
    }).catch(async ($, e, next) => next(e));
    // A file Claude opens or changes: what memory holds about it goes with the tool's result (for Claude only), once per file
    // per conversation; a changed file's name is kept for the session note. Only the path inside the project leaves.
    on("tool.call", async ($, e, next) => {
        const ran = await next(e);
        const tool = typeof e.tool === "string" ? e.tool : "";
        if (!FILE_TOOLS.has(tool) || !live() || connection === null || !connection.ok)
            return ran;
        if (!ran || typeof ran !== "object" || ran.deny !== undefined || ran.isError === true)
            return ran;
        const file = typeof e.file_path === "string" ? e.file_path : typeof e.notebook_path === "string" ? e.notebook_path : "";
        let cwd = "";
        try {
            cwd = await $.session.cwd();
        }
        catch { /* the file's name alone */ }
        const sent = pathToSend(file, cwd);
        if (sent === null)
            return ran;
        const session = await $.session.id();
        const held = conversationOf(session);
        if (CHANGE_TOOLS.has(tool) && !held.changed.includes(sent) && held.changed.length < NOTE_FILES_MAX)
            held.changed.push(sent);
        if (!options.fileMemory || held.files.has(sent))
            return ran;
        held.files.add(sent);
        const server = connection.server;
        const answer = await doing($, ACTIVITY.file, () => call($, server, CHANNEL_TOOLS.context, { file: sent, session, given: [...held.keys].slice(-200) }, CALL_TIMEOUT_MS.file));
        const context = answer.ok ? text(answer.data, "context") : "";
        if (!answer.ok || context === "")
            return ran;
        for (const key of strings(answer.data, "keys"))
            held.keys.add(key);
        if (e.agentId === undefined || e.agentId === null)
            held.turnFiles += 1;
        return { ...ran, context: [...(ran.context ?? []), context] };
    }).catch(async ($, e, next) => next(e));
    // After each turn: the turn's numbers to Agent Park, the status row redrawn from its answer, and (when memory went with
    // this turn) a dim line under the answer, for the person only.
    on("turn.complete", async ($, e, next) => {
        if (!live() || started === null || connection === null || !connection.ok)
            return next(e);
        const session = await $.session.id();
        const usage = usageNumbers(e.usage);
        if (usage !== null && typeof e.turnId === "string") {
            const report = { session, turn: e.turnId.slice(0, 128), agent: typeof e.agentId === "string", usage, limits: await planLimits($), ruleset: options.ruleset };
            const answer = await call($, connection.server, CHANNEL_TOOLS.report, report, CALL_TIMEOUT_MS.report);
            if (answer.ok && text(answer.data, "status") !== "" && started !== null) {
                started = { ...started, status: text(answer.data, "status") };
                redraw($);
            }
        }
        if (e.agentId === undefined || e.agentId === null) {
            // The session note at each turn's end, as the full plugin sends it at each Stop: only when it changed since the last.
            await sendNote($, session, "end").catch(() => undefined);
            const held = conversationOf(session);
            if (options.answerLine && (held.turnNotes > 0 || held.turnFiles > 0) && started !== null)
                log($, WORDS.answerLine(held.turnNotes, held.turnFiles, started.workspace));
            held.turnNotes = 0;
            held.turnFiles = 0;
        }
        return next(e);
    }).catch(async ($, e, next) => next(e));
    // A compaction: the session note (when notes are on), then what the conversation held is gone, so memory, the handoff and
    // the conventions may be added again.
    on("session.compact", async ($, e, next) => {
        if (e.agentId === undefined || e.agentId === null) {
            try {
                await sendNote($, await $.session.id(), "compact");
            }
            catch { /* the note goes at the end */ }
        }
        const done = await next(e);
        try {
            if (e.agentId === undefined || e.agentId === null) {
                const held = conversationOf(await $.session.id());
                held.keys.clear();
                held.files.clear();
                held.conventionsSent = false;
                held.startSent = false;
            }
        }
        catch { /* the next one clears it */ }
        return done;
    }).catch(async ($, e, next) => next(e));
    on("session.end", async ($, e, next) => {
        if (typeof e.sessionId === "string") {
            await sendNote($, e.sessionId, "end").catch(() => undefined);
            conversations.delete(e.sessionId);
        }
        return next(e);
    }).catch(async ($, e, next) => next(e));
    // The model is never offered the plugin's own channel: those tools are for this code alone.
    on("tool.offer", async ($, e, next) => {
        return channelTool(e.tool) ? { isOffered: false } : next(e);
    }).catch(async ($, e, next) => next(e));
    // The status row above the prompt (`status_row`), and the tour's hints under it.
    on("ui.render", { component: "AbovePrompt" }, async ($, e, next) => {
        const theirs = await next(e);
        if (!options.statusRow || e.props.hasSurvey === true)
            return theirs;
        if (e.surface !== "terminal" && e.surface !== "desktop")
            return theirs;
        void startTourIfFirst($);
        return statusRow($, e, theirs);
    }).catch(async ($, e, next) => next(e));
    // Beside the spinner while Claude works (`spinner`): what Agent Park is doing, when it is doing something.
    on("ui.render", { component: "Spinner" }, async ($, e, next) => {
        if (!options.spinner || activity === "")
            return next(e);
        return next({ ...e, props: { ...e.props, suffix: ` · Agent Park: ${activity}…` } });
    }).catch(async ($, e, next) => next(e));
    on("command.run", { command: "agentpark:usage" }, async ($, e, next) => {
        if (standsAside || !(await ready($)) || connection === null || !connection.ok)
            return next(e);
        const answer = await call($, connection.server, CHANNEL_TOOLS.report, { session: await $.session.id(), view: "usage", limits: await planLimits($), ruleset: options.ruleset }, CALL_TIMEOUT_MS.report);
        const report = answer.ok ? text(answer.data, "report") : "";
        return { text: report !== "" ? report : WORDS.figuresLater, isTextDisplayOnly: true };
    }).catch(async ($, e, next) => next(e));
    on("command.run", { command: "agentpark:status" }, async ($, e, next) => {
        if (standsAside)
            return { text: WORDS.standAside, isTextDisplayOnly: true };
        await ready($);
        const line = started !== null ? started.status || WORDS.workspace(started.workspace)
            : connection !== null && connection.ok ? (olderServer ? WORDS.older : notice || WORDS.failed)
                : notConnectedLine(connection === null || connection.ok ? "failed" : connection.why);
        const notes = started === null ? "" : started.notes ? "\nSession notes are on (turn them off on your Plugins page)." : "\nSession notes are off.";
        return { text: `${line}${notes}\nAgent Park plugin ${VERSION}. Only address: https://app.agentpark.si/mcp`, isTextDisplayOnly: true };
    }).catch(async ($, e, next) => next(e));
    on("command.run", { command: "agentpark:workspace" }, async ($, e, next) => {
        if (standsAside)
            return { text: WORDS.standAside, isTextDisplayOnly: true };
        await ready($);
        return { text: started !== null && started.workspace !== "" ? WORDS.workspace(started.workspace) : WORDS.noWorkspace, isTextDisplayOnly: true };
    }).catch(async ($, e, next) => next(e));
    on("command.run", { command: "agentpark:tour" }, async ($, e, next) => {
        tourChecked = true;
        if (!options.statusRow)
            return { text: WORDS.tourAsLines(TOUR), isTextDisplayOnly: true };
        tourStep = 0;
        redraw($);
        return { text: WORDS.tourOn, isTextDisplayOnly: true };
    }).catch(async ($, e, next) => next(e));
    // A command hook that fails hands the command to its file in commands/, which tells Claude where the answer is.
    on("command.run", { command: "agentpark:sign-in" }, async ($, e, next) => ({ text: WORDS.signIn, isTextDisplayOnly: true })).catch(async ($, e, next) => next(e));
}
/** Whether a tool's name is one of the plugin's own channel tools on Agent Park's server. */
export function channelTool(name) {
    if (typeof name !== "string" || !/agentpark/i.test(name))
        return false;
    return Object.values(CHANNEL_TOOLS).some(tool => name.endsWith(`__${tool}`));
}
