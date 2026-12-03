// Copyright (c) 2026 Spinabot Inc. All rights reserved. Use is governed by the Agent Park Plugin Licence in LICENSE.
// Agent Park for Claude Code: every call this plugin makes to Agent Park, in one place.
//
// The calls go through Claude Code's own connection to the server this plugin's .mcp.json names
// (https://app.agentpark.si/mcp), with the sign-in Claude Code holds for it: you connect once from /mcp. This file never
// sees a token, a password or a cookie, and it opens no address of its own.
//
// The server answers four tools that it lists only for this plugin's connection (the `x-agentpark-surface` header in
// .mcp.json): plugin_start, plugin_context, plugin_report and plugin_note. Each answers plain data (its `structuredContent`); this
// file reads that data and nothing else. A call that does not answer in time, or answers with an error, is read as
// "no answer": the plugin then adds nothing and says why in its status line.
/** The server's key in this plugin's .mcp.json. */
export const SERVER_KEY = "agentpark";
/** The tools the server lists for this plugin's connection only. The model is never offered them (agentpark.js). */
export const CHANNEL_TOOLS = Object.freeze({ start: "plugin_start", context: "plugin_context", report: "plugin_report", note: "plugin_note", work: "plugin_work" });
/** How long each call may take before the plugin goes on without its answer. */
export const CALL_TIMEOUT_MS = Object.freeze({ start: 6_000, context: 4_000, file: 2_500, report: 4_000, note: 5_000, work: 4_000 });
/** Whether Agent Park's server is connected in this session. It never starts a sign-in: that is /mcp's. */
export async function connect($) {
    let result;
    try {
        result = await $.mcp.connect(SERVER_KEY);
    }
    catch {
        return { ok: false, why: "failed" };
    }
    if (result.isConnected)
        return { ok: true, server: result.server };
    if (result.reason === "auth")
        return { ok: false, why: "auth" };
    if (result.reason === "disabled" || result.reason === "policy" || result.reason === "unapproved")
        return { ok: false, why: "off" };
    return { ok: false, why: "failed" };
}
/** The data of a tool's result: its structuredContent, else its first text block read as JSON; null when neither is data. */
export function dataOf(result) {
    if (!result || typeof result !== "object")
        return null;
    const structured = result.structuredContent;
    if (structured && typeof structured === "object" && !Array.isArray(structured))
        return structured;
    const text = result.content?.find(block => block?.type === "text" && typeof block.text === "string")?.text;
    if (text === undefined)
        return null;
    try {
        const parsed = JSON.parse(text);
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
    }
    catch {
        return null;
    }
}
/** One channel call, bounded by `timeoutMs`. A tool the server does not list answers `missing`. */
export async function call($, server, tool, args, timeoutMs) {
    let timer;
    const late = new Promise(resolve => {
        timer = setTimeout(() => resolve("timeout"), timeoutMs);
    });
    try {
        const result = await Promise.race([$.mcp.call(server, tool, args), late]);
        if (result === "timeout")
            return { ok: false, why: "timeout" };
        const data = dataOf(result);
        // The server's own reason (a paused connection, memory being set up) is said to the person as it is.
        if (result?.isError === true)
            return unknownTool(result) ? { ok: false, why: "missing" } : { ok: false, why: "error", message: data === null ? "" : text(data, "message") };
        return data === null ? { ok: false, why: "error" } : { ok: true, data };
    }
    catch (error) {
        return { ok: false, why: /unknown tool|not found|no such tool/i.test(String(error)) ? "missing" : "error" };
    }
    finally {
        if (timer !== undefined)
            clearTimeout(timer);
    }
}
/** Whether an error result says the server has no such tool (a server older than this plugin's channel). */
function unknownTool(result) {
    const text = result.content?.map(block => block?.text ?? "").join(" ") ?? "";
    return /unknown tool|not found|no such tool/i.test(text);
}
/** A string field of the server's data, or `fallback`. */
export function text(data, field, fallback = "") {
    const value = data[field];
    return typeof value === "string" ? value : fallback;
}
/** A list of strings from the server's data (anything else in it is dropped). */
export function strings(data, field) {
    const value = data[field];
    return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
}
