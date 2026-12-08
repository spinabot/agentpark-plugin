// Agent Park's plugin launcher 1.0.0: generated from its source. Do not edit: rebuild it.

import fs from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

var DEFAULT_SERVER = "https://app.agentpark.si";
var NODE_DOWNLOAD_URL = "https://nodejs.org";
var ADDRESS = /^(https?):\/\/([a-z0-9.-]+)(?::(\d{1,5}))?(?=[/?#]|$)/i;
function originOf(address) {
  if (typeof address !== "string") return null;
  const match = ADDRESS.exec(address.trim());
  if (match === null) return null;
  const scheme = (match[1] ?? "").toLowerCase();
  const host = (match[2] ?? "").toLowerCase();
  if (host === "" || host.startsWith(".") || host.endsWith(".") || host.includes("..") || host.startsWith("-")) return null;
  const port = match[3] === void 0 ? null : Number(match[3]);
  if (port !== null && (port < 1 || port > 65535)) return null;
  const shownPort = port === null || scheme === "https" && port === 443 || scheme === "http" && port === 80 ? "" : `:${port}`;
  if (scheme === "https") return `https://${host}${shownPort}`;
  return host === "127.0.0.1" || host === "localhost" ? `http://${host}${shownPort}` : null;
}
var wordsOs = (platform) => platform === "win32" ? "win32" : platform === "darwin" ? "darwin" : "linux";
function connectorCommand(os, args, server = DEFAULT_SERVER) {
  const base = originOf(server) ?? DEFAULT_SERVER;
  const rest = args.trim().replace(/\s+/g, " ");
  const connectorArgs = /* @__PURE__ */ Object.freeze(rest === "" ? [] : rest.split(" "));
  if (os === "win32") return /* @__PURE__ */ Object.freeze({ text: `$env:AGENTPARK_CONNECT_ARGS = "${rest}"; irm ${base}/connect.ps1 | iex`, where: "terminal", connectorArgs });
  return /* @__PURE__ */ Object.freeze({ text: `curl -fsSL ${base}/connect.sh | sh${rest ? ` -s -- ${rest}` : ""}`, where: "terminal", connectorArgs });
}
function doThis(command, os, purpose) {
  if (command.where === "host") return `Type ${command.text} ${purpose}.`;
  return `${upperFirst(purpose)}, run in ${os === "win32" ? "PowerShell" : "a terminal"}: ${command.text}`;
}
var nodeMissingLine = (floor) => `Agent Park memory cannot run here: Node.js ${floor} or later is needed. Install it from ${NODE_DOWNLOAD_URL}, then start a new session.`;
var filesMissingLineFor = (client, os) => `Agent Park memory's files are missing here. ${doThis(connectorCommand(os, client === "claude-code" ? "" : `--client ${client}`), os, "to install it again")}`;
var upperFirst = (text) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

function brokenInstallReplyFor(problem, client, os, nodeFloor) {
  return JSON.stringify({ systemMessage: problem === "node-missing" ? nodeMissingLine(nodeFloor) : filesMissingLineFor(client, os) });
}

function joinPath(os, ...parts) {
  const present = parts.filter((part) => part !== "");
  if (os !== "win32") return present.join("/").replace(/\/{2,}/g, "/");
  const joined = present.join("\\").replace(/\//g, "\\");
  const unc = joined.startsWith("\\\\");
  const body = joined.replace(/\\{2,}/g, "\\");
  return unc ? `\\${body}` : body;
}
function homeDir(os, env) {
  if (os === "win32") {
    if (nonEmpty(env.USERPROFILE)) return env.USERPROFILE;
    if (nonEmpty(env.HOME)) return env.HOME;
    return nonEmpty(env.HOMEDRIVE) && nonEmpty(env.HOMEPATH) ? `${env.HOMEDRIVE}${env.HOMEPATH}` : null;
  }
  return nonEmpty(env.HOME) ? env.HOME : null;
}
function agentParkDir(os, env) {
  if (nonEmpty(env.AGENTPARK_HOME)) return env.AGENTPARK_HOME;
  const home = homeDir(os, env);
  return home === null ? null : joinPath(os, home, ".agentpark");
}
function nonEmpty(value) {
  return typeof value === "string" && value.trim() !== "";
}

var VERSION = /^v?(\d{1,9})\.(\d{1,9})\.(\d{1,9})(?:-([0-9A-Za-z.-]{1,64}))?$/;
function parseVersion(value) {
  if (typeof value !== "string") return null;
  const match = VERSION.exec(value.trim());
  if (match === null) return null;
  return { parts: [Number(match[1]), Number(match[2]), Number(match[3])], pre: match[4] ?? null };
}
function compareVersions(a, b) {
  const left = parseVersion(a);
  const right = parseVersion(b);
  if (left === null || right === null) return left === right ? 0 : left === null ? -1 : 1;
  for (let i = 0; i < 3; i++) if (left.parts[i] !== right.parts[i]) return (left.parts[i] ?? 0) < (right.parts[i] ?? 0) ? -1 : 1;
  if (left.pre === right.pre) return 0;
  if (left.pre === null) return 1;
  if (right.pre === null) return -1;
  return comparePre(left.pre, right.pre);
}
function comparePre(a, b) {
  const left = a.split(".");
  const right = b.split(".");
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const x = left[i];
    const y = right[i];
    if (x === void 0) return -1;
    if (y === void 0) return 1;
    if (x === y) continue;
    const xn = /^\d+$/.test(x);
    const yn = /^\d+$/.test(y);
    if (xn && yn) return Number(x) < Number(y) ? -1 : 1;
    if (xn !== yn) return xn ? -1 : 1;
    return x < y ? -1 : 1;
  }
  return 0;
}
var versionBelow = (version, floor) => compareVersions(version, floor) < 0;
var NODE_FLOOR = "20.3.0";
var NODE_FLOOR_WORDS = 20.3;
var nodeBelowFloor = (processVersion) => versionBelow(processVersion, NODE_FLOOR);

var PLUGIN_NAME = "agentpark";
var RUNTIME_FOLDER = "runtime";
var ENTRY_FILES = /* @__PURE__ */ Object.freeze({ plugin: "agentpark-plugin.mjs", ruleset: "agentpark-ruleset.mjs" });
var STAGED_MANIFEST = "agentpark-runtime.json";
var MANIFEST_FILES = /* @__PURE__ */ Object.freeze([".claude-plugin/plugin.json", ".codex-plugin/plugin.json", ".cursor-plugin/plugin.json", "gemini-extension.json", "plugin.json", ".muse-plugin/plugin.json", STAGED_MANIFEST]);
var ORPHANED_MARK = ".orphaned_at";
var ROOT_VARIABLES = /* @__PURE__ */ Object.freeze(["CLAUDE_PLUGIN_ROOT", "PLUGIN_ROOT", "CURSOR_PLUGIN_ROOT"]);
var SESSION_START_HOOK = "session-gate";
var SEPARATORS = { win32: /[\\/]+/, posix: /\/+/ };
var style = (os) => os === "win32" ? "win32" : "posix";
function isAbsolutePath(os, path) {
  return style(os) === "win32" ? /^(?:[A-Za-z]:[\\/]|\\\\[^\\/])/.test(path) : path.startsWith("/");
}
function split(os, path) {
  const trimmed = path.replace(style(os) === "win32" ? /[\\/]+$/ : /\/+$/, "");
  const parts = trimmed.split(SEPARATORS[style(os)]);
  const name = parts.pop() ?? "";
  const parent = trimmed.slice(0, Math.max(0, trimmed.length - name.length)).replace(style(os) === "win32" ? /[\\/]+$/ : /\/+$/, "");
  return { parent: parent === "" && trimmed.startsWith("/") ? "/" : parent, name };
}
function isUnexpanded(value) {
  if (typeof value !== "string" || value.trim() === "") return true;
  return /\$\{|\$env:/i.test(value) || /(?:^|[\\/])\$[A-Za-z_]/.test(value) || /%[A-Za-z_][A-Za-z0-9_]*%/.test(value);
}
function parseLaunchArgs(argv) {
  let root = null;
  let entry = "plugin";
  let at = 0;
  while (at < argv.length) {
    const arg = argv[at];
    const [flag, inline] = arg.startsWith("--") && arg.includes("=") ? [arg.slice(0, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)] : [arg, null];
    if (flag !== "--root" && flag !== "--entry") break;
    const value = inline ?? argv[at + 1];
    if (value === void 0) return null;
    if (flag === "--root") root = value;
    else if (value in ENTRY_FILES) entry = value;
    else return null;
    at += inline === null ? 2 : 1;
  }
  return { root, entry, forward: /* @__PURE__ */ Object.freeze(argv.slice(at)) };
}
function clientOf(forward) {
  for (let i = 0; i < forward.length; i++) {
    const arg = forward[i];
    if (arg === "--") break;
    const value = arg === "--client" ? forward[i + 1] : arg.startsWith("--client=") ? arg.slice("--client=".length) : void 0;
    if (value !== void 0) return /^[a-z][a-z0-9-]{0,39}$/.test(value) ? value : "claude-code";
  }
  return "claude-code";
}
var isSessionStart = (forward) => {
  const at = forward.indexOf("hook");
  return at !== -1 && forward[at + 1] === SESSION_START_HOOK;
};
function ownership(io, os, root) {
  let version = null;
  for (const manifest of MANIFEST_FILES) {
    const file = joinPath(os, root, ...manifest.split("/"));
    if (!io.isFile(file)) continue;
    let value;
    try {
      value = JSON.parse(io.readText(file) ?? "");
    } catch {
      return { kind: "other" };
    }
    const named = value !== null && typeof value === "object" ? value : {};
    if (named.name !== PLUGIN_NAME || parseVersion(named.version) === null) return { kind: "other" };
    version ??= String(named.version).trim().replace(/^v/, "");
  }
  return version === null ? { kind: "none" } : { kind: "ours", version };
}
function copyIn(io, os, root, entry) {
  const owned = ownership(io, os, root);
  if (owned.kind !== "ours") return null;
  const entryFile = joinPath(os, root, RUNTIME_FOLDER, ENTRY_FILES[entry]);
  if (!io.isFile(entryFile)) return null;
  return { root, version: owned.version, entryFile, orphaned: io.isFile(joinPath(os, root, ORPHANED_MARK)) };
}
function versionSiblings(io, os, root) {
  const { parent, name } = split(os, root);
  if (parent === "" || parseVersion(name) === null) return [];
  return io.subfolders(parent).filter((sibling) => sibling !== name && parseVersion(sibling) !== null).map((sibling) => joinPath(os, parent, sibling));
}
function stagedRoots(io, os, env) {
  const base = agentParkDir(os, env);
  if (base === null) return [];
  const dir = joinPath(os, base, RUNTIME_FOLDER);
  return io.subfolders(dir).filter((name) => parseVersion(name) !== null).map((name) => joinPath(os, dir, name));
}
function ranked(copies, home) {
  return [...copies].sort((a, b) => Number(a.orphaned) - Number(b.orphaned) || compareVersions(b.version, a.version) || Number(b.root === home) - Number(a.root === home));
}
function resolveLaunch(io, request) {
  const { os, env } = request;
  const args = parseLaunchArgs(request.argv);
  if (args === null) return { kind: "bad-arguments" };
  const own = split(os, request.launcherFile).parent;
  const given = [args.root, ...ROOT_VARIABLES.map((name) => env[name])].filter((value) => !isUnexpanded(value) && isAbsolutePath(os, value.trim())).map((value) => value.trim());
  const candidates = [...split(os, own).name === RUNTIME_FOLDER ? [split(os, own).parent] : [], ...given];
  let home = null;
  for (const root of candidates) {
    const owned = ownership(io, os, root);
    if (owned.kind === "none") continue;
    if (owned.kind === "other") return { kind: "not-ours" };
    home = root;
    break;
  }
  if (home === null) return { kind: "not-ours" };
  const roots = [.../* @__PURE__ */ new Set([home, ...versionSiblings(io, os, home), ...stagedRoots(io, os, env)])];
  const copies = roots.map((root) => copyIn(io, os, root, args.entry)).filter((copy) => copy !== null);
  if (copies.length === 0) return { kind: "files-missing", forward: args.forward };
  return { kind: "run", copies: /* @__PURE__ */ Object.freeze(ranked(copies, home)), forward: args.forward };
}
var vanished = (error) => {
  const code = error == null ? void 0 : error.code;
  return code === "ERR_MODULE_NOT_FOUND" || code === "ENOENT";
};
var hostOs = (platform) => platform === "win32" ? "win32" : platform === "darwin" ? "darwin" : platform === "linux" ? "linux" : "other";
async function runLauncher(host) {
  var _a;
  const forward = ((_a = parseLaunchArgs(host.argv)) == null ? void 0 : _a.forward) ?? [];
  const tell = (problem) => {
    const said = isSessionStart(forward);
    if (said) host.write(`${brokenInstallReplyFor(problem, clientOf(forward), wordsOs(host.platform), NODE_FLOOR_WORDS)}
`);
    return { kind: "told", problem, said };
  };
  if (nodeBelowFloor(host.nodeVersion)) return tell("node-missing");
  const plan = resolveLaunch(host.io, { launcherFile: host.launcherFile, argv: host.argv, env: host.env, os: hostOs(host.platform) });
  if (plan.kind === "not-ours" || plan.kind === "bad-arguments") return { kind: "quiet", why: plan.kind };
  if (plan.kind === "files-missing") return tell("files-missing");
  for (const copy of plan.copies) {
    try {
      await host.importEntry(copy.entryFile, plan.forward);
      return { kind: "ran", copy };
    } catch (error) {
      if (!vanished(error)) return { kind: "quiet", why: "load-failed" };
    }
  }
  return tell("files-missing");
}

var nodeLaunchIo = /* @__PURE__ */ Object.freeze({
  readText: (file) => {
    try {
      return fs.readFileSync(file, "utf8");
    } catch {
      return null;
    }
  },
  isFile: (file) => {
    try {
      return fs.statSync(file).isFile();
    } catch {
      return false;
    }
  },
  subfolders: (dir) => {
    try {
      return fs.readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    } catch {
      return [];
    }
  }
});
async function launchFromNode(launcherUrl) {
  await runLauncher({
    io: nodeLaunchIo,
    launcherFile: fileURLToPath(launcherUrl),
    argv: process.argv.slice(2),
    env: process.env,
    platform: process.platform,
    nodeVersion: process.version,
    importEntry: async (file, forward) => {
      process.argv = [process.argv[0] ?? process.execPath, file, ...forward];
      await import(pathToFileURL(file).href);
    },
    write: (text) => {
      process.stdout.write(text);
    }
  });
}

await launchFromNode(import.meta.url);
