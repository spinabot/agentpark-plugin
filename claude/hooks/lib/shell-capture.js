// Copyright (c) 2026 Spinabot Inc. All rights reserved. Use is governed by the Agent Park Plugin Licence in LICENSE.
/**
 * Coding memory's capture of a shell command: the files a command reads and the
 * files it changes, by their paths inside the project. Only names and paths leave the computer, never contents.
 *
 * What counts as a change is what reaches a write:
 *   - a redirection into a file (`> f`, `>>f`, `2>f`, `&>f`), tee's files, rm/unlink, mv (both ends), cp/install's
 *     destination (its sources are read), touch/truncate, git checkout -- / git restore (not --staged alone), git mv/rm;
 *   - sed or perl with -i / --in-place anywhere among their options (their script is not a file);
 *   - a patch given on stdin to patch, git apply or apply_patch (the files it names);
 *   - a script run by an interpreter: `python3 -c`, `node -e`, `bash -c`, or a heredoc whose opener runs an interpreter on
 *     stdin (python - / node / bash / sh / perl / ruby with no script file). In a Python or JavaScript script only the names
 *     that reach a write are changed: a literal opened for writing, Path(...).write_text, os.remove, a variable assigned a
 *     literal and then written through, a loop's names written through, a function's parameter written through (the
 *     literals passed for it). Every other path the script names is read. A shell script is read as shell.
 * A heredoc into cat or tee is a file's content: its names are neither read nor changed. Everything else a command names is
 * read; a test or build run names nothing it reads (its redirections still count).
 * Paths: relative ones from the folder the command runs in (`cd` and `pushd` followed, a subshell's cd only inside it, a
 * cd into a variable or out of the project leads nowhere: nothing after it is named); an absolute path or folder counts
 * only inside the session's folder (`root`).
 */
/** A test or build run, by its first words. */
export const RUNNER = new RegExp([
    "^(\\w+=\\S*\\s+)*(time\\s+|nice\\s+(-n\\s*\\d+\\s+)?|timeout\\s+\\S+\\s+)*(",
    "python3?(\\.\\d+)?\\s+(-\\w+\\s+)*(-m\\s+(unittest|pytest|nose2)\\b|\\S*test\\w*\\.py\\b|manage\\.py\\s+test\\b|runtests\\.py\\b)",
    "|pytest\\b|py\\.test\\b|tox\\b|npm\\s+(run\\s+)?(test|build|lint)\\b|npx\\s+(jest|vitest|mocha|tsc)\\b|node\\s+--test\\b|jest\\b|vitest\\b",
    "|go\\s+(test|build|vet)\\b|cargo\\s+(test|build|check)\\b|make\\s+(test|check|build)?\\b|bin\\/test\\b|\\.\\/\\S*test\\S*)",
].join(""));
const EXT = "py|pyi|js|jsx|mjs|cjs|ts|tsx|go|rs|java|kt|rb|php|c|h|cc|cpp|hpp|cs|swift|md|rst|txt|json|toml|yaml|yml|ini|cfg|csv|html|css|scss|sql|sh";
/** A whole word that is a path (relative, maybe with ./ or ../ parts) to a source or text file. */
const PATH_WORD = new RegExp(`^(?:\\.{1,2}/)*(?:[\\w@+.-]+/)*[\\w@+-][\\w@+.-]*\\.(?:${EXT})$`);
/** Whether a path from the project's root is one a work record keeps (relative, inside, a kept extension). */
export function keptPath(path) {
    return PATH_WORD.test(path) && !path.split("/").includes("..") && !path.startsWith("./");
}
/** A path inside a longer word (`--file=x.py`, `x.py:12`): relative, plain. */
const PATH_IN = new RegExp(`(?:^|[\\s'"(=,])((?:[\\w@+-]+/)*[\\w@+.-]+\\.(?:${EXT}))(?=$|[\\s'"),;:|>])`, "g");
/** One shell line as tokens: words (quotes removed; `dyn` when it holds a $ or a backquote outside single quotes), redirection operators, separators, subshell parentheses. */
export function shellTokens(line) {
    const out = [];
    let word = "";
    let had = false;
    let dyn = false;
    let quoted = false;
    const flush = () => { if (had || word !== "")
        out.push({ t: "word", text: word, dyn, quoted }); word = ""; had = false; dyn = false; quoted = false; };
    for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === "'") {
            quoted = true;
            const end = line.indexOf("'", i + 1);
            const stop = end < 0 ? line.length : end;
            word += line.slice(i + 1, stop);
            had = true;
            i = stop;
            continue;
        }
        if (c === "\"") {
            had = true;
            quoted = true;
            for (i++; i < line.length && line[i] !== "\""; i++) {
                if (line[i] === "\\" && i + 1 < line.length) {
                    word += line[++i];
                    continue;
                }
                if (line[i] === "$" || line[i] === "`")
                    dyn = true;
                word += line[i];
            }
            continue;
        }
        if (c === "\\" && i + 1 < line.length) {
            word += line[++i];
            had = true;
            quoted = true;
            continue;
        }
        if (c === "$" && line[i + 1] === "(") {
            // $( ... ) or $(( ... )): one dynamic piece of the word, its parentheses balanced
            let depth = 0;
            let j = i + 1;
            for (; j < line.length; j++) {
                if (line[j] === "(")
                    depth++;
                else if (line[j] === ")") {
                    depth--;
                    if (depth === 0)
                        break;
                }
            }
            word += line.slice(i, j + 1);
            dyn = true;
            had = true;
            i = j;
            continue;
        }
        if (c === "$" || c === "`") {
            dyn = true;
            word += c;
            continue;
        }
        if (c === " " || c === "\t") {
            flush();
            continue;
        }
        if (c === "#" && word === "" && !had)
            break;
        if (c === ";" || (c === "&" && line[i + 1] === "&") || (c === "|" && line[i + 1] === "|")) {
            flush();
            out.push({ t: "sep" });
            if (c !== ";")
                i++;
            continue;
        }
        if (c === "|") {
            flush();
            out.push({ t: "sep", pipe: true });
            continue;
        }
        if (c === "&" && line[i + 1] !== ">") {
            flush();
            out.push({ t: "sep" });
            continue;
        }
        if (c === "(" && word === "" && !had) {
            out.push({ t: "open" });
            continue;
        }
        if (c === ")") {
            flush();
            out.push({ t: "close" });
            continue;
        }
        if (c === "<" || c === ">" || (c === "&" && line[i + 1] === ">")) {
            let fd = "";
            if (/^\d+$/.test(word) && !had) {
                fd = word;
                word = "";
            }
            else
                flush();
            const m = /^(<<<|<<-|<<|<&|<>|<|&>>|&>|>>|>&|>\||>)/.exec(line.slice(i));
            out.push({ t: "op", op: fd + m[1] });
            i += m[1].length - 1;
            continue;
        }
        word += c;
    }
    flush();
    return out;
}
/** A path from the folder `dir` as a path from the project's root, or null when it leaves the project. */
export function inProject(dir, path, folder = false) {
    const parts = dir === "" ? [] : dir.split("/");
    for (const part of path.split("/")) {
        if (part === "" || part === ".")
            continue;
        if (part === "..") {
            if (parts.length === 0)
                return null;
            parts.pop();
            continue;
        }
        parts.push(part);
    }
    const joined = parts.join("/");
    return joined === "" && !folder ? null : joined;
}
/** An absolute path inside the session's folder, from the project's root; else null. */
function underRoot(path, root, folder = false) {
    const base = root === null ? "" : root.replace(/\/+$/, "");
    if (base === "" || !path.startsWith("/"))
        return null;
    const plain = path.replace(/\/+$/, "");
    if (plain === base)
        return folder ? "" : null;
    return plain.startsWith(`${base}/`) ? inProject("", plain.slice(base.length + 1), folder) : null;
}
/** Devices that are never a file of a project. */
const DEVICES = /^\/dev\/(?:null|zero|stdout|stderr|tty|fd\/\d+)$/;
/** The folders a system keeps for temporary files (on macOS each also under the /private prefix), and /dev. */
const SCRATCH = ["/tmp", "/private/tmp", "/var/folders", "/private/var/folders", "/dev"];
/**
 * Whether a redirection's target is surely outside the project (a path's spelling cannot tell, since a
 * symlink, macOS's /private prefix for the temporary folder or a different case on a case-insensitive disk names the same folder): a device, or a
 * temporary folder or /dev when the project's folder is not under any of them. Every other absolute target counts as inside.
 */
function outsideProject(target, root) {
    if (!target.startsWith("/"))
        return false;
    const resolve = (path) => { const parts = []; for (const part of path.split("/")) {
        if (part === "" || part === ".")
            continue;
        if (part === "..")
            parts.pop();
        else
            parts.push(part);
    } return `/${parts.join("/")}`; };
    const plain = resolve(target);
    if (DEVICES.test(plain))
        return true;
    if (root === null || !root.startsWith("/"))
        return false;
    const under = (path, dir) => path === dir || path.startsWith(`${dir}/`);
    const base = resolve(root).toLowerCase();
    if (SCRATCH.some(dir => under(base, dir)))
        return false;
    return SCRATCH.some(dir => under(plain, dir));
}
class Files {
    root;
    read = [];
    changed = [];
    /** A command ran that this reading cannot prove read-only. */
    unproven = false;
    constructor(root) {
        this.root = root;
    }
    /** Every path a word names: the word itself when it is a path, else plain paths inside it. */
    paths(word, dir) {
        if (word.startsWith("/")) {
            const inside = underRoot(word, this.root);
            return inside !== null && PATH_WORD.test(inside) ? [inside] : [];
        }
        if (dir === null || word.startsWith("~"))
            return [];
        if (PATH_WORD.test(word)) {
            const p = inProject(dir, word);
            return p === null ? [] : [p];
        }
        const found = [];
        for (const m of word.matchAll(PATH_IN)) {
            const p = inProject(dir, m[1]);
            if (p !== null)
                found.push(p);
        }
        return found;
    }
    add(path, write) { const list = write ? this.changed : this.read; if (!list.includes(path))
        list.push(path); }
    word(word, dir, write) { for (const p of this.paths(word, dir))
        this.add(p, write); }
    result() { return { read: this.read.filter(p => !this.changed.includes(p)), changed: [...this.changed] }; }
}
/** Whether a line runs a command inside another: $( ... ), backquotes, <( ... ) or >( ... ), outside single quotes. */
function substitutes(line) {
    let quote = null;
    for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (quote === "'") {
            if (c === "'")
                quote = null;
            continue;
        }
        if (c === "\\") {
            i++;
            continue;
        }
        if (quote === null && c === "'") {
            quote = c;
            continue;
        }
        if (c === "\"") {
            quote = quote === null ? c : null;
            continue;
        }
        if (c === "`" || (c === "$" && line[i + 1] === "("))
            return true;
        if (quote === null && (c === "<" || c === ">") && line[i + 1] === "(")
            return true;
    }
    return false;
}
/** Whether a line ends inside a single- or double-quoted word. */
function quoteOpen(line) {
    let quote = null;
    for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (quote === null && c === "#" && (i === 0 || /\s/.test(line[i - 1])))
            return false;
        if (quote === null && c === "\\") {
            i++;
            continue;
        }
        if (quote === "\"" && c === "\\") {
            i++;
            continue;
        }
        if (quote === null && (c === "'" || c === "\""))
            quote = c;
        else if (c === quote)
            quote = null;
    }
    return quote !== null;
}
/** The files a shell command reads and changes, by their paths inside the project (see the module's comment). */
export function shellFiles(command, root = null) {
    const { read, changed } = shellCapture(command, root);
    return { read, changed };
}
/**
 * The files a shell command reads and changes, and whether this reading proves it read-only: only commands known to read (cat, grep, sed with no -i and no w, W or e command at any address, find
 * without -exec or -delete, git's reading subcommands, a test run that rewrites no expected file, a script whose every call
 * reads), with no write redirection except to a device or an absolute path that resolves outside the session's folder. Any
 * other command (sed/perl -i, cp, mv, rm, ln, dd, install, tee, a formatter, a build, an unknown program or script, and a
 * writer on a path it names exactly) is not proven: it may have changed
 * files nobody named, and the work record says its changes are not verified.
 */
export function shellCapture(command, root = null) {
    const files = new Files(root);
    runShell(command.split("\n"), "", files, new Map());
    return { ...files.result(), readOnly: !files.unproven };
}
/** Commands that only read (their own options aside, judged in provenReadOnly). */
const READ_ONLY = new Set(["cat", "head", "tail", "less", "more", "ls", "tree", "wc", "grep", "egrep", "fgrep", "rg", "ag", "ack", "diff", "cmp", "file", "stat", "du", "df",
    "pwd", "echo", "printf", "which", "type", "whereis", "date", "true", "false", "test", "[", "basename", "dirname", "realpath", "readlink", "cut", "tr", "nl", "column", "jq",
    "whoami", "uname", "id", "hostname", "sleep", "seq", "xxd", "od", "hexdump", "md5", "md5sum", "shasum", "sha1sum", "sha256sum", "cksum", "comm", "paste", "join", "fold",
    "expand", "rev", "tac", "strings", "export", "unset", "set", "local", "exit", "return", "wait", "ps", "env", "sort", "uniq", "find", "sed", "awk", "perl", "git", ":"]);
/**
 * A test or check run. npm test, make test and tox run the
 * project's own scripts and are taken as reads, because what they write is caches and coverage, not source; a run that updates
 * snapshots or goldens (an update flag, or an environment name with UPDATE, SNAPSHOT or GOLDEN) writes source and is not.
 */
const CHECK_RUN = /^(python3?(\.\d+)?\s+(-\w+\s+)*-m\s+(unittest|pytest|nose2)\b|pytest\b|py\.test\b|tox\b|npm\s+(run\s+)?test\b|npx\s+(jest|vitest|mocha)\b|npx\s+tsc\b.*--noEmit|tsc\b.*--noEmit|node\s+--test\b|jest\b|vitest\b|go\s+(test|vet)\b|cargo\s+(test|check)\b|make\s+(test|check)\b)/;
/** A flag or an environment name that has a test run rewrite its expected files (snapshots, goldens, recorded cassettes). */
const UPDATE_FLAG = /^(-u|--?[\w.-]*(update|snapshot|golden|regen|bless|overwrite|accept|record)[\w.-]*|--ci=false)(=.*)?$/i;
const UPDATE_ENV = /UPDATE|SNAPSHOT|GOLDEN|REGEN|BLESS|OVERWRITE|ACCEPT|RECORD|INSTA|TRYBUILD/i;
/** Whether a test run's own words or environment have it rewrite expected files. */
function updatesExpected(words, envNames) {
    return words.some(w => UPDATE_FLAG.test(w)) || envNames.some(n => UPDATE_ENV.test(n));
}
/**
 * git subcommands that change no file in the work tree. Not commit (pre-commit hooks commonly run
 * formatters that rewrite files), not push (the pre-push hook, the same reason), not stash apart from
 * `stash list` and `stash show`, and config or remote only when they read (a value set, core.fsmonitor, an alias or a remote's
 * URL, arms a program that a later command runs).
 */
const GIT_READS = new Set(["status", "log", "diff", "show", "branch", "rev-parse", "ls-files", "ls-tree", "blame", "grep", "describe", "remote", "config", "cat-file", "shortlog", "reflog",
    "tag", "whatchanged", "add", "fetch", "help", "version", "merge-base", "rev-list", "name-rev", "for-each-ref", "show-ref", "count-objects", "fsck"]);
/**
 * Whether a sed script may write a file or run a command (a w after a range or a step address counts too).
 * The script is read command by command, as sed reads it: an address (a line, first~step, $, /re/ or \cREc, then a second
 * one after a comma, +N or ~N), any !, then the command. True for a w, W or e command at any address, an s command with the
 * w or e flag, and anything this reading does not know (an unknown command, an unterminated regex, a stray character).
 */
export function sedScriptWrites(script) {
    const n = script.length;
    let i = 0;
    const blank = () => { while (i < n && (script[i] === " " || script[i] === "\t"))
        i++; };
    /** From a delimiter to the one that closes it (brackets in a regex hold it literally); false when it never closes. */
    const delimited = (regex) => {
        const d = script[i];
        if (d === undefined || d === "\n" || d === "\\")
            return false;
        for (i++; i < n && script[i] !== d; i++) {
            if (script[i] === "\\") {
                i++;
                continue;
            }
            if (script[i] === "\n" && regex)
                return false;
            if (regex && script[i] === "[") {
                let j = i + 1;
                if (script[j] === "^")
                    j++;
                if (script[j] === "]")
                    j++;
                while (j < n && script[j] !== "]") {
                    if (script[j] === "[" && /[:.=]/.test(script[j + 1] ?? "")) {
                        const close = script.indexOf(`${script[j + 1]}]`, j + 2);
                        if (close < 0)
                            return false;
                        j = close + 2;
                        continue;
                    }
                    j++;
                }
                if (j >= n)
                    return false;
                i = j;
            }
        }
        if (i >= n)
            return false;
        i++;
        return true;
    };
    const address = (second) => {
        const c = script[i];
        if (c === undefined)
            return true;
        if (/\d/.test(c)) {
            while (/\d/.test(script[i] ?? ""))
                i++;
            if (script[i] === "~") {
                i++;
                while (/\d/.test(script[i] ?? ""))
                    i++;
            }
            return true;
        }
        if (second && (c === "+" || c === "~")) {
            i++;
            if (!/\d/.test(script[i] ?? ""))
                return false;
            while (/\d/.test(script[i] ?? ""))
                i++;
            return true;
        }
        if (c === "$") {
            i++;
            return true;
        }
        if (c === "/" || c === "\\") {
            if (c === "\\")
                i++;
            if (!delimited(true))
                return false;
            while (script[i] === "I" || script[i] === "M")
                i++;
            return true;
        }
        return true;
    };
    /** To the end of the line (a, i, c's text, which a backslash before the newline continues) or of the command (labels, file names). */
    const toEnd = (stopAtSemicolon) => {
        while (i < n && script[i] !== "\n" && !(stopAtSemicolon && (script[i] === ";" || script[i] === "}"))) {
            if (script[i] === "\\")
                i++;
            i++;
        }
    };
    while (true) {
        while (i < n && /[\s;]/.test(script[i]))
            i++;
        if (i >= n)
            return false;
        if (script[i] === "#") {
            toEnd(false);
            continue;
        }
        if (!address(false))
            return true;
        blank();
        if (script[i] === ",") {
            i++;
            blank();
            if (!address(true))
                return true;
            blank();
        }
        while (script[i] === "!") {
            i++;
            blank();
        }
        const c = script[i++];
        if (c === undefined)
            return false;
        if (c === "{" || c === "}")
            continue;
        if (c === "w" || c === "W" || c === "e")
            return true;
        if (c === "s") {
            if (!delimited(true))
                return true;
            i--;
            if (!delimited(false))
                return true;
            while (i < n && /[gpiImM0-9]/.test(script[i]))
                i++;
            if (script[i] === "w" || script[i] === "e")
                return true;
        }
        else if (c === "y") {
            if (!delimited(false))
                return true;
            i--;
            if (!delimited(false))
                return true;
        }
        else if (c === "a" || c === "i" || c === "c") {
            toEnd(false);
            continue;
        }
        else if (c === ":" || c === "b" || c === "t" || c === "T" || c === "r" || c === "R" || c === "v") {
            toEnd(true);
            continue;
        }
        else if (c === "q" || c === "Q" || c === "l" || c === "L") {
            blank();
            while (/\d/.test(script[i] ?? ""))
                i++;
        }
        else if (!"=dDgGhHnNpPxzF".includes(c))
            return true;
        blank();
        if (i < n && !/[;\n}#]/.test(script[i]))
            return true;
    }
}
/** sed's scripts and whether it edits in place; null when a script comes from a file (-f) or an option is not one this reading knows. */
function sedArgs(args) {
    let inPlace = false;
    const scripts = [];
    const operands = [];
    for (let k = 0; k < args.length; k++) {
        const a = args[k];
        const t = a.text;
        if (t === "--") {
            operands.push(...args.slice(k + 1));
            break;
        }
        if (t === "-" || !t.startsWith("-")) {
            operands.push(a);
            continue;
        }
        if (a.dyn)
            return null;
        if (t.startsWith("--")) {
            const eq = t.indexOf("=");
            const opt = eq < 0 ? t : t.slice(0, eq);
            if (opt === "--in-place") {
                inPlace = true;
                continue;
            }
            if (opt === "--expression") {
                if (eq >= 0)
                    scripts.push({ text: t.slice(eq + 1), dyn: a.dyn });
                else {
                    const sc = args[++k];
                    if (sc === undefined)
                        return null;
                    scripts.push(sc);
                }
                continue;
            }
            if (eq < 0 && ["--quiet", "--silent", "--regexp-extended", "--posix", "--debug", "--sandbox", "--separate", "--unbuffered", "--null-data", "--zero-terminated", "--binary"].includes(opt))
                continue;
            return null;
        }
        const letters = t.slice(1);
        for (let j = 0; j < letters.length; j++) {
            const ch = letters[j];
            if ("nErsuzab".includes(ch))
                continue;
            if (ch === "i" || ch === "I") {
                inPlace = true;
                // GNU: the rest of the word is the suffix; BSD: the next word is, when it is '' or starts with a dot
                if (j === letters.length - 1 && (args[k + 1]?.text === "" || /^\.[\w.-]*$/.test(args[k + 1]?.text ?? "")))
                    k++;
                break;
            }
            if (ch === "e") {
                const rest = letters.slice(j + 1);
                if (rest !== "")
                    scripts.push({ text: rest, dyn: a.dyn });
                else {
                    const sc = args[++k];
                    if (sc === undefined)
                        return null;
                    scripts.push(sc);
                }
                break;
            }
            return null;
        }
    }
    if (scripts.length === 0) {
        const first = operands[0];
        if (first === undefined)
            return null;
        scripts.push(first);
    }
    return { inPlace, scripts };
}
/** Whether one simple command, as written, only reads (see shellCapture). `envNames`: the names it sets in its environment. */
function provenReadOnly(name, args, envNames) {
    const words = args.map(a => a.text);
    const text = [name, ...words].join(" ");
    if (CHECK_RUN.test(text))
        return !updatesExpected(words, envNames);
    if (!READ_ONLY.has(name))
        return false;
    if (words.some(w => w === "--output" || w.startsWith("--output=")))
        return false;
    // options that write a file or run another program: sort's -o and --compress-program, tree -o, xxd -r or an output file,
    // rg --pre and --hostname-bin, ag/ack --pager, file -C, less -o/-O (a log file)
    if (name === "sort")
        return !words.some(w => w === "-o" || /^-[a-zA-Z]*o/.test(w) || w.startsWith("--compress-program"));
    if (name === "tree")
        return !words.some(w => w === "-o" || /^-[a-zA-Z]*o/.test(w));
    if (name === "xxd") {
        if (words.some(w => /^-[a-zA-Z]*r/.test(w) || w === "-revert"))
            return false;
        const operands = words.filter((w, k) => !w.startsWith("-") && !/^-(c|g|l|o|s|n|cols|groupsize|len|offset|seek|name)$/.test(words[k - 1] ?? ""));
        return operands.length <= 1;
    }
    if ((name === "rg" || name === "ag" || name === "ack") && words.some(w => /^--(pre|hostname-bin|pager)(=|$)/.test(w)))
        return false;
    if (name === "file" && words.some(w => /^-[a-zA-Z]*C/.test(w) || w === "--compile"))
        return false;
    if ((name === "less" || name === "more") && words.some(w => /^-[a-zA-Z]*[oO]/.test(w) || /^--(log-file|LOG-FILE)/.test(w)))
        return false;
    if (name === "uniq")
        return args.filter(a => !a.text.startsWith("-")).length <= 1;
    if (name === "find")
        return !words.some(w => /^-(exec|execdir|ok|okdir|delete|fprint0?|fprintf|fls)$/.test(w));
    if (name === "env")
        return args.every(a => /^[A-Za-z_]\w*=/.test(a.text) || a.text.startsWith("-"));
    if (name === "sed") {
        // any w, W or e command at any address, a script from a file, an option this reading does not know: not proven
        if (args.some(a => a.dyn))
            return false;
        const sed = sedArgs(args);
        return sed !== null && !sed.inPlace && !sedScriptWrites(sed.scripts.map(sc => sc.text).join("\n")) && !sed.scripts.some(sc => sedScriptWrites(sc.text));
    }
    if (name === "perl")
        return perlReads(args);
    if (name === "awk")
        return awkReads(args);
    if (name === "git") {
        // a configuration given on the line, or in GIT_* environment names, can name a program git runs (diff.external, core.fsmonitor, a pager)
        if (envNames.some(n => /^GIT_/.test(n)))
            return false;
        let k = 0;
        while (k < words.length && words[k].startsWith("-")) {
            if (words[k] === "-c" || /^-c./.test(words[k]) || words[k].startsWith("--config-env") || words[k].startsWith("--exec-path"))
                return false;
            k += words[k] === "-C" ? 2 : 1;
        }
        const sub = words[k] ?? "";
        const rest = words.slice(k + 1);
        if (rest.some(w => w === "--ext-diff"))
            return false;
        if (sub === "stash")
            return rest[0] === "list" || rest[0] === "show";
        if (sub === "branch")
            return !rest.some(w => /^-[a-zA-Z]*[dDmMcC]/.test(w) || w === "--delete" || w === "--move" || w === "--copy");
        if (sub === "grep" && rest.some(w => /^-[a-zA-Z]*O/.test(w) || w.startsWith("--open-files-in-pager")))
            return false;
        if (sub === "remote")
            return rest.every(w => w === "-v" || w === "--verbose") || rest[0] === "show" || rest[0] === "get-url";
        if (sub === "config")
            return (rest.some(w => /^(--get|--get-all|--get-regexp|-l|--list)$/.test(w)) || rest[0] === "get" || rest[0] === "list")
                && !rest.some(w => /^(--add|--unset|--unset-all|--replace-all|--rename-section|--remove-section|-e|--edit)$/.test(w));
        return GIT_READS.has(sub);
    }
    return true;
}
/**
 * awk: only -F and -v among its options (gawk's -f, -e, -E, -i and -l load or run code, -d, -o and -p write files) and no
 * >, |, system or gawk @-directive (@include "inplace", @load) in its words.
 */
function awkReads(args) {
    let script = false;
    for (let k = 0; k < args.length; k++) {
        const a = args[k];
        if (a.dyn)
            return false;
        if (/>|\|/.test(a.text) || /\bsystem\b/.test(a.text))
            return false;
        if (script)
            continue;
        if (a.text === "--")
            continue;
        if (a.text === "-F" || a.text === "-v") {
            k++;
            continue;
        }
        if (/^-[Fv]./.test(a.text) || /^--(field-separator|assign)=/.test(a.text))
            continue;
        if (a.text.startsWith("-") && a.text !== "-")
            return false;
        if (a.text.includes("@"))
            return false;
        script = true;
    }
    return script;
}
/**
 * A Python or JavaScript script is proven read-only only when every call it makes is on an allow-list of reading calls (by the
 * name a call takes; a deny-list would miss pandas to_csv, numpy save, tarfile, sqlite3, urlretrieve, __import__,
 * fs.truncateSync ...) and no name can stand for a writer (an alias could hide a write). open() and
 * .open() only with no mode or a reading one; Python's .replace() only with two or three arguments and .copy() with none, each
 * on a string or dict (a literal, a name only ever assigned one, a .read()/.read_text()/.strip() result); a call to a function
 * the script defines is judged by its own body. It imports only modules of the standard library that write nothing (importing
 * a project's module runs its code), never under another name (import ... as) and never from os, shutil or pathlib.
 */
const PY_READS = new Set(["print", "len", "range", "enumerate", "zip", "sorted", "reversed", "sum", "min", "max", "abs", "round", "any", "all", "map", "filter", "next", "iter", "str",
    "int", "float", "bool", "list", "dict", "set", "tuple", "frozenset", "bytes", "isinstance", "issubclass", "hasattr", "repr", "format", "ord", "chr", "hex", "oct", "bin", "hash", "id",
    "type", "join", "split", "rsplit", "splitlines", "strip", "lstrip", "rstrip", "startswith", "endswith", "lower", "upper", "casefold", "title", "capitalize", "find", "rfind", "index",
    "rindex", "count", "get", "items", "keys", "values", "append", "extend", "insert", "add", "update", "pop", "sort", "encode", "decode", "partition", "rpartition", "zfill", "ljust",
    "rjust", "center", "isdigit", "isalpha", "isalnum", "isspace", "isupper", "islower", "compile", "match", "search", "fullmatch", "findall", "finditer", "sub", "subn", "escape", "group",
    "groups", "groupdict", "span", "start", "end", "load", "loads", "dumps", "Path", "PurePath", "read_text", "read_bytes", "exists", "is_file", "is_dir", "glob", "rglob", "iterdir",
    "resolve", "relative_to", "with_suffix", "with_name", "stat", "absolute", "as_posix", "joinpath", "read", "readline", "readlines", "seek", "tell", "close", "getcwd", "listdir", "walk",
    "getenv", "isfile", "isdir", "basename", "dirname", "splitext", "abspath", "relpath", "getsize", "normpath", "exit", "Counter", "defaultdict", "OrderedDict", "namedtuple", "chain",
    "groupby", "islice", "product", "permutations", "combinations", "unified_diff", "ndiff", "SequenceMatcher", "parse", "literal_eval", "reader", "DictReader", "dedent", "indent", "fill",
    "wrap", "sqrt", "floor", "ceil", "log", "mean", "median", "open", "replace", "copy", "deepcopy", "most_common", "setdefault", "fromkeys", "walk"]);
const JS_READS = new Set(["log", "error", "warn", "info", "require", "readFileSync", "readdirSync", "existsSync", "statSync", "lstatSync", "parse", "stringify", "split", "join", "map",
    "filter", "reduce", "forEach", "find", "findIndex", "includes", "indexOf", "lastIndexOf", "slice", "substring", "substr", "replace", "replaceAll", "trim", "trimStart", "trimEnd",
    "toString", "toUpperCase", "toLowerCase", "startsWith", "endsWith", "keys", "values", "entries", "push", "pop", "shift", "unshift", "sort", "reverse", "concat", "match", "matchAll",
    "test", "Number", "String", "Boolean", "parseInt", "parseFloat", "max", "min", "abs", "round", "floor", "ceil", "Set", "Map", "has", "get", "set", "add", "from", "isArray", "resolve",
    "basename", "dirname", "extname", "relative", "cwd", "exit", "padStart", "padEnd", "repeat", "charAt", "charCodeAt", "some", "every", "flat", "flatMap", "fill", "assign", "freeze"]);
const SYNTAX = new Set(["if", "for", "while", "return", "with", "elif", "and", "or", "not", "in", "switch", "catch", "typeof", "function", "def", "class", "lambda", "yield", "await", "async",
    "assert", "del", "except", "else", "from", "import"]);
/** Standard-library modules a script may import: none writes a file or runs a program (os and pathlib only as os.path/Path calls the allow-list judges). */
const PY_MODULES = new Set(["json", "re", "os", "sys", "collections", "itertools", "math", "statistics", "difflib", "textwrap", "ast", "csv", "typing", "functools", "string", "decimal",
    "fractions", "datetime", "time", "pprint", "operator", "dataclasses", "enum", "glob", "fnmatch", "io", "codecs", "unicodedata", "hashlib", "base64", "binascii", "keyword", "tokenize",
    "random", "pathlib", "posixpath", "struct", "heapq", "bisect", "types", "shlex", "html", "tomllib", "zlib", "uuid", "calendar", "copy", "__future__"]);
/** Node's built-in modules a script may load with require, fs only through the reading calls the allow-list holds. */
const JS_MODULES = new Set(["fs", "path", "util", "url", "assert", "os", "string_decoder", "querystring"]);
/** Names that write a file or run a program, wherever they stand (a call, or a function passed as a value). */
const PY_WRITERS = new RegExp(`\\b(?:${[
    "unlink", "renames?", "rmtree", "rmdir", "removedirs", "remove", "makedirs", "mkdirs?", "l?chmod", "l?chown", "chflags", "symlink(?:_to)?", "hardlink_to",
    "link(?:_to)?", "f?truncate", "touch", "write\\w*", "copyfile(?:obj)?", "copy2", "copytree", "copy_into", "copymode", "copystat", "move(?:_into)?", "dump",
    "save\\w*", "to_(?:csv|json|excel|parquet|pickle|hdf|sql|feather)", "tofile", "extract(?:all)?", "system", "popen", "startfile", "utime", "mkfifo", "mknod",
    "urlretrieve",
].join("|")})\\b`);
const JS_WRITERS = /\b(?:write\w*|append\w*|rm|rmSync|rmdir\w*|unlink\w*|rename\w*|copyFile\w*|cp|cpSync|mkdir\w*|mkdtemp\w*|f?truncate\w*|symlink\w*|link|linkSync|[fl]?chmod\w*|[fl]?chown\w*|[fl]?utimes\w*|open|openSync|createWriteStream|promises|import)\b/;
function scriptReadsOnly(lang, script) {
    // the script's own functions are judged by their bodies (which are in the script)
    const own = new Set([...script.matchAll(lang === "py" ? /\bdef\s+([A-Za-z_]\w*)/g : /\bfunction\s+([A-Za-z_$][\w$]*)|\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/g)].map(m => m[1] ?? m[2]));
    // strings and comments blanked (kept the same length, so a call's position still finds its arguments in `script`)
    const blank = (m) => m.replace(/[^\n]/g, " ");
    let code = script.replace(/("""|''')[\s\S]*?\1|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/g, blank);
    code = lang === "py" ? code.replace(/#[^\n]*/g, blank) : code.replace(/\/\/[^\n]*/g, blank);
    const reads = lang === "py" ? PY_READS : JS_READS;
    if (lang === "py") {
        if (/\b(?:__import__|exec|eval|getattr|setattr|globals|locals)\b|\bos\s*\.\s*(?!path\b|getcwd\b|listdir\b|walk\b|getenv\b|environ\b|sep\b)/.test(code))
            return false;
        if (PY_WRITERS.test(code))
            return false;
        // imports: under another name (import ... as), from os, shutil or pathlib, of anything outside PY_MODULES
        let rest = code.replace(/\\\n/g, "  ");
        for (const m of rest.matchAll(/(?:^|[;\n])[ \t]*(?:from[ \t]+([\w.]+)[ \t]+import[ \t]*(\([^)]*\)|[^;\n]*)|import[ \t]+([^;\n]+))/g)) {
            const clause = m[2] ?? m[3];
            if (/\bas\b/.test(clause))
                return false;
            if (m[1] !== undefined && /^(os|shutil|pathlib)$/.test(m[1]))
                return false;
            const modules = m[1] !== undefined ? [m[1]] : clause.split(",").map(x => x.trim());
            if (modules.some(x => x.startsWith(".") || !PY_MODULES.has(x.split(".")[0])))
                return false;
            if (m[1] !== undefined && clause.includes("*"))
                return false;
            rest = rest.replace(m[0], m[0].replace(/[^\n]/g, " "));
        }
        // any import this reading did not take apart
        if (/\bimport\b/.test(rest))
            return false;
        // open, copy and replace as values (map(open, ...), f = p.copy): not calls the allow-list can judge
        for (const m of code.matchAll(/\b(open|copy|replace)\b(?=\s*(\S)?)/g)) {
            const after = m[2];
            const line = code.slice(code.lastIndexOf("\n", m.index) + 1, m.index);
            if (after === "(" || /^\s*(?:import|from)\b/.test(line) || (after === "." && code[m.index - 1] !== "."))
                continue;
            return false;
        }
    }
    else {
        if (/\b(?:child_process|eval|Function|process\s*\.\s*binding)\b/.test(code) || JS_WRITERS.test(code))
            return false;
        // require only Node's reading built-ins, by a literal name
        for (const m of code.matchAll(/\brequire[\s]*\(/g)) {
            const arg = callArgs(script, m.index + m[0].length);
            const name = /^\s*(['"])(?:node:)?([\w/]+)\1\s*$/.exec(arg[0] ?? "")?.[2];
            if (arg.length !== 1 || name === undefined || !JS_MODULES.has(name))
                return false;
        }
    }
    // a call on something that is not a name (f()(), x[k](), [w][0]()): what it calls cannot be read here
    if ((lang === "py" ? /[\])}][ \t]*\(/ : /[\])}]\s*\(/).test(code))
        return false;
    // a reading name bound to something else (print = ..., for open in ..., json.loads = ..., const {w: log} = ...) and then called
    const bound = new Set();
    for (const m of code.matchAll(lang === "py" ? /(?:^|[;\n])[ \t]*([A-Za-z_][\w \t,*[\]]*?)[ \t]*=(?!=)/g : /(?:\b(?:const|let|var)\b([^=;\n]*)=(?!=|>))|(?:^|[;\n{(,])\s*([A-Za-z_$][\w$]*)\s*=(?!=|>)/g)) {
        for (const x of (m[1] ?? m[2] ?? "").matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)/g))
            bound.add(x[1]);
    }
    for (const m of code.matchAll(lang === "py" ? /\bfor\b([^\n]*?)\bin\b|\bas\s+([A-Za-z_]\w*)|([A-Za-z_]\w*)\s*:=|\blambda\b([^:]*):/g : /\bfor\s*\(([^;)]*?)\b(?:of|in)\b|\bfunction\b[^(]*\(([^)]*)\)|\(([^()]*)\)\s*=>|([A-Za-z_$][\w$]*)\s*=>|\bcatch\s*\(([^)]*)\)/g)) {
        for (const x of (m.slice(1).find(g => g !== undefined) ?? "").matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)/g))
            bound.add(x[1]);
    }
    for (const name of bound)
        if ((reads.has(name) || name === "open") && new RegExp(`(?<![\\w$.])${name.replace(/\$/g, "\\$")}\\s*\\(`).test(code))
            return false;
    for (const m of code.matchAll(/\.\s*([A-Za-z_$][\w$]*)\s*=(?!=|>)/g))
        if (reads.has(m[1]) || m[1] === "open")
            return false;
    const judged = new Map();
    for (const m of code.matchAll(/([A-Za-z_$][\w$]*(?:\s*\.\s*[A-Za-z_$][\w$]*)*)\s*\(/g)) {
        const chain = m[1].replace(/\s+/g, "");
        const last = chain.split(".").pop();
        if (SYNTAX.has(last) || own.has(last))
            continue;
        if (lang === "py" && /^(shutil|subprocess|tarfile|zipfile|sqlite3|urllib|requests|socket|fileinput|tempfile|pickle|shelve|ctypes|importlib|np|numpy|pd|pandas)\b/.test(chain))
            return false;
        if (last === "open") {
            if (lang === "js")
                return false;
            const args = callArgs(script, m.index + m[0].length).map(a => a.trim());
            // open(*args) or open(**kw): the mode cannot be read here
            if (args.some(a => a.startsWith("*")))
                return false;
            const keyword = args.map(a => /^mode\s*=\s*(.+)$/.exec(a)?.[1]?.trim()).find(Boolean);
            const positional = chain.includes(".") ? args[0] : args[1];
            const given = keyword ?? (positional !== undefined && positional !== "" && !/^\w+\s*=/.test(positional) ? positional : "");
            if (given !== "" && !/^[rRbBuU]{0,2}["'](?:r|rb|rt|br|tr)["']$/.test(given))
                return false;
            continue;
        }
        if (lang === "py" && (last === "replace" || last === "copy")) {
            const given = callArgs(script, m.index + m[0].length).filter(a => a.trim() !== "").length;
            if (last === "replace" ? given < 2 : given > 0)
                return false;
            if (!plainReceiver(code, script, m.index, chain, own, judged))
                return false;
            continue;
        }
        if (!reads.has(last))
            return false;
    }
    return true;
}
/**
 * Whether a Python method call's receiver is a string or a dict (copy and replace read only there): a string literal,
 * a .read()/.read_text()/.strip() result, or a name every assignment of which is a string or dict literal or such a result and
 * that nothing else binds (a parameter, a loop, with/except ... as, an import, :=, a target list). `judged` keeps each name's answer.
 */
function plainReceiver(code, script, at, chain, own, judged) {
    const parts = chain.split(".");
    let before = at - 1;
    while (before >= 0 && /[ \t]/.test(script[before]))
        before--;
    if (parts.length === 1)
        return code[before] === "." && plainEnd(code, script, before - 1, own);
    if (parts.length !== 2 || code[before] === ".")
        return false;
    const n = parts[0];
    if (!judged.has(n))
        judged.set(n, plainName(code, script, n, own));
    return judged.get(n);
}
/** Whether the code ending at `end` (inclusive) is a string literal or a .read()/.read_text()/.strip() result. */
function plainEnd(code, script, end, own) {
    while (end >= 0 && /[ \t]/.test(script[end]))
        end--;
    if (end < 0)
        return false;
    // a string literal's closing quote (blanked in `code`)
    if (/["']/.test(script[end]) && code[end] === " ")
        return true;
    if (code[end] !== ")")
        return false;
    let depth = 0;
    let k = end;
    for (; k >= 0; k--) {
        if (code[k] === ")")
            depth++;
        else if (code[k] === "(") {
            depth--;
            if (depth === 0)
                break;
        }
    }
    // the called name just before the "(", and a "." before it (a method)
    let j = k - 1;
    while (j >= 0 && /\s/.test(code[j]))
        j--;
    const last = j + 1;
    while (j >= 0 && /\w/.test(code[j]))
        j--;
    const name = code.slice(j + 1, last);
    while (j >= 0 && /\s/.test(code[j]))
        j--;
    return ["read", "read_text", "strip", "lstrip", "rstrip"].includes(name) && !own.has(name) && code[j] === ".";
}
/** Whether a name is bound only by simple assignments of a string or dict literal or a reading result (and at least one). */
function plainName(code, script, n, own) {
    const word = `(?<![\\w.])${n}(?!\\w)`;
    const simple = new RegExp(`^[ \\t]*${n}[ \\t]*=(?!=)`);
    const other = new RegExp(`\\bfor\\b.*${word}.*\\bin\\b|\\bas\\s+${n}\\b|\\b${n}\\s*:=|\\bdef\\b|\\blambda\\b|\\bimport\\b|\\b(?:global|nonlocal)\\b|${word}\\s*(?:[-+*/%&|^@]|<<|>>|//|\\*\\*)=`);
    const targets = new RegExp(`^[ \\t]*[\\w \\t,*[\\]]*${word}[\\w \\t,*[\\]]*=(?!=)`);
    const named = new RegExp(word);
    let assigned = 0;
    for (const m of code.matchAll(/[^;\n]+/g)) {
        const line = m[0];
        const head = simple.exec(line);
        if (head !== null) {
            const from = m.index + head[0].length;
            const to = m.index + line.length;
            const value = code.slice(from, to).trim();
            const literal = /^[rRbBuUfF]{0,2}$/.test(value) && /^\s*[rRbBuUfF]{0,2}["']/.test(script.slice(from, to));
            const dict = /^\{[^{}]*\}$/.test(value);
            let end = to - 1;
            while (end >= from && /\s/.test(code[end]) && !/["']/.test(script[end]))
                end--;
            if (!literal && !dict && !plainEnd(code, script, end, own))
                return false;
            assigned++;
            continue;
        }
        if (!named.test(line))
            continue;
        if (other.test(line))
            return false;
        if (targets.test(line) && /^[^=]*[,[*]/.test(line))
            return false;
    }
    return assigned > 0;
}
/** perl: proven only without -i or a module, its script's words all reading ones (quotes and patterns set aside). */
const PERL_READS = new Set(["print", "printf", "say", "if", "unless", "while", "until", "for", "foreach", "my", "our", "local", "chomp", "chop", "split", "join", "length", "lc", "uc",
    "lcfirst", "ucfirst", "defined", "next", "last", "and", "or", "not", "eq", "ne", "lt", "gt", "le", "ge", "cmp", "sort", "keys", "values", "exists", "push", "pop", "shift",
    "unshift", "scalar", "sprintf", "substr", "index", "rindex", "reverse", "abs", "int", "sqrt", "grep", "map", "return", "x", "m", "s", "tr", "y", "q", "qq", "qw", "END", "BEGIN"]);
function perlReads(args) {
    const scripts = [];
    for (let k = 0; k < args.length; k++) {
        const a = args[k].text;
        if (/^-[a-zA-Z0-9]+/.test(a) && !a.startsWith("--")) {
            const letters = /^-([a-zA-Z0-9]+)/.exec(a)[1];
            if (letters.includes("i") || letters.startsWith("M") || letters.startsWith("m"))
                return false;
            // only switches that load and run nothing else (-d loads a debugger module, -x/-S find another script, -c runs BEGIN blocks)
            if (!/^(?:[nplawsTtUWX]|0[0-7]*|C\d*)*F?$/.test(letters.replace(/[eE]$/, "")))
                return false;
            if (/[eE]$/.test(letters)) {
                const sc = args[++k];
                if (sc === undefined || sc.dyn)
                    return false;
                scripts.push(sc.text);
            }
            continue;
        }
    }
    if (scripts.length === 0)
        return false;
    for (const script of scripts) {
        const bare = script.replace(/'[^']*'|"[^"]*"/g, " ").replace(/\b(?:s|tr|y)(.)(?:\\.|(?!\1).)*\1(?:\\.|(?!\1).)*\1[a-z]*/g, " ").replace(/(?:\bm)?\/(?:\\.|[^/\n])*\/[a-z]*/g, " ");
        if (/[`>]|\|\s*\w|<\s*\$?\w/.test(bare))
            return false;
        for (const w of bare.match(/[A-Za-z_][\w:]*/g) ?? [])
            if (!PERL_READS.has(w) && !/^\$|^[A-Z_]+$/.test(w))
                return false;
    }
    return true;
}
/** Shell lines run from `start`: commands walked in order, heredoc bodies taken from the lines that follow their opener. */
function runShell(lines, start, files, loops) {
    let dir = start;
    const stack = [];
    for (let at = 0; at < lines.length; at++) {
        let line = lines[at];
        // a quoted word over several lines (python3 -c "\n...\n") is one line here
        while (quoteOpen(line) && at + 1 < lines.length) {
            line = `${line}\n${lines[at + 1]}`;
            lines = [...lines.slice(0, at), line, ...lines.slice(at + 2)];
        }
        if (substitutes(line))
            files.unproven = true;
        const tokens = shellTokens(line);
        let cmd = fresh(line);
        const commands = [];
        let opens = 0;
        const end = (close, pipe = false) => {
            commands.push({ cmd, close, opens });
            const piped = pipe ? cmd.bodies : [];
            cmd = fresh(line);
            // what a heredoc gives `cat` flows down a pipe: `cat <<EOF | patch -p1`, `cat <<EOF | python3 -`
            cmd.bodies.push(...piped);
            opens = 0;
        };
        for (let k = 0; k < tokens.length; k++) {
            const tok = tokens[k];
            if (tok.t === "sep") {
                end(0, tok.pipe === true);
                continue;
            }
            if (tok.t === "open") {
                if (cmd.words.length === 0)
                    opens++;
                continue;
            }
            if (tok.t === "close") {
                end(1);
                continue;
            }
            if (tok.t === "word") {
                cmd.words.push({ text: tok.text, dyn: tok.dyn });
                continue;
            }
            const next = tokens[k + 1];
            const target = next !== undefined && next.t === "word" ? next : null;
            if (tok.op === "<<" || tok.op === "<<-") {
                if (target === null)
                    continue;
                k++;
                // a heredoc: its body runs to the line that is its delimiter; with none, it is not one
                let close = at + 1;
                while (close < lines.length && (tok.op === "<<-" ? lines[close].trim() : lines[close]) !== target.text && lines[close].trim() !== target.text)
                    close++;
                if (close >= lines.length || target.dyn)
                    continue;
                const body = lines.slice(at + 1, close).join("\n");
                // an unquoted delimiter: the shell expands the body, and a $( ) or backquote in it runs (quotes do not stop it there)
                if (target.quoted !== true && /\$\(|`/.test(body))
                    files.unproven = true;
                cmd.bodies.push({ body, delimiter: target.text });
                lines = [...lines.slice(0, at + 1), ...lines.slice(close + 1)];
                continue;
            }
            if (tok.op === "<<<") {
                if (target !== null)
                    k++;
                cmd.hereString = true;
                continue;
            }
            if (/&$/.test(tok.op) || tok.op.endsWith(">&") || tok.op.endsWith("<&")) {
                // >&2, 2>&1, >&- duplicate or close a descriptor; `>& file` (no number) writes the file
                if (target !== null && !target.dyn && /^\d+-?$|^-$/.test(target.text)) {
                    k++;
                    continue;
                }
                if (target !== null && tok.op.endsWith(">&")) {
                    k++;
                    cmd.writes.push(target.dyn ? "" : target.text);
                }
                continue;
            }
            if (target === null)
                continue;
            k++;
            if (/>/.test(tok.op))
                cmd.writes.push(target.dyn ? "" : target.text);
            else
                cmd.reads.push(target.dyn ? "" : target.text);
        }
        end(0);
        for (const { cmd: c, close, opens: o } of commands) {
            for (let n = 0; n < o; n++)
                stack.push(dir);
            dir = runSimple(c, dir, files, loops);
            for (let n = 0; n < close; n++)
                dir = stack.length > 0 ? stack.pop() : dir;
        }
    }
}
function fresh(raw) { return { words: [], writes: [], reads: [], bodies: [], hereString: false, raw }; }
const PREFIX = new Set(["sudo", "command", "exec", "time", "builtin", "then", "do", "else", "elif", "if", "while", "until", "!", "{", "}", "xargs"]);
const INTERPRETER = /^(python\d*(?:\.\d+)?|node|bash|sh|zsh|dash|perl|ruby)$/;
/** One simple command: what it reads and changes; returns the folder the next command runs in. */
function runSimple(c, dir, files, loops) {
    // words that stand for a loop's variable become the loop's words
    const words = [];
    for (const w of c.words) {
        const m = w.dyn ? /^([^$`]*)\$\{?([A-Za-z_]\w*)\}?([^$`]*)$/.exec(w.text) : null;
        const values = m ? loops.get(m[2]) : undefined;
        if (m && values !== undefined)
            for (const v of values)
                words.push({ text: `${m[1]}${v}${m[3]}`, dyn: false, loop: true });
        else
            words.push(w);
    }
    /** The names this command sets in its environment (UPDATE_SNAPSHOTS=1 npm test). */
    const envNames = [];
    let i = 0;
    while (i < words.length) {
        const w = words[i].text;
        if (/^[A-Za-z_]\w*=/.test(w)) {
            envNames.push(w.slice(0, w.indexOf("=")));
            i++;
            continue;
        }
        if (PREFIX.has(w)) {
            i++;
            continue;
        }
        if (w === "env") {
            i++;
            while (i < words.length && (/^[A-Za-z_]\w*=/.test(words[i].text) || words[i].text.startsWith("-"))) {
                if (/^[A-Za-z_]\w*=/.test(words[i].text))
                    envNames.push(words[i].text.split("=")[0]);
                i++;
            }
            continue;
        }
        if (w === "nice") {
            i++;
            if (words[i]?.text === "-n")
                i += 2;
            else if (/^-\d+$|^-n\d+$/.test(words[i]?.text ?? ""))
                i++;
            continue;
        }
        if (w === "timeout") {
            i++;
            while (i < words.length && words[i].text.startsWith("-"))
                i++;
            i++;
            continue;
        }
        break;
    }
    const args = words.slice(i + 1);
    const name = (words[i]?.text ?? "").split("/").pop() ?? "";
    const isDyn = words[i]?.dyn === true;
    for (const target of c.writes)
        if (target !== "")
            files.word(target, dir, true);
    for (const target of c.reads)
        if (target !== "")
            files.word(target, dir, false);
    // a write redirection marks the record unless it surely goes outside the project: a device, or an absolute path that resolves
    // outside the session's folder, even when the command names the path it writes
    for (const target of c.writes)
        if (!outsideProject(target, files.root))
            files.unproven = true;
    if (isDyn) {
        files.unproven = true;
        return dir;
    }
    if (name === "")
        return dir;
    if (name === "for") {
        // `for NAME in w1 w2 ...`: the words stand for NAME until `done`
        if (args[1]?.text === "in")
            loops.set(args[0].text, args.slice(2).filter(a => !a.dyn).map(a => a.text));
        return dir;
    }
    if (name === "done") {
        for (const key of [...loops.keys()])
            if (key !== "\0pushd")
                loops.delete(key);
        return dir;
    }
    if (name === "pushd")
        (loops.get("\0pushd") ?? (loops.set("\0pushd", []), loops.get("\0pushd"))).push(dir ?? "\0");
    if (name === "popd") {
        const back = loops.get("\0pushd")?.pop();
        return back === undefined || back === "\0" ? null : back;
    }
    if (name === "cd" || name === "pushd") {
        const target = args.find(a => a.text !== "--" && !a.text.startsWith("-") || a.text === "-");
        if (target === undefined || target.dyn || target.text === "-" || target.text.startsWith("~"))
            return null;
        if (target.text.startsWith("/"))
            return underRoot(target.text, files.root, true);
        return dir === null ? null : inProject(dir, target.text, true);
    }
    const text = words.slice(i).map(w => w.text).join(" ");
    const keyword = name === "cd" || name === "pushd" || name === "popd" || name === "for" || name === "done" || name === "do" || name === "then" || name === "fi" || name === "esac";
    if (!keyword && !(INTERPRETER.test(name) && name !== "perl") && !provenReadOnly(name, args, envNames))
        files.unproven = true;
    // an environment that loads other code into the command (a preloaded library, node's --require, bash's startup file, perl's
    // options): not proven; a test run keeps its environment (see CHECK_RUN)
    if (!RUNNER.test(text) && !CHECK_RUN.test(text) && envNames.some(n => /^(LD_|DYLD_)|^(NODE_OPTIONS|PYTHONSTARTUP|PYTHONHOME|PYTHONINSPECT|BASH_ENV|ENV|PERL5OPT|PERL5LIB|PERLLIB|RUBYOPT)$/.test(n)))
        files.unproven = true;
    // a test run names nothing it reads; one that rewrites its expected files (a python or node run included) is not proven
    if (RUNNER.test(text)) {
        if (updatesExpected(args.map(a => a.text), envNames))
            files.unproven = true;
        return dir;
    }
    const plain = (from, write) => { for (const a of args.slice(from))
        if (!a.dyn && !a.text.startsWith("-"))
            files.word(a.text, dir, write); };
    const content = c.bodies.length > 0;
    if (name === "sed") {
        sed(args, dir, files);
        return dir;
    }
    if (name === "perl" && !content) {
        perl(args, dir, files);
        return dir;
    }
    if (INTERPRETER.test(name)) {
        interpreter(name, args, c, dir, files, loops);
        return dir;
    }
    if (name === "rm" || name === "unlink" || name === "touch" || name === "truncate" || name === "tee") {
        plain(0, true);
        return dir;
    }
    if (name === "ln") {
        const operands = args.filter(a => !a.dyn && !a.text.startsWith("-"));
        operands.forEach((a, k) => files.word(a.text, dir, k === operands.length - 1));
        return dir;
    }
    if (name === "mv") {
        plain(0, true);
        return dir;
    }
    if (name === "cp" || name === "install") {
        // with -t DIR (or --target-directory) every operand is a source
        const toDir = args.some(a => a.text === "-t" || a.text.startsWith("--target-directory") || /^-[a-zA-Z]*t$/.test(a.text));
        const operands = [];
        for (let k = 0; k < args.length; k++) {
            const a = args[k];
            if (a.text === "-t" || /^-[a-zA-Z]*t$/.test(a.text)) {
                k++;
                continue;
            }
            if (a.text === "-m" || a.text === "-o" || a.text === "-g") {
                k++;
                continue;
            }
            if (!a.dyn && !a.text.startsWith("-"))
                operands.push(a.text);
        }
        operands.forEach((a, k) => files.word(a, dir, !toDir && k === operands.length - 1 && operands.length > 1));
        return dir;
    }
    if (name === "git") {
        git(args, c, dir, files);
        return dir;
    }
    if (name === "patch" || name === "apply_patch") {
        for (const b of c.bodies)
            patchFiles(b.body, dir, files);
        if (name === "apply_patch")
            for (const a of args)
                patchFiles(a.text, dir, files);
        return dir;
    }
    // a heredoc into any other command (cat, tee above, a client) is its content: its names are not the command's
    plain(0, false);
    return dir;
}
function sed(args, dir, files) {
    let inPlace = false;
    let scripted = false;
    const operands = [];
    for (let k = 0; k < args.length; k++) {
        const a = args[k].text;
        if (a === "--in-place" || a.startsWith("--in-place=")) {
            inPlace = true;
            continue;
        }
        if (a === "-e" || a === "--expression" || a === "-f" || a === "--file") {
            scripted = true;
            k++;
            continue;
        }
        if (a.startsWith("--expression=") || a.startsWith("--file=")) {
            scripted = true;
            continue;
        }
        if (/^-[a-zA-Z]+/.test(a)) {
            const letters = /^-([a-zA-Z]+)/.exec(a)[1];
            if (a.startsWith("-i")) {
                inPlace = true;
                // BSD sed: -i takes its suffix as the next word ('' or .bak)
                const next = args[k + 1]?.text;
                if (a === "-i" && next !== undefined && (next === "" || /^\.[\w.-]*$/.test(next)))
                    k++;
                continue;
            }
            if (letters.includes("i")) {
                inPlace = true;
                const next = args[k + 1]?.text;
                if (letters.endsWith("i") && next !== undefined && (next === "" || /^\.[\w.-]*$/.test(next)))
                    k++;
            }
            if (letters.endsWith("e") || letters.endsWith("f")) {
                scripted = true;
                k++;
            }
            continue;
        }
        operands.push(args[k].dyn ? "" : a);
    }
    // a script with a variable in it ($OLD, $'...') still takes the script's slot
    const fileWords = (scripted ? operands : operands.slice(1)).filter(Boolean);
    for (const f of fileWords)
        files.word(f, dir, inPlace);
}
function perl(args, dir, files) {
    let inPlace = false;
    const operands = [];
    for (let k = 0; k < args.length; k++) {
        const a = args[k].text;
        if (/^-[a-zA-Z0-9]+/.test(a) && !a.startsWith("--")) {
            const letters = /^-([a-zA-Z0-9]+)/.exec(a)[1];
            if (letters.includes("i"))
                inPlace = true;
            if (/[eE]$/.test(letters))
                k++;
            continue;
        }
        operands.push(args[k].dyn ? "" : a);
    }
    for (const f of operands.filter(Boolean))
        files.word(f, dir, inPlace);
}
function git(args, c, dir, files) {
    let k = 0;
    while (k < args.length && args[k].text.startsWith("-"))
        k += args[k].text === "-C" || args[k].text === "-c" ? 2 : 1;
    const sub = args[k]?.text ?? "";
    const rest = args.slice(k + 1).filter(a => !a.dyn);
    const operands = rest.filter(a => !a.text.startsWith("-"));
    if (sub === "checkout") {
        const dash = rest.findIndex(a => a.text === "--");
        for (const a of dash >= 0 ? rest.slice(dash + 1) : operands)
            files.word(a.text, dir, true);
        return;
    }
    if (sub === "restore") {
        const staged = rest.some(a => a.text === "--staged" || a.text === "-S");
        const worktree = rest.some(a => a.text === "--worktree" || a.text === "-W");
        for (const a of operands)
            files.word(a.text, dir, !staged || worktree);
        return;
    }
    if (sub === "mv" || sub === "rm") {
        for (const a of operands)
            files.word(a.text, dir, true);
        return;
    }
    if (sub === "apply" || sub === "am") {
        for (const b of c.bodies)
            patchFiles(b.body, dir, files);
        for (const a of operands)
            files.word(a.text, dir, false);
        return;
    }
    for (const a of operands)
        files.word(a.text, dir, false);
}
/** The files a patch names: unified diff's +++ (or --- for a deletion), and apply_patch's Update/Add/Delete File lines. */
function patchFiles(text, dir, files) {
    for (const line of text.split("\n")) {
        const named = /^\*\*\* (?:Update|Add|Delete) File: (.+?)\s*$/.exec(line) ?? /^\+\+\+ (?:b\/)?(\S+)/.exec(line);
        if (named && named[1] !== "/dev/null")
            files.word(named[1], dir, true);
    }
}
function interpreter(name, args, c, dir, files, loops) {
    const lang = /^python/.test(name) ? "py" : name === "node" ? "js" : /^(bash|sh|zsh|dash)$/.test(name) ? "sh" : "other";
    const scriptFlag = lang === "py" ? ["-c"] : lang === "js" ? ["-e", "--eval", "-p", "--print"] : lang === "sh" ? ["-c"] : ["-e"];
    const flagAt = args.findIndex(a => scriptFlag.includes(a.text) || (lang === "sh" && /^-[a-zA-Z]*c$/.test(a.text)));
    const run = (script) => (lang === "sh" ? runShell(script.split("\n"), dir, files, new Map(loops)) : lang === "other" ? namesRead(script, dir, files) : scriptFiles(lang, script, dir, files));
    const judge = (script) => { if (lang === "other" || (lang !== "sh" && !scriptReadsOnly(lang, script)))
        files.unproven = true; };
    // a here-string into an interpreter is a script given inline: not read here, so not proven
    if (c.hereString)
        files.unproven = true;
    // a login or interactive shell runs the person's profile first: not read here, so not proven
    if (lang === "sh" && args.some(a => /^-[a-zA-Z]*[li]/.test(a.text) || a.text === "--login" || a.text === "--interactive"))
        files.unproven = true;
    // options before the script: only ones that load or run nothing else (python -u/-B/-I/-E/-s/-S/-O/-q/-b, -W/-X; node's warnings and input type)
    for (let k = 0; k < args.length; k++) {
        const t = args[k].text;
        if (k === flagAt || t === "-" || !t.startsWith("-") || (lang === "py" && t === "-m"))
            break;
        if (lang === "py" && (/^-[uBIEsSOqbR]+$/.test(t) || /^-[WX]./.test(t)))
            continue;
        if (lang === "py" && (t === "-W" || t === "-X")) {
            k++;
            continue;
        }
        if (lang === "js" && /^--(no-warnings|no-deprecation|trace-warnings|trace-deprecation|input-type=(commonjs|module)|stack-size=\d+|max-old-space-size=\d+)$/.test(t))
            continue;
        if (lang === "py" || lang === "js")
            files.unproven = true;
    }
    if (flagAt >= 0) {
        const script = args[flagAt + 1];
        if (script !== undefined) {
            if (script.dyn)
                files.unproven = true;
            judge(script.text);
            run(script.text);
        }
        else
            files.unproven = true;
        return;
    }
    if (lang === "py" && args.some(a => a.text === "-m")) {
        if (!CHECK_RUN.test([name, ...args.map(a => a.text)].join(" ")))
            files.unproven = true;
        return;
    }
    const operands = args.filter(a => !a.dyn && !a.text.startsWith("-"));
    const onStdin = operands.length === 0 || args.some(a => a.text === "-");
    if (onStdin) {
        if (c.bodies.length === 0 && !c.hereString)
            files.unproven = true;
        for (const b of c.bodies) {
            judge(b.body);
            run(b.body);
        }
        return;
    }
    // a script file: it is read, and what it does is not known; what it is given on stdin is data
    files.unproven = true;
    for (const a of operands)
        files.word(a.text, dir, false);
}
/** A script in a language we do not read closely: the paths it names are read. */
function namesRead(script, dir, files) {
    for (const m of script.matchAll(LITERAL))
        files.word(m[2], dir, false);
}
const LITERAL = /(?<![\w"'])[rRbBuUfF]{0,2}("""|'''|"|')((?:(?!\1)[^\\\n]|\\.)*)\1/g;
const NAME = "[A-Za-z_]\\w*";
const LIT = `(?:[rRbBuU]{0,2}(?:"[^"\\n]*"|'[^'\\n]*'))`;
const unquote = (lit) => lit.replace(/^[rRbBuU]{0,2}(["'])/, "").replace(/["']$/, "");
/** A Python or JavaScript script: only the names that reach a write are changed; every other path it names is read. */
function scriptFiles(lang, script, dir, own) {
    const changed = new Set();
    const writtenNames = new Set();
    /** Where each name is written through (its position in the script): a name counts with the value it holds there. */
    const writesAt = new Map();
    const wrote = (name, at) => { writtenNames.add(name); writesAt.set(name, [...(writesAt.get(name) ?? []), at]); };
    const W_MODE = `(?:${LIT})`;
    const isWriteMode = (mode) => /[wax+]/.test(unquote(mode));
    if (lang === "py") {
        // literal writes
        for (const m of script.matchAll(new RegExp(`\\bopen\\(\\s*(${LIT})\\s*,\\s*(?:mode\\s*=\\s*)?(${W_MODE})`, "g")))
            if (isWriteMode(m[2]))
                changed.add(unquote(m[1]));
        for (const m of script.matchAll(new RegExp(`\\bPath\\(\\s*(${LIT})\\s*\\)\\s*\\.\\s*(?:write_text|write_bytes|unlink|touch|rename|replace|open\\(\\s*(${W_MODE}))`, "g")))
            if (m[2] === undefined || isWriteMode(m[2]))
                changed.add(unquote(m[1]));
        for (const m of script.matchAll(new RegExp(`\\bos\\.(?:remove|unlink)\\(\\s*(${LIT})`, "g")))
            changed.add(unquote(m[1]));
        for (const m of script.matchAll(new RegExp(`\\bshutil\\.(copy|copy2|copyfile|move)\\(\\s*(${LIT}|${NAME})\\s*,\\s*(${LIT})`, "g"))) {
            changed.add(unquote(m[3]));
            if (m[1] === "move" && /^["'rRbBuU]/.test(m[2]))
                changed.add(unquote(m[2]));
        }
        for (const m of script.matchAll(new RegExp(`\\bos\\.rename\\(\\s*(${LIT})\\s*,\\s*(${LIT})`, "g"))) {
            changed.add(unquote(m[1]));
            changed.add(unquote(m[2]));
        }
        // names written through
        for (const m of script.matchAll(new RegExp(`\\bopen\\(\\s*(${NAME})\\s*,\\s*(?:mode\\s*=\\s*)?(${W_MODE})`, "g")))
            if (isWriteMode(m[2]))
                wrote(m[1], m.index);
        for (const m of script.matchAll(new RegExp(`\\b(${NAME})\\s*\\.\\s*(?:write_text|write_bytes|unlink|touch)\\(`, "g")))
            wrote(m[1], m.index);
        for (const m of script.matchAll(new RegExp(`\\bPath\\(\\s*(${NAME})\\s*\\)\\s*\\.\\s*(?:write_text|write_bytes|unlink|touch)\\(`, "g")))
            wrote(m[1], m.index);
        for (const m of script.matchAll(new RegExp(`\\bos\\.(?:remove|unlink)\\(\\s*(${NAME})`, "g")))
            wrote(m[1], m.index);
    }
    else {
        for (const m of script.matchAll(new RegExp(`\\b(?:fs\\.)?(writeFileSync|writeFile|appendFileSync|appendFile|rmSync|unlinkSync|unlink|copyFileSync|renameSync)\\(\\s*(${LIT}|${NAME})(?:\\s*,\\s*(${LIT}|${NAME}))?`, "g"))) {
            const target = m[1] === "copyFileSync" ? m[3] : m[2];
            const both = m[1] === "renameSync" ? [m[2], m[3]] : [target];
            for (const t of both)
                if (t !== undefined) {
                    if (/^["'rRbBuU]/.test(t))
                        changed.add(unquote(t));
                    else
                        wrote(t, m.index);
                }
        }
    }
    // a name assigned a literal (or Path(literal)) and written through
    // a name assigned a literal (or Path(literal)), each assignment with its position
    const assigned = new Map();
    const assign = lang === "py" ? new RegExp(`(?:^|[;\\n])\\s*(${NAME})\\s*=\\s*(?:(?:pathlib\\.)?Path\\(\\s*)?(${LIT})`, "g") : new RegExp(`\\b(?:const|let|var)?\\s*(${NAME})\\s*=\\s*(?:path\\.\\w+\\([^)]*?)?(${LIT})`, "g");
    for (const m of script.matchAll(assign))
        assigned.set(m[1], [...(assigned.get(m[1]) ?? []), { at: m.index, lit: unquote(m[2]) }]);
    // one alias hop: q = Path(p) / q = p (a write through q is a write through p there)
    const alias = new RegExp(`(?:^|[;\\n])\\s*(${NAME})\\s*=\\s*(?:(?:pathlib\\.)?Path\\(\\s*)?(${NAME})\\s*\\)?\\s*(?:$|[;\\n])`, "gm");
    for (const m of script.matchAll(alias))
        for (const at of writesAt.get(m[1]) ?? [])
            wrote(m[2], at);
    // a write through a name counts the literal the name held there: the last one assigned before it
    for (const [n, ats] of writesAt) {
        const values = assigned.get(n) ?? [];
        for (const at of ats) {
            const held = values.filter(v => v.at < at).at(-1);
            if (held !== undefined)
                changed.add(held.lit);
        }
    }
    if (lang === "py") {
        // a loop over literals whose name is written through: `for f in [...]` / `for f, a in [(...), ...]`
        for (const m of script.matchAll(new RegExp(`\\bfor\\s+(${NAME}(?:\\s*,\\s*${NAME})*)\\s+in\\s+([\\[(][\\s\\S]*?[\\])])\\s*:`, "g"))) {
            const vars = m[1].split(",").map(v => v.trim());
            vars.forEach((v, k) => {
                if (!writtenNames.has(v))
                    return;
                const tuples = [...m[2].matchAll(/\(([^()]*)\)/g)].map(t => t[1]);
                const items = vars.length > 1 ? tuples.map(t => [...t.matchAll(new RegExp(LIT, "g"))][k]?.[0]) : [...m[2].matchAll(new RegExp(LIT, "g"))].map(x => x[0]);
                for (const it of items)
                    if (it !== undefined)
                        changed.add(unquote(it));
            });
        }
        // a function's parameter written through: the literals passed for it at each call
        for (const m of script.matchAll(new RegExp(`^([ \\t]*)def\\s+(${NAME})\\s*\\(([^)]*)\\)\\s*:`, "gm"))) {
            const indent = m[1].length;
            const params = m[3].split(",").map(p => p.replace(/[:=].*$/, "").trim()).filter(Boolean);
            const start = m.index + m[0].length;
            const lines = script.slice(start).split("\n");
            const body = [];
            for (const [k, line] of lines.entries()) {
                if (k === 0) {
                    body.push(line);
                    continue;
                }
                if (line.trim() === "" || line.search(/\S/) > indent) {
                    body.push(line);
                    continue;
                }
                break;
            }
            const text = body.join("\n");
            const through = new Set();
            const probe = (src) => {
                for (const x of src.matchAll(new RegExp(`\\bopen\\(\\s*(${NAME})\\s*,\\s*(?:mode\\s*=\\s*)?(${W_MODE})`, "g")))
                    if (isWriteMode(x[2]))
                        through.add(x[1]);
                for (const x of src.matchAll(new RegExp(`\\b(${NAME})\\s*\\.\\s*(?:write_text|write_bytes|unlink|touch)\\(`, "g")))
                    through.add(x[1]);
                for (const x of src.matchAll(new RegExp(`\\bPath\\(\\s*(${NAME})\\s*\\)\\s*\\.\\s*(?:write_text|write_bytes|unlink|touch)\\(`, "g")))
                    through.add(x[1]);
                for (const x of src.matchAll(new RegExp(`\\bos\\.(?:remove|unlink)\\(\\s*(${NAME})`, "g")))
                    through.add(x[1]);
            };
            probe(text);
            for (const x of text.matchAll(alias))
                if (through.has(x[1]))
                    through.add(x[2]);
            const written = params.map((p, k) => (through.has(p) ? k : -1)).filter(k => k >= 0);
            if (written.length === 0)
                continue;
            for (const call of script.matchAll(new RegExp(`(?<![\\w.])${m[2]}\\(`, "g"))) {
                if (call.index >= m.index && call.index < start)
                    continue;
                const argsText = callArgs(script, call.index + call[0].length);
                for (const k of written) {
                    const a = argsText[k]?.trim();
                    if (a !== undefined && new RegExp(`^${LIT}$`).test(a))
                        changed.add(unquote(a));
                }
            }
        }
    }
    for (const lit of changed)
        own.word(lit, dir, true);
    for (const m of script.matchAll(LITERAL))
        own.word(m[2], dir, false);
}
/** A call's positional arguments from the character after its "(": split at top-level commas, quotes and brackets respected. */
function callArgs(text, from) {
    const out = [];
    let depth = 0;
    let quote = null;
    let cur = "";
    for (let i = from; i < text.length; i++) {
        const c = text[i];
        if (quote !== null) {
            cur += c;
            if (c === "\\") {
                cur += text[++i] ?? "";
                continue;
            }
            if (c === quote)
                quote = null;
            continue;
        }
        if (c === "'" || c === "\"") {
            quote = c;
            cur += c;
            continue;
        }
        if (c === "(" || c === "[" || c === "{") {
            depth++;
            cur += c;
            continue;
        }
        if (c === ")" || c === "]" || c === "}") {
            if (depth === 0) {
                out.push(cur);
                return out;
            }
            depth--;
            cur += c;
            continue;
        }
        if (c === "," && depth === 0) {
            out.push(cur);
            cur = "";
            continue;
        }
        cur += c;
    }
    out.push(cur);
    return out;
}
