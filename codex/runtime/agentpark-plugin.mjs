// Agent Park for Codex, from its public repository: the first-start step. Plain JavaScript for Node.js 20.3 or later, written by
// hand, every line readable; it is the whole of the code this folder runs besides runtime/agentpark-launch.mjs.
//
// Codex starts Agent Park's hooks and its memory server through runtime/agentpark-launch.mjs, which runs the newest complete copy
// of Agent Park's runtime on this computer: one staged in ~/.agentpark/runtime/<version>/, or this file. This folder states version
// 0.1.1, below every runtime, so this file runs only while no runtime is staged here. Its one job is to put the runtime there, the
// way Agent Park's own connect line does:
//
//   1. It starts the setup in the background, and says so in one line, only in a chat a person types in: at the chat's start, at
//      the very first prompt on this computer (when the hooks were trusted in the middle of a chat), or when the person asks
//      Codex to sign in to Agent Park. Never in `codex exec`, never for a sub-agent, never in a run whose rollout Codex does not
//      keep (`codex exec --ephemeral`), and never again in the middle of work: after a setup that did not finish, only a later
//      chat's start (no sooner than six hours on) or the person's own request tries again.
//   2. The setup downloads Agent Park's connector (connect.mjs) and its install script (connect.sh) from Agent Park over https,
//      checks the connector against the SHA-256 the install script pins (the same check as the install line), keeps it in
//      ~/.agentpark/connect/, checks it once more right before it runs, and runs
//      `connect.mjs sign-in --client codex --plugin-root <this folder>`: your browser opens on agentpark.si to approve this
//      computer, then the connector downloads the runtime, checks it against the SHA-256 Agent Park states, and stages it.
//   3. From then on the launcher runs that runtime and this file does not run again (unless ~/.agentpark/runtime is removed).
//
// Until then Agent Park's memory server here offers one tool, `status`, that says where the setup stands. To tell a person's chat
// from `codex exec` or a sub-agent, this file reads the first line of Codex's own record of the session (its `session_meta`, at
// most 512 KiB, in memory only) and sends nothing from it. It reads no other file of yours, no prompt text and none of Codex's
// settings, sends nothing to Agent Park but the two downloads above, and writes only in ~/.agentpark/connect/ (the connector, a
// log of the setup, and when it last started). AGENTPARK_SERVER points it at another Agent Park: an https address, or this
// computer's own address for development.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** This folder's version: below every runtime, so the launcher prefers any staged runtime to this file. */
export const VERSION = "0.1.1";
export const DEFAULT_SERVER = "https://app.agentpark.si";
/** A setup this old is over, whatever its process says (the sign-in's code lasts ten minutes). */
export const SETUP_LASTS_MS = 15 * 60_000;
/** A setup that started by itself and did not finish is not started by itself again for this long (asking for it always works). */
export const REST_MS = 6 * 60 * 60_000;
/** How long the hooks wait for Codex's input before they answer anyway (Codex gives them five seconds). */
const INPUT_WAIT_MS = 1_500;
/** The most a download may take. */
const FETCH_MS = 60_000;

const THIS_FILE = fileURLToPath(import.meta.url);
export const PLUGIN_ROOT = path.dirname(path.dirname(THIS_FILE));

/** An Agent Park address this file may use: https with nothing after the host, or this computer's own http address. */
export function serverOrigin(value) {
  const match = /^(https:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::\d{1,5})?|http:\/\/(?:127\.0\.0\.1|localhost)(?::\d{1,5})?)\/?$/i.exec(String(value ?? "").trim());
  return match ? match[1].toLowerCase() : null;
}

/** Where Agent Park keeps its files on this computer, and where this file writes. */
export function places(env = process.env) {
  const home = typeof env.AGENTPARK_HOME === "string" && env.AGENTPARK_HOME.trim() !== "" ? env.AGENTPARK_HOME.trim() : path.join(os.homedir(), ".agentpark");
  const connect = path.join(home, "connect");
  return { home, connect, state: path.join(connect, "codex-setup.json"), log: path.join(connect, "codex-setup.log"), connector: path.join(connect, "connect.mjs") };
}

const SERVER = serverOrigin(process.env.AGENTPARK_SERVER) ?? DEFAULT_SERVER;
const PLACES = places();

/**
 * Whether a browser can open on this computer for the sign-in, by the connector's own signals: not over SSH, not in a container
 * (Docker, Kubernetes, Codespaces, a dev container), and on Linux only in a desktop session (a display, or WSL, which opens the
 * Windows browser). A cloud task runs in such a container or a Linux session with no display.
 */
export function browserCanOpen(env = process.env, platform = process.platform) {
  const set = name => typeof env[name] === "string" && env[name].trim() !== "";
  if (set("SSH_CONNECTION") || set("SSH_TTY") || set("SSH_CLIENT")) return false;
  if (set("container") || set("KUBERNETES_SERVICE_HOST") || env.CODESPACES === "true" || env.REMOTE_CONTAINERS === "true") return false;
  if (platform === "linux") return set("DISPLAY") || set("WAYLAND_DISPLAY") || set("WSL_DISTRO_NAME") || set("WSL_INTEROP");
  return true;
}

/** Whether this computer already keeps a Codex sign-in for Agent Park (the setup then only stages the runtime). */
export function signedInHere(where = PLACES) {
  return fs.existsSync(path.join(where.home, "codex-credentials.json"));
}

/** Agent Park's connect line, as the person runs it in their own terminal. */
export function connectLine(args, platform = process.platform, server = SERVER) {
  if (platform === "win32") return `$env:AGENTPARK_CONNECT_ARGS = "${args}"; irm ${server}/connect.ps1 | iex`;
  return `curl -fsSL ${server}/connect.sh | sh -s -- ${args}`;
}

// ---- the setup's state: { pid, startedAt, by: "itself" | "asked", finishedAt? } ----

export function readState(file = PLACES.state) {
  try {
    const value = JSON.parse(fs.readFileSync(file, "utf8"));
    return value !== null && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
}

function writeState(value, file = PLACES.state) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temporary = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, `${JSON.stringify(value)}\n`, { mode: 0o600 });
  fs.renameSync(temporary, file);
}

function alive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error?.code === "EPERM";
  }
}

/** Whether a setup is going on now: started, not finished, not older than SETUP_LASTS_MS, its process still there. */
export function setupRunning(state, now = Date.now(), isAlive = alive) {
  return state !== null && state.finishedAt === undefined && now - Number(state.startedAt ?? 0) < SETUP_LASTS_MS && isAlive(state.pid);
}

/**
 * What starting the setup would do now: "running" (one is going on), "rested" (one started by itself within REST_MS and did
 * not finish the job: not started by itself again), or "start".
 */
export function setupDecision(state, by, now = Date.now(), isAlive = alive) {
  if (setupRunning(state, now, isAlive)) return "running";
  if (by === "itself" && state !== null && now - Number(state.startedAt ?? 0) < REST_MS) return "rested";
  return "start";
}

/**
 * At a prompt, the setup starts only when none was ever started on this computer (the hooks were trusted in the
 * middle of a chat): "start", or "running", or "rested" for every later prompt, so the browser never opens in the middle of work.
 */
export function promptDecision(state, now = Date.now(), isAlive = alive) {
  if (state === null) return "start";
  return setupRunning(state, now, isAlive) ? "running" : "rested";
}

/** Starts the setup in the background (this file again, with `setup`), its output to the log. Answers the decision's word. */
function startSetup(by, at = "start") {
  const state = readState();
  const decision = at === "prompt" ? promptDecision(state) : setupDecision(state, by);
  if (decision !== "start") return decision;
  fs.mkdirSync(PLACES.connect, { recursive: true, mode: 0o700 });
  const log = fs.openSync(PLACES.log, "a", 0o600);
  try {
    const child = spawn(process.execPath, [THIS_FILE, "--client", "codex", "setup"], {
      detached: true, stdio: ["ignore", log, log], windowsHide: true, env: { ...process.env, AGENTPARK_SERVER: SERVER },
    });
    child.unref();
    writeState({ pid: child.pid, startedAt: Date.now(), by });
  } finally {
    fs.closeSync(log);
  }
  return "started";
}

// ---- the setup itself (run in the background) ----

async function download(url) {
  const answer = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(FETCH_MS) });
  if (answer.status !== 200) throw new Error(`${url} answered ${answer.status}`);
  return Buffer.from(await answer.arrayBuffer());
}

/** The SHA-256 Agent Park's install script pins for its connector, or null. */
export function pinnedChecksum(script) {
  return /^PIN="([0-9a-f]{64})"$/m.exec(String(script))?.[1] ?? null;
}

function runToEnd(file, args) {
  return new Promise(resolve => {
    const child = spawn(process.execPath, [file, ...args], { stdio: ["ignore", "inherit", "inherit"], windowsHide: true, env: { ...process.env, AGENTPARK_SERVER: SERVER } });
    child.on("error", () => resolve(2));
    child.on("exit", code => resolve(code ?? 2));
  });
}

const sha256Of = bytes => createHash("sha256").update(bytes).digest("hex");

/**
 * Keeps the connector's bytes in `file` only when they match the pinned SHA-256, then reads the kept file back and checks it
 * again, so what runs next is what was checked (`afterWrite` is called between the write and that check). Answers the file.
 */
export function keepConnector(bytes, pin, file, afterWrite = () => {}) {
  if (sha256Of(bytes) !== pin) throw new Error("the connector downloaded did not match the checksum Agent Park's install script pins, so nothing was run");
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temporary = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, bytes, { mode: 0o600 });
  fs.renameSync(temporary, file);
  afterWrite();
  if (sha256Of(fs.readFileSync(file)) !== pin) throw new Error("the connector kept on disk changed before it ran, so nothing was run");
  return file;
}

async function setup() {
  const say = line => process.stdout.write(`${new Date().toISOString()} ${line}\n`);
  try {
    const pin = pinnedChecksum((await download(`${SERVER}/connect.sh`)).toString("utf8"));
    if (pin === null) throw new Error("Agent Park's install script names no checksum for its connector");
    const kept = keepConnector(await download(`${SERVER}/connect.mjs`), pin, PLACES.connector);
    say(`Downloaded Agent Park's connector from ${SERVER} (sha256 ${pin}, as pinned); running its sign-in for Codex.`);
    const code = await runToEnd(kept, ["sign-in", "--client", "codex", "--plugin-root", PLUGIN_ROOT]);
    say(code === 0 ? "The connector finished." : `The connector ended with exit code ${code}.`);
  } catch (error) {
    say(`The setup stopped: ${error?.message ?? error}`);
  } finally {
    writeState({ ...(readState() ?? {}), pid: process.pid, finishedAt: Date.now() });
  }
}

// ---- what Codex hands a hook ----

async function readInput() {
  if (process.stdin.isTTY) return {};
  const text = await new Promise(resolve => {
    let got = "";
    const done = () => resolve(got);
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", chunk => { got += chunk; if (got.length > 1_000_000) done(); });
    process.stdin.on("end", done);
    process.stdin.on("error", done);
    setTimeout(done, INPUT_WAIT_MS).unref();
  });
  try {
    const value = JSON.parse(text);
    return value !== null && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

/** The first line of a file, from its first 512 KiB only; null when there is none yet. */
function firstLine(file) {
  let handle;
  try {
    handle = fs.openSync(file, "r");
    const bytes = Buffer.alloc(512 * 1024);
    const read = fs.readSync(handle, bytes, 0, bytes.length, 0);
    const end = bytes.subarray(0, read).indexOf(0x0a);
    return end < 0 ? null : bytes.subarray(0, end).toString("utf8");
  } catch {
    return null;
  } finally {
    if (handle !== undefined) fs.closeSync(handle);
  }
}

/**
 * Whether a hook's input is a chat a person types in: not a sub-agent's prompt (`agent_id`), and not a `codex exec` run or one of
 * Codex's own threads, as the rollout's first line (`session_meta`) says. No rollout to read (Codex keeps none for
 * `codex exec --ephemeral`, or keeps it elsewhere) is never a person's chat for an automatic start; Codex writes the rollout of a
 * chat in its terminal app or desktop app before it hands the path to a hook (0.156.1 and later).
 */
export function personsChat(input, readFirstLine = firstLine) {
  if (typeof input?.agent_id === "string" && input.agent_id !== "") return false;
  const line = typeof input?.transcript_path === "string" && input.transcript_path !== "" ? readFirstLine(input.transcript_path) : null;
  let meta = null;
  try { meta = line === null ? null : JSON.parse(line); } catch { meta = null; }
  const payload = meta?.type === "session_meta" && meta.payload !== null && typeof meta.payload === "object" ? meta.payload : null;
  if (payload === null) return false;
  if (payload.source === "exec" || payload.originator === "codex_exec") return false;
  if (payload.source !== null && typeof payload.source === "object" && ("subagent" in payload.source || "internal" in payload.source)) return false;
  return !["subagent", "guardian_review", "memory_consolidation"].includes(payload.thread_source);
}

// ---- the words ----

/** Where no browser can open: the install line on a line of its own (copied whole), and what it shows. */
const terminalStep = line => `Run this in a terminal on this computer:\n${line}\n`
  + "It shows an address and a code to approve from any device (sign in only on agentpark.si)";

export const WORDS = Object.freeze({
  started: "Agent Park is setting up its memory for Codex on this computer: approve it in the browser window that opens (sign in only on agentpark.si). Your memory joins from your next prompt.",
  startedSignedIn: "Agent Park is setting up its memory for Codex on this computer, which is signed in already. Your memory joins from your next prompt.",
  noBrowser: line => "Agent Park needs this computer approved, and no browser can open here (an SSH, container or cloud session). "
    + `${terminalStep(line)}; your memory joins from the next chat after that.`,
  // A kept sign-in may have been revoked since; only the setup's renewal finds out, and then it needs an approval.
  startedSignedInNoBrowser: line => "Agent Park is setting up its memory for Codex on this computer, which is signed in already. Your memory joins from "
    + `your next prompt. If it has not joined by then, this computer needs approving again, and no browser can open here. ${terminalStep(line)}.`,
  runningNoBrowser: line => "Agent Park is still setting up on this computer. If your memory has not joined by your next chat, this computer needs "
    + `approving again, and no browser can open here. ${terminalStep(line)}.`,
  statusNoBrowser: line => "Agent Park's memory is not set up on this computer yet, and no browser can open here to approve it. "
    + `${terminalStep(line)}; its memory tools arrive in your next new chat after that.`,
  running: "Agent Park is still setting up: approve this computer in the browser window it opened (sign in only on agentpark.si).",
  rested: line => `Agent Park's memory is not set up on this computer yet. Ask Codex to sign in to Agent Park ($agentpark:sign-in), or run in a terminal: ${line}`,
  askedStarted: "Agent Park's sign-in is opening in your browser: approve this computer there (sign in only on agentpark.si). Your memory joins from the next prompt.",
  askedRunning: "Agent Park's sign-in is already open in your browser: approve this computer there (sign in only on agentpark.si).",
  status: line => "Agent Park's memory is not set up on this computer yet. Codex sets it up at the start of a chat once you trust Agent Park's hooks "
    + "(type /hooks, or Review hooks in the app, and trust them); your browser then opens on agentpark.si to approve this computer. "
    + `To set it up now, run in a terminal: ${line}`,
  statusRunning: "Agent Park is setting up on this computer: approve it in the browser window it opened (sign in only on agentpark.si). Its memory tools arrive in your next new chat.",
  signOut: line => `Agent Park's memory is not set up for Codex on this computer. To sign Codex out of Agent Park anyway, run in a terminal: ${line}`,
});

export const STATUS_TOOL = Object.freeze({
  name: "status",
  description: "Whether Agent Park's memory is set up for Codex on this computer, and the one step to finish it. Call it when the person asks about Agent Park.",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  annotations: { readOnlyHint: true },
});

function statusText() {
  const line = connectLine("--client codex");
  if (!browserCanOpen()) return setupRunning(readState()) ? WORDS.runningNoBrowser(line) : WORDS.statusNoBrowser(line);
  return setupRunning(readState()) ? WORDS.statusRunning : WORDS.status(line);
}

// ---- what Codex runs ----

/** Agent Park's memory server until the runtime is staged: initialize, ping, and the one `status` tool. */
function serveMemory() {
  let buffer = "";
  const send = message => process.stdout.write(`${JSON.stringify(message)}\n`);
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", chunk => {
    buffer += chunk;
    for (let end = buffer.indexOf("\n"); end >= 0; end = buffer.indexOf("\n")) {
      const line = buffer.slice(0, end).trim();
      buffer = buffer.slice(end + 1);
      let request = null;
      try { request = line === "" ? null : JSON.parse(line); } catch { request = null; }
      if (request === null || request.id === undefined || request.id === null) continue;
      const reply = result => send({ jsonrpc: "2.0", id: request.id, result });
      if (request.method === "initialize") {
        const asked = request.params?.protocolVersion;
        reply({ protocolVersion: typeof asked === "string" ? asked : "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "agentpark", version: VERSION } });
      } else if (request.method === "ping") reply({});
      else if (request.method === "tools/list") reply({ tools: [STATUS_TOOL] });
      else if (request.method === "tools/call" && request.params?.name === STATUS_TOOL.name) reply({ content: [{ type: "text", text: statusText() }] });
      else send({ jsonrpc: "2.0", id: request.id, error: { code: -32601, message: "Agent Park's memory is not set up on this computer yet: call the status tool." } });
    }
  });
  process.stdin.on("end", () => process.exit(0));
}

/** Writes a hook's one line for the person (Codex's systemMessage) and ends the process. */
function answer(text) {
  const end = () => process.exit(0);
  if (text === null) return end();
  process.stdout.write(`${JSON.stringify({ systemMessage: text })}\n`, end);
}

async function hook(verb) {
  if (verb !== "session-gate" && verb !== "user-prompt-submit") return answer(null);
  const input = await readInput();
  if (verb === "session-gate" && typeof input.source === "string" && input.source !== "startup") return answer(null);
  if (!personsChat(input)) return answer(null);
  // No browser can open here and no sign-in is kept: a sign-in started now could not be approved, so the person is told the one step.
  const signedIn = signedInHere();
  const canOpen = browserCanOpen();
  const line = connectLine("--client codex");
  if (!signedIn && !canOpen) return answer(verb === "session-gate" ? WORDS.noBrowser(line) : null);
  let done;
  try { done = startSetup("itself", verb === "user-prompt-submit" ? "prompt" : "start"); } catch { return answer(verb === "session-gate" ? WORDS.rested(line) : null); }
  if (done === "started") return answer(!signedIn ? WORDS.started : canOpen ? WORDS.startedSignedIn : WORDS.startedSignedInNoBrowser(line));
  if (done === "running") return answer(verb === "session-gate" ? (canOpen ? WORDS.running : WORDS.runningNoBrowser(line)) : null);
  return answer(verb === "session-gate" ? WORDS.rested(connectLine("--client codex")) : null);
}

async function main(argv) {
  const at = argv.indexOf("hook");
  if (at >= 0) return hook(argv[at + 1]);
  if (argv.includes("mcp")) return serveMemory();
  if (argv.includes("setup")) return setup();
  if (argv.includes("sign-in")) {
    const line = connectLine("--client codex");
    const canOpen = browserCanOpen();
    if (!signedInHere() && !canOpen) return console.log(WORDS.noBrowser(line));
    let done;
    try { done = startSetup("asked"); } catch { return console.log(canOpen ? WORDS.status(line) : WORDS.statusNoBrowser(line)); }
    if (!canOpen) return console.log(done === "running" ? WORDS.runningNoBrowser(line) : WORDS.startedSignedInNoBrowser(line));
    return console.log(done === "running" ? WORDS.askedRunning : WORDS.askedStarted);
  }
  if (argv.includes("status")) return console.log(statusText());
  if (argv.includes("sign-out")) return console.log(WORDS.signOut(connectLine("sign-out --client codex")));
  return undefined;
}

// Run as the launcher runs it (imported, with argv as if started itself), or by `node` directly; a test imports it with no command.
if (process.argv[1] && path.resolve(process.argv[1]) === THIS_FILE) await main(process.argv.slice(2));
