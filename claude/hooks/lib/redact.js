// Copyright (c) 2026 Spinabot Inc. All rights reserved. Use is governed by the Agent Park Plugin Licence in LICENSE.
// Agent Park for Claude Code: secret stripping, run on this computer on every text before it leaves.
// Each rule is a shape (a private key, a password in an address, a provider's key prefix, an Authorization header, a
// `NAME=value` whose name reads as a secret's, ...); a match becomes [redacted:<kind>]. If the rules cannot run, nothing is
// sent (`ok: false`). The same rules run in every Agent Park plugin and on Agent Park's server.
import { SECRET_RULES_TABLE } from "./secret-rules-table.js";
const strings = (value) => (Array.isArray(value) && value.every(item => typeof item === "string") ? value : []);
function compile(table) {
    const t = (table ?? {});
    if (!Array.isArray(t.rules) || t.rules.length === 0)
        throw new Error("no secret rules");
    const rules = t.rules.map((raw) => {
        const r = (raw ?? {});
        if (typeof r.id !== "string" || typeof r.kind !== "string" || typeof r.pattern !== "string" || typeof r.flags !== "string" || !r.flags.includes("g"))
            throw new Error(`a malformed secret rule: ${String(r.id)}`);
        const secret = typeof r.secret === "number" ? [r.secret] : Array.isArray(r.secret) && r.secret.every(n => typeof n === "number") ? r.secret : null;
        if (secret === null || secret.length === 0)
            throw new Error(`a secret rule with no group: ${r.id}`);
        const flags = r.flags.includes("d") ? r.flags : `${r.flags}d`;
        if ((typeof r.name === "number") !== (typeof r.head === "string"))
            throw new Error(`a name rule needs its head: ${r.id}`);
        return {
            id: r.id,
            kind: r.kind,
            pattern: new RegExp(r.pattern, flags),
            secret,
            name: typeof r.name === "number" && typeof r.head === "string"
                ? { group: r.name, head: new RegExp(r.head, flags), anchored: new RegExp(r.pattern, `${flags.replace("g", "")}y`) }
                : null,
            minLength: typeof r.minLength === "number" ? r.minLength : 1,
            placeholders: r.placeholders === true,
        };
    });
    const names = t.names ?? {};
    const set = (key) => new Set(strings(names[key]).map(word => word.toLowerCase()));
    return {
        rules,
        names: {
            always: set("always"),
            endings: [...set("endings")],
            lastOnly: set("lastOnly"),
            needsWordBefore: set("needsWordBefore"),
            notSecretQualifiers: set("notSecretQualifiers"),
            notSecretLast: set("notSecretLast"),
        },
        placeholders: strings(t.placeholders).map(source => new RegExp(source, "i")),
    };
}
export function nameWords(name) {
    return name
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(word => word !== "");
}
function isSecretName(name, lists) {
    const words = nameWords(name);
    const last = words[words.length - 1];
    if (last === undefined || lists.notSecretLast.has(last))
        return false;
    if (words.some(word => lists.always.has(word) || lists.endings.some(ending => word.endsWith(ending))))
        return true;
    if (!lists.lastOnly.has(last))
        return false;
    const before = words[words.length - 2];
    if (lists.needsWordBefore.has(last) && before === undefined)
        return false;
    return before === undefined || !lists.notSecretQualifiers.has(before);
}
export function makeRedactor(table) {
    let compiled;
    try {
        compiled = compile(table);
    }
    catch {
        compiled = null;
    }
    const isPlaceholder = (value) => compiled !== null && compiled.placeholders.some(pattern => pattern.test(value.trim()));
    function secretSpan(rule, match) {
        const group = rule.secret.find(index => match[index] !== undefined);
        const span = group === undefined ? undefined : match.indices?.[group];
        const value = group === undefined ? undefined : match[group];
        if (span === undefined || value === undefined || value.length < rule.minLength || (rule.placeholders && isPlaceholder(value)))
            return null;
        return span;
    }
    function* spans(rule, text) {
        const lists = compiled.names;
        const named = rule.name;
        const scan = new RegExp((named?.head ?? rule.pattern).source, (named?.head ?? rule.pattern).flags);
        let match;
        while ((match = scan.exec(text)) !== null) {
            const end = match.index + Math.max(1, match[0].length);
            if (named === null) {
                const span = secretSpan(rule, match);
                if (span !== null)
                    yield span;
                scan.lastIndex = end;
                continue;
            }
            if (!isSecretName(match[named.group] ?? "", lists)) {
                scan.lastIndex = end;
                continue;
            }
            named.anchored.lastIndex = match.index;
            const whole = named.anchored.exec(text);
            const span = whole === null ? null : secretSpan(rule, whole);
            if (span !== null)
                yield span;
            scan.lastIndex = whole === null ? end : whole.index + Math.max(1, whole[0].length);
        }
    }
    function apply(rule, text, kinds) {
        let out = "";
        let copied = 0;
        for (const [from, to] of spans(rule, text)) {
            out += `${text.slice(copied, from)}[redacted:${rule.kind}]`;
            copied = to;
            kinds.set(rule.kind, (kinds.get(rule.kind) ?? 0) + 1);
        }
        return out + text.slice(copied);
    }
    function redact(text) {
        if (compiled === null)
            return { ok: false, reason: "rules" };
        try {
            const kinds = new Map();
            let out = String(text ?? "");
            for (const rule of compiled.rules)
                out = apply(rule, out, kinds);
            const count = [...kinds.values()].reduce((sum, n) => sum + n, 0);
            return { ok: true, text: out, count, kinds: [...kinds.keys()] };
        }
        catch {
            return { ok: false, reason: "rules" };
        }
    }
    return Object.freeze({
        redact,
        hasSecret: (text) => {
            const result = redact(text);
            return result.ok ? result.count > 0 : null;
        },
    });
}
export const REDACTOR = makeRedactor(SECRET_RULES_TABLE);
export const redact = (text) => REDACTOR.redact(text);
export const hasSecret = (text) => REDACTOR.hasSecret(text);
export function checkSave(text, mode, redactor = REDACTOR) {
    const result = redactor.redact(text);
    if (!result.ok)
        return { ok: false, why: "rules" };
    if (mode === "refuse" && result.count > 0)
        return { ok: false, why: "secret" };
    return { ok: true, text: result.text, leftOut: result.count };
}
