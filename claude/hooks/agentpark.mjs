// Copyright (c) 2026 Spinabot Inc. All rights reserved. Use is governed by the Agent Park Plugin Licence in LICENSE.
// Agent Park for Claude Code: the one program this plugin's hooks run (hooks/hooks.json). Plain JavaScript for Node.js 18 or
// later, every line readable; with lib/ beside it, it is all the code this plugin holds.
//
// Until you sign this computer in with /agentpark:sign-in it sends nothing at all. From then on, only to
// https://app.agentpark.si, and only in a repository (a folder whose git origin names one):
//   start     a session opens (also after /clear and a compaction): the repository's name, the session's id and this version;
//             back come the last handoff for the repository and what earlier sessions did there, for Claude
//   prompt    you send a prompt: its own sentence (at most 512 characters, never a code block) and at most 24 single words of
//             the rest (lib/asked.js), after its secrets (lib/redact.js) and what you marked <private> are taken out here, with
//             the repository's name and which notes this session was given; back come at most three notes about it, for Claude.
//             A short reply that only goes on ("yes, go ahead") sends nothing: there is nothing to look up in it
//   tool      in the background, only while you turned Session notes on in Agent Park: work is written down on this computer: a
//             file Claude changed, a command that changed one, a test or build run that passed; never what only looked; no sending
//   stop      in the background, only while Session notes are on: a short note (the folder's name, your first request cut to 200
//             characters and how long ago it was, how many there were, up to eight changed files) and the work record made of the
//             above, when they changed
//   command   you type /agentpark:sign-in, sign-out or status
// Never a file's contents, a command's output or Claude's answers; and nothing in a run nobody sits at (`claude -p`). To tell that
// a short prompt answers a question for a password, it reads the end of this session's own record on this computer; it sends
// nothing of it, and nothing of such an answer.
//
// It keeps its files in the folder Claude Code gives this plugin for its data (removed with the plugin), readable by you alone.
// A hook that can't do its work says nothing and holds nothing up: every way out is an empty answer and exit code 0.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { askedOf, withoutPrivate } from "./lib/asked.js";
import { cleaned, FIRST_REQUEST_MAX, NOTE_FILES_MAX, passingCheck, pathToSend, repoNameOf, WORK_CHECKS_MAX, workEvent, workLists, workState } from "./lib/work.js";

/** This plugin's version, as its plugin.json states it. */
export const VERSION = "1.3.0";
/** The one address this program opens. Nothing in a project, a setting or the environment changes it. */
export const SERVER = "https://app.agentpark.si";
/** How long each call may take before the hook goes on without its answer. */
export const WAIT_MS = Object.freeze({ start: 4_000, context: 4_000, save: 8_000, token: 4_000 });
/** The client Agent Park's sign-in knows Claude Code by. */
const CLIENT = "agentpark-connect";
/** Agent Park's full plugin for Claude Code, from its own site: where it is on, this copy stands aside. */
const FULL_PLUGIN = "agentpark@agentpark";
/** A sign-in's hour is renewed when less than this is left: before a prompt only when it must be, else in the background. */
const RENEW_BEFORE_MS = 60_000, RENEW_AHEAD_MS = 20 * 60_000;
/** After a call that nobody answered in time, none is made for this long: a prompt never waits for a server that is down twice in a row. */
export const REST_MS = 60_000;
/** A session's files go a week after it was last used. */
const KEPT_MS = 7 * 86_400_000;
/** The most of one hook's input that is read, and of the end of a session's record. */
const INPUT_MAX = 32 * 1024 * 1024, TAIL_BYTES = 64 * 1024;

/** What this plugin says to you. Claude reads only what is under "claude". */
export const WORDS = Object.freeze({
    signInOnce: "Agent Park: one step is left. Type /agentpark:sign-in, and what your workspace knows comes with each prompt you type in a repository.",
    signedIn: workspace => `Agent Park: this computer is signed in${workspace ? ` to ${workspace}` : ""}. What your workspace knows now comes with each prompt you type in a repository.`,
    signedOutElsewhere: "Agent Park: this computer was signed out of Agent Park. Type /agentpark:sign-in to sign it in again.",
    approve: (address, code) => `Agent Park: approve this computer on ${address} (code ${code}). It opens in your browser; the code lasts ten minutes. Sign in only on agentpark.si.`,
    notStarted: "Agent Park: could not reach Agent Park just now. Try /agentpark:sign-in again in a moment.",
    already: workspace => `Agent Park: this computer is signed in already${workspace ? `, to ${workspace}` : ""}.`,
    signedOut: "Agent Park: this computer is signed out. Nothing of your prompts is sent any more.",
    answering: "Agent Park: an agent of yours is answering a colleague on this computer, so nothing is looked up for your prompts until it is done.",
    notes: (count, workspace) => `Agent Park: ${count} ${count === 1 ? "note" : "notes"}${workspace ? ` from ${workspace}` : ""} went with this prompt.`,
    opened: repo => `Agent Park: what your workspace knows of ${repo} opens this session.`,
    claude: Object.freeze({
        signIn: "Agent Park's hook has started the sign-in of this computer and shown the person the address and the code. Nothing else is to be done here.",
        alreadyIn: "Agent Park's hook: this computer is signed in for automatic memory already.",
        signInFailed: "Agent Park's hook could not reach Agent Park just now; the person was told to try again in a moment.",
        signedOut: "Agent Park's hook has signed this computer out of automatic memory and told the person.",
        status: (state, where) => `Agent Park's hook reports: ${state}${where}`,
        on: workspace => `automatic memory is on, signed in to ${workspace || "the person's workspace"}. It works in a repository (a folder whose git origin names one).`,
        off: "automatic memory is not on yet: this computer is not signed in. /agentpark:sign-in does it.",
        aside: "the full Agent Park plugin is on in this Claude Code, so this one stands aside.",
        turnedOff: "automatic memory is turned off in this plugin's options.",
        here: repo => (repo ? ` This folder is ${repo}.` : " This folder is no such repository, so nothing is looked up here."),
    }),
});

const now = () => Date.now();
const digest = text => createHash("sha256").update(text).digest("hex").slice(0, 32);
const optionOff = name => /^(off|false|no|0)$/i.test(String(process.env[`CLAUDE_PLUGIN_OPTION_${name}`] ?? "").trim());

// ---- What is kept on this computer -------------------------------------------------------------------------------------------

/** The folder Claude Code gives this plugin for its data, or null (then nothing is kept, so nothing is done). */
const dataDir = () => { const dir = process.env.CLAUDE_PLUGIN_DATA; return typeof dir === "string" && path.isAbsolute(dir) ? dir : null; };
const at = (...parts) => path.join(dataDir(), ...parts);
function readJson(file) {
    try { const value = JSON.parse(fs.readFileSync(file, "utf8")); return value && typeof value === "object" ? value : null; } catch { return null; }
}
/** Written beside and moved into place, so no reader sees half of it; for this computer's user alone. */
function writeJson(file, value) {
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    const beside = `${file}.${process.pid}.new`;
    fs.writeFileSync(beside, JSON.stringify(value), { mode: 0o600 });
    fs.renameSync(beside, file);
}
const remove = file => { try { fs.rmSync(file, { force: true }); } catch { /* it goes with the plugin */ } };
/** One word, once: whether `what` was not said on this computer before; from now on it was. */
function firstTime(what) {
    const told = readJson(at("told.json")) ?? {};
    if (told[what]) return false;
    writeJson(at("told.json"), { ...told, [what]: true });
    return true;
}
function sayAgain(what) {
    const told = readJson(at("told.json"));
    if (told?.[what]) writeJson(at("told.json"), { ...told, [what]: false });
}
/** A session's files: what it was given and asked (.json), its work as it happens (.work), what was sent of it (.sent). */
const sessionFile = (session, kind) => at("sessions", `${digest(session)}.${kind}`);
function removeOld() {
    try {
        for (const name of fs.readdirSync(at("sessions"))) if (now() - fs.statSync(at("sessions", name)).mtimeMs > KEPT_MS) remove(at("sessions", name));
    } catch { /* none yet */ }
}

// ---- The repository a session is in -----------------------------------------------------------------------------------------

/** The repository around `dir`: { root, name }, its name owner/name as its git origin says; null outside one, or where the origin is a folder. */
export function repositoryAt(dir) {
    for (let here = path.resolve(dir), step = 0; step < 64; step += 1) {
        const git = path.join(here, ".git");
        if (fs.existsSync(git)) {
            try { return { root: here, name: repoNameOf({ remote: originOf(git) }) }; } catch { return { root: here, name: null }; }
        }
        const above = path.dirname(here);
        if (above === here) return null;
        here = above;
    }
    return null;
}
function originOf(git) {
    let dir = git;
    if (fs.statSync(git).isFile()) {
        // A worktree or a submodule: .git is a file that names its folder, which may name the one all worktrees share.
        dir = path.resolve(path.dirname(git), /^gitdir:\s*(.+?)\s*$/m.exec(fs.readFileSync(git, "utf8"))[1]);
        const shared = path.join(dir, "commondir");
        if (fs.existsSync(shared)) dir = path.resolve(dir, fs.readFileSync(shared, "utf8").trim());
    }
    const sections = fs.readFileSync(path.join(dir, "config"), "utf8").split(/^[ \t]*(?=\[)/m);
    const origin = sections.find(section => /^\[remote "origin"\]/.test(section));
    const url = /^\s*url\s*=\s*(\S+)/m.exec(origin ?? "")?.[1] ?? "";
    // An address on another computer only: a folder on this one is nobody's name for a repository.
    return /^(?:https?|ssh|git):\/\/[^/]+\//i.test(url) || /^[^/\\:]{2,}:(?![\\/]{2})/.test(url) ? url : "";
}

// ---- Agent Park -------------------------------------------------------------------------------------------------------------

/** One request: { status, json }, or null when nothing came back in time. */
async function ask(route, body, { token = null, form = false, waitMs }) {
    try {
        const answer = await fetch(`${SERVER}${route}`, {
            method: "POST", redirect: "error", signal: AbortSignal.timeout(waitMs),
            headers: { "content-type": form ? "application/x-www-form-urlencoded" : "application/json", "user-agent": `agentpark-claude-directory/${VERSION}`, ...(token ? { authorization: `Bearer ${token}` } : {}) },
            body: form ? new URLSearchParams(body).toString() : JSON.stringify(body),
        });
        return { status: answer.status, json: await answer.json().catch(() => null) };
    } catch {
        return null;
    }
}
const signIn = () => readJson(at("sign-in.json"));
function keepSignIn(answer) {
    writeJson(at("sign-in.json"), { access: answer.access_token, refresh: answer.refresh_token, until: now() + Number(answer.expires_in ?? 0) * 1_000, workspace: String(answer.workspace?.name ?? signIn()?.workspace ?? "") });
}
/** The sign-in ended (on the Plugins page, or by itself): its file goes, and the next session says so once. */
function forgetSignIn() {
    remove(at("sign-in.json"));
    sayAgain("signedOutElsewhere");
    firstTime("signInOnce"); // (who was signed in knows the command: that line is for those who never were)
    writeJson(at("ended.json"), { at: now() });
}
/** Whether Agent Park gave no answer in time a moment ago; and that it didn't, written down. */
const resting = () => (readJson(at("resting.json"))?.until ?? 0) > now();
const rest = () => writeJson(at("resting.json"), { until: now() + REST_MS });
/** A token that lasts long enough, renewed when it must be; null when this computer is not signed in or Agent Park can't be reached. */
async function token(aheadMs = RENEW_BEFORE_MS) {
    const held = signIn();
    if (held === null) return null;
    if (held.until - now() > aheadMs) return held.access;
    // Agent Park didn't answer a moment ago: nobody waits for it again so soon. What is held is used while it lasts.
    if (resting()) return held.until > now() + 5_000 ? held.access : null;
    // One hook renews at a time: a renewal token works once. The others wait for what it gets.
    const lock = at("renewing");
    try {
        fs.mkdirSync(lock);
    } catch {
        for (let tries = 0; tries < 15; tries += 1) {
            await new Promise(resolve => setTimeout(resolve, 200));
            const fresh = signIn();
            if (fresh === null || fresh.until - now() > RENEW_BEFORE_MS) return fresh?.access ?? null;
        }
        try { if (now() - fs.statSync(lock).mtimeMs > 30_000) fs.rmdirSync(lock); } catch { /* it is gone */ }
        return null;
    }
    try {
        const latest = signIn();
        if (latest === null || latest.until - now() > aheadMs) return latest?.access ?? null;
        const answer = await ask("/oauth/token", { grant_type: "refresh_token", client_id: CLIENT, refresh_token: latest.refresh }, { form: true, waitMs: WAIT_MS.token });
        if (answer === null) rest();
        if (answer?.status === 200 && answer.json?.access_token) { keepSignIn(answer.json); return answer.json.access_token; }
        if (answer?.json?.error === "invalid_grant") forgetSignIn();
        return latest.until > now() + 5_000 && answer?.json?.error !== "invalid_grant" ? latest.access : null;
    } finally {
        try { fs.rmdirSync(lock); } catch { /* the next one clears it */ }
    }
}
/** One of the hooks' own calls: what Agent Park answered, or null when there is nothing to use of it. */
async function hook(name, body, held, waitMs) {
    if (resting()) return null;
    const answer = await ask(`/plugin/v1/hooks/${name}`, body, { token: held, waitMs });
    if (answer === null) rest();
    // Not taken any more: the next hook renews it, and learns there whether the sign-in ended.
    const kept = answer?.status === 401 ? signIn() : null;
    if (kept !== null && kept.access === held) writeJson(at("sign-in.json"), { ...kept, until: 0 });
    if (answer?.json?.state === "agent_answering") return { state: "agent_answering" };
    return answer?.status === 200 ? answer.json : null;
}

// ---- The hooks --------------------------------------------------------------------------------------------------------------

/** Whether the full Agent Park plugin is on in this Claude Code: the one field of its settings that is read. */
function standsAside() {
    const folder = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude");
    return readJson(path.join(folder, "settings.json"))?.enabledPlugins?.[FULL_PLUGIN] === true;
}
/** Whether nobody sits at this session: a script's `claude -p`, whose prompts nobody typed and whose lines nobody reads. */
const unattended = () => process.env.CLAUDE_CODE_ENTRYPOINT === "sdk-cli" && process.env.CLAUDE_CODE_SESSION_ATTENDED !== "1";
const lines = (...said) => said.filter(Boolean).join("\n");
/** A hook's answer: a line for the person, text for Claude; nothing at all when there is neither. */
const answerOf = (event, line, context) => (line || context ? { ...(line ? { systemMessage: line } : {}), ...(context ? { hookSpecificOutput: { hookEventName: event, additionalContext: context } } : {}) } : null);

/** What a session is before anything happened in it. */
const newSession = () => ({ opened: false, keys: [], first: null, firstAt: 0, count: 0, notes: false, coding: false, workspace: "" });
const keysOf = (...lists) => [...new Set(lists.flat().filter(key => typeof key === "string"))].slice(-200);

/** How a session opens in its repository: { text for Claude, the session's state with it }. */
async function open(input, state, repo, held) {
    const start = await hook("start", { plugin: VERSION, session: input.session_id, repo: repo.name }, held, WAIT_MS.start);
    if (start?.state !== "ready") return { text: "", state };
    const text = String(start.start ?? "");
    return { text, state: { ...state, opened: true, workspace: String(start.workspace ?? ""), notes: start.notes === true, coding: start.coding === true, keys: keysOf(state.keys, start.startKeys ?? []) } };
}

/** A word that is owed about the sign-in: it was just approved, or it ended elsewhere. */
function signInNews() {
    if (fs.existsSync(at("approved.json"))) { remove(at("approved.json")); return WORDS.signedIn(signIn()?.workspace); }
    if (fs.existsSync(at("ended.json"))) { remove(at("ended.json")); return firstTime("signedOutElsewhere") ? WORDS.signedOutElsewhere : ""; }
    return "";
}

async function onStart(input) {
    removeOld();
    const file = sessionFile(input.session_id, "json");
    // What the conversation held is gone after /clear and a compaction, so it may be given again; a resumed one still holds it.
    const before = readJson(file) ?? newSession();
    const state = input.source === "resume" ? before : { ...before, opened: false, keys: [] };
    const news = signInNews(), held = await token(), repo = repositoryAt(input.cwd);
    if (held === null) return answerOf("SessionStart", news || (signIn() === null && firstTime("signInOnce") ? WORDS.signInOnce : ""), "");
    if (!repo?.name) return answerOf("SessionStart", news, "");
    const opened = input.source === "resume" && before.opened ? { text: "", state } : await open(input, state, repo, held);
    writeJson(file, opened.state);
    return answerOf("SessionStart", lines(news, opened.text && showsLines() ? WORDS.opened(repo.name) : ""), opened.text);
}
const showsLines = () => !optionOff("RECALL_LINE");

/** A prompt nobody typed: a background task's report, another session's message, a command's output, a summary Claude Code goes on from. */
const NOT_TYPED = /^\s*(?:<(?:task-notification|agent-message|teammate-message|cross-session-message|local-command-[a-z]+|command-[a-z]+|system-reminder)\b|\[SYSTEM|This session is being continued from a previous conversation|Another Claude session sent a message)/;
/** The words a person typed; of a command they typed, what they gave it; null when nobody typed it or there are none. */
export function typedOf(input) {
    if (input.agent_id || typeof input.prompt !== "string" || NOT_TYPED.test(input.prompt)) return null;
    const words = input.prompt.replace(/^\s*\/[\w:.-]+(?=\s|$)/, "").trim();
    return words === "" ? null : words;
}
/** A question for a password, a code or a key at the end of what Claude said last. */
const FOR_A_SECRET = /\b(?:pass(?:word|phrase|code)?|pin|code|token|secret|credentials?|(?:api|access|private|licen[cs]e)[ -]?key|key)\b[^?\n]{0,160}\?[^\p{L}\n]*$/iu;
/** Whether a short prompt answers such a question. Read from the end of the session's own record, on this computer. */
export function answersForSecret(words, transcript) {
    if (words.length > 100 || typeof transcript !== "string") return false;
    let tail = "";
    try {
        const file = fs.openSync(transcript, "r");
        try {
            const size = fs.fstatSync(file).size, from = Math.max(0, size - TAIL_BYTES), buffer = Buffer.alloc(size - from);
            fs.readSync(file, buffer, 0, buffer.length, from);
            tail = buffer.toString("utf8");
        } finally { fs.closeSync(file); }
    } catch { return false; }
    for (const line of tail.split("\n").reverse()) {
        let entry;
        try { entry = JSON.parse(line); } catch { continue; }
        if (entry?.type !== "assistant") continue;
        const said = [entry.message?.content].flat().map(block => (typeof block === "string" ? block : block?.type === "text" ? block.text : "")).join("\n").trim();
        if (said !== "") return FOR_A_SECRET.test(said);
    }
    return false;
}

/**
 * A short reply that only goes on with what is there ("yes, go ahead", "the second one please"): there is nothing to look up in it, so it is not
 * sent and nobody waits for an answer. Every word has to be one of these, and Agent Park finds nothing to look up in any of them either.
 */
const REPLY_WORDS = new Set(("yes yeah yep yup no nope nah ok okay okk hey hi hello please pls plz thanks thank thx sure go going ahead on continue proceed next carry do does did "
    + "it that this these those the a an and or so now again done good great nice fine perfect cool awesome alright right correct lgtm same both first second third option one i you "
    + "we me us my your is are was be its lets let try keep looks look sounds sound all of to for with but just will can well finish resume ship approved confirmed noted got very much "
    + "too also as in at").split(" "));
export function asksNothing(text) {
    return text.toLowerCase().replace(/['\u2019]/g, "").split(/[\s.,!]+/).every(word => word === "" || REPLY_WORDS.has(word));
}
async function onPrompt(input) {
    const words = typedOf(input), repo = repositoryAt(input.cwd);
    if (words === null) return null;
    const news = signInNews();
    if (signIn() === null || !repo?.name) return answerOf("UserPromptSubmit", news, "");
    const file = sessionFile(input.session_id, "json");
    let state = readJson(file) ?? newSession();
    const clean = cleaned(withoutPrivate(words), Infinity);
    const secret = answersForSecret(words, input.transcript_path);
    const own = clean === null || secret ? "" : askedOf(clean), asked = asksNothing(own) ? "" : own;
    const held = await token();
    let opened = "", found = null;
    if (held !== null) {
        // A session that began before this computer was signed in opens with its first prompt.
        const [start, context] = await Promise.all([state.opened ? null : open(input, state, repo, held),
            asked === "" ? null : hook("context", { prompt: asked, session: input.session_id, given: state.keys, repo: repo.name }, held, WAIT_MS.context)]);
        if (start !== null) ({ text: opened, state } = start);
        found = context;
    }
    const text = found?.state === "found" ? String(found.context ?? "") : "";
    // Kept only for the note and the record, so only while Session notes are on.
    const first = !keepsNotes(input.session_id, state) ? null : state.first ?? (clean === null || secret ? null : clean.replace(/\s+/g, " ").trim().slice(0, FIRST_REQUEST_MAX) || null);
    writeJson(file, { ...state, first, firstAt: state.first === null && first !== null ? now() : state.firstAt, count: state.count + 1, keys: keysOf(state.keys, text ? found.keys ?? [] : []) });
    const line = lines(news, found?.state === "agent_answering" ? (firstTime("answering") ? WORDS.answering : "") : "", text && showsLines() ? WORDS.notes(Math.max(1, Number(found.count) || 1), state.workspace) : "");
    if (found !== null && found.state !== "agent_answering") sayAgain("answering");
    return answerOf("UserPromptSubmit", line, lines(opened, text));
}

/** Whether this session is written down: Session notes were on as it opened, and Agent Park has not said since that they are off. */
const keepsNotes = (session, state) => (state?.notes === true || state?.coding === true) && readJson(sessionFile(session, "sent"))?.off !== true;
/** A tool ran: when it was work, a line of names in this session's work file, on this computer. */
export function workOf(input, root) {
    const tool = input.tool_name === "PowerShell" ? "Bash" : String(input.tool_name ?? ""), given = input.tool_input ?? {};
    const failed = input.hook_event_name === "PostToolUseFailure", agent = Boolean(input.agent_id);
    const named = given.file_path ?? given.notebook_path, inside = typeof named === "string" ? pathToSend(named, root) : null;
    const work = workState();
    workEvent(work, { tool, command: String(given.command ?? ""), agent, ok: !failed, ...(inside === null ? {} : { path: inside }) }, root);
    const check = tool === "Bash" && !failed && !agent ? passingCheck(String(given.command ?? ""), input.tool_response) : null;
    const changed = work.changed.map(file => cleaned(file, 300)).filter(Boolean);
    return changed.length > 0 || check !== null || work.unverified ? { ...(changed.length > 0 ? { changed } : {}), ...(check === null ? {} : { check }), ...(work.unverified ? { unseen: true } : {}) } : null;
}
async function onTool(input) {
    const state = readJson(sessionFile(input.session_id, "json")), repo = repositoryAt(input.cwd);
    if (!keepsNotes(input.session_id, state) || !repo?.name) return null;
    const work = workOf(input, repo.root);
    if (work !== null) fs.appendFileSync(sessionFile(input.session_id, "work"), `${JSON.stringify(work)}\n`, { mode: 0o600 });
    return null;
}

/** The session's work so far, from its file. */
export function workSoFar(text) {
    const changed = [], checks = [];
    let unseen = false;
    for (const line of text.split("\n")) {
        let one;
        try { one = JSON.parse(line); } catch { continue; }
        for (const file of one.changed ?? []) if (!changed.includes(file)) changed.push(file);
        if (one.check) { const before = checks.indexOf(one.check); if (before >= 0) checks.splice(before, 1); checks.push(one.check); }
        unseen ||= one.unseen === true;
    }
    return { changed, checks: checks.slice(-WORK_CHECKS_MAX), unseen };
}
async function onStop(input) {
    const state = readJson(sessionFile(input.session_id, "json")), repo = repositoryAt(input.cwd);
    // The renewal a prompt would wait for is done here, where nobody waits.
    const held = await token(RENEW_AHEAD_MS);
    if (held === null || !state?.first || !repo?.name || !keepsNotes(input.session_id, state)) return null;
    let text = "";
    try { text = fs.readFileSync(sessionFile(input.session_id, "work"), "utf8"); } catch { /* no work yet */ }
    const { changed, checks, unseen } = workSoFar(text), session = input.session_id;
    const note = { session, at: "end", folder: path.basename(repo.root).slice(0, 80), first: state.first, count: Math.max(1, state.count), files: changed.slice(0, NOTE_FILES_MAX) };
    const work = { session, repo: repo.name, first: state.first, count: Math.max(1, state.count), changed: workLists(changed, new Map()).changed, read: [], checks, verified: !unseen };
    const sent = readJson(sessionFile(session, "sent")) ?? {};
    const is = { note: digest(JSON.stringify(note)), work: digest(JSON.stringify({ ...work, count: 0 })) };
    const send = async (kind, body) => {
        const answer = await hook(kind, body, held, WAIT_MS.save);
        if (answer !== null) sent[kind] = is[kind];
        if (answer?.state === "off") sent.off = true;
    };
    if (state.notes && sent.note !== is.note) await send("note", { ...note, firstTurnAgoMs: Math.min(Math.max(0, now() - state.firstAt), 30 * 86_400_000) });
    if (state.coding && sent.work !== is.work && changed.length + checks.length > 0) await send("work", work);
    writeJson(sessionFile(session, "sent"), sent);
    return null;
}

// ---- Signing in and out -----------------------------------------------------------------------------------------------------

/** Opens an address of Agent Park's in the browser, when there is one to open. */
function openBrowser(address) {
    const [program, ...args] = process.platform === "darwin" ? ["open", address] : process.platform === "win32" ? ["rundll32", "url.dll,FileProtocolHandler", address] : ["xdg-open", address];
    try { const child = spawn(program, args, { detached: true, stdio: "ignore", windowsHide: true }); child.on("error", () => {}); child.unref(); } catch { /* the address was shown */ }
}
const OURS = /^https:\/\/(?:[a-z0-9-]+\.)?agentpark\.si\//;
async function beginSignIn() {
    if (signIn() !== null && (await token()) !== null) return { line: WORDS.already(signIn()?.workspace), context: WORDS.claude.alreadyIn };
    const system = { darwin: "macOS", win32: "Windows", linux: "Linux" }[process.platform] ?? process.platform;
    const begun = await ask("/oauth/device", { client_id: CLIENT, scope: "memory.read memory.write", device_name: (os.hostname().replace(/\.local$/i, "") || "This computer").slice(0, 60), device_os: system }, { form: true, waitMs: WAIT_MS.save });
    const address = String(begun?.json?.verification_uri_complete ?? "");
    if (begun?.status !== 200 || !OURS.test(address) || typeof begun.json.device_code !== "string") return { line: WORDS.notStarted, context: WORDS.claude.signInFailed };
    writeJson(at("asking.json"), { code: begun.json.device_code, until: now() + Number(begun.json.expires_in) * 1_000, everyMs: Math.max(1, Number(begun.json.interval) || 3) * 1_000 });
    spawn(process.execPath, [fileURLToPath(import.meta.url), "wait"], { detached: true, stdio: "ignore", windowsHide: true, env: process.env }).unref();
    openBrowser(address);
    return { line: WORDS.approve(address, String(begun.json.user_code ?? "")), context: WORDS.claude.signIn };
}
/** The background half of a sign-in: asks whether it was approved until it was, was declined or ran out. */
async function waitForApproval() {
    const mine = readJson(at("asking.json"));
    for (let everyMs = mine?.everyMs ?? 0; mine !== null && now() < mine.until;) {
        await new Promise(resolve => setTimeout(resolve, everyMs));
        // Asked for anew meanwhile: that one's own wait has it.
        if (readJson(at("asking.json"))?.code !== mine.code) return;
        const answer = await ask("/oauth/token", { grant_type: "urn:ietf:params:oauth:grant-type:device_code", client_id: CLIENT, device_code: mine.code }, { form: true, waitMs: WAIT_MS.save });
        if (answer?.status === 200 && answer.json?.access_token) {
            keepSignIn(answer.json);
            remove(at("ended.json"));
            writeJson(at("approved.json"), { at: now() });
            break;
        }
        const why = answer?.json?.error;
        if (why === "slow_down") everyMs += 2_000;
        else if (why !== undefined && why !== "authorization_pending" && why !== "temporarily_unavailable") break;
    }
    if (readJson(at("asking.json"))?.code === mine?.code) remove(at("asking.json"));
}
async function endSignIn() {
    const held = signIn();
    firstTime("signInOnce");
    for (const name of ["asking.json", "sign-in.json", "approved.json", "ended.json"]) remove(at(name));
    fs.rmSync(at("sessions"), { recursive: true, force: true });
    if (held !== null) await ask("/oauth/revoke", { client_id: CLIENT, token: held.refresh }, { form: true, waitMs: WAIT_MS.save });
    return { line: WORDS.signedOut, context: WORDS.claude.signedOut };
}
async function status(input) {
    const held = await token(), repo = repositoryAt(input.cwd);
    return { line: signInNews(), context: WORDS.claude.status(held === null && signIn() === null ? WORDS.claude.off : WORDS.claude.on(signIn()?.workspace), held === null && signIn() === null ? "" : WORDS.claude.here(repo?.name)) };
}
async function onCommand(input) {
    const name = String(input.command_name ?? "").replace(/^agentpark:/, "");
    const report = state => ({ line: "", context: WORDS.claude.status(state, "") });
    const said = standsAside() ? report(WORDS.claude.aside) : name === "sign-in" ? await beginSignIn() : name === "sign-out" ? await endSignIn() : optionOff("AUTOMATIC_MEMORY") ? report(WORDS.claude.turnedOff) : await status(input);
    return answerOf("UserPromptExpansion", said.line, said.context);
}

// ---- The program ------------------------------------------------------------------------------------------------------------

const HOOKS = { start: onStart, prompt: onPrompt, tool: onTool, stop: onStop, command: onCommand };
async function read() {
    let text = "";
    process.stdin.setEncoding("utf8");
    for await (const chunk of process.stdin) { text += chunk; if (text.length > INPUT_MAX) return null; }
    const input = JSON.parse(text);
    return input && typeof input.session_id === "string" && typeof input.cwd === "string" ? input : null;
}
/** One hook, whole: its answer as Claude Code reads it, or nothing. */
export async function run(mode, input) {
    if (dataDir() === null || !HOOKS[mode] || input === null) return null;
    if (mode !== "command" && (unattended() || optionOff("AUTOMATIC_MEMORY") || standsAside())) return null;
    return HOOKS[mode](input);
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
    let answer = null;
    try {
        if (process.argv[2] === "wait") await waitForApproval();
        else answer = await run(process.argv[2], await read());
    } catch { /* quiet: the session goes on as if this plugin weren't there */ }
    if (answer !== null) process.stdout.write(JSON.stringify(answer));
    // It ends by itself once its connection is closed (cutting it short makes Node.js fail on Windows); a second later at the latest.
    process.exitCode = 0;
    setTimeout(() => process.exit(0), 1_000).unref();
}
