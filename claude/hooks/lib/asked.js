// Copyright (c) 2026 Spinabot Inc. All rights reserved. Use is governed by the Agent Park Plugin Licence in LICENSE.
// Agent Park for Claude Code: what of a prompt is sent to look memory up, chosen on this computer.
//
// Never the prompt as it is. Its own sentence, at most 512 characters: a short prompt as you typed it, of a longer one the
// paragraph that asks, or its beginning; never a code block, a quoted mail or a log in it. With it at most 24 single words of the
// rest (a file's name, an error's, a project's), so that memory can tell what the prompt is about. The caller takes the secrets
// out first (redact.js); here goes what you marked <private>, what Claude Code itself put around your words, and any word that
// looks like a key.
/** The most of the prompt's own sentence that is sent. Agent Park's security page promises this number. */
export const SENTENCE_MAX = 512;
/** The most single words of the rest, and the longest one that counts as a word. */
export const WORDS_MAX = 24;
export const WORD_MAX = 60;
/** What Claude Code writes around a person's words: its reminders, an open file's name, a command's own output. */
const HOST_TEXT = [
    /<system-reminder>[\s\S]*?(?:<\/system-reminder>|$)/g,
    /<(ide_[a-z_]{1,40})>[\s\S]*?(?:<\/\1>|$)/g,
    /<((?:local-)?command-[a-z]{1,20})>[\s\S]*?(?:<\/\1>|$)/g,
];
/** Text a person pasted, as Claude Code marks it: its words count, but it is not the question. */
const PASTED = /<pasted_content\b[^>]*>[\s\S]*?(?:<\/pasted_content\b[^>]*>|$)/g;
/** A line that is no sentence of the person's: indented code, a diff, a quoted mail, a log, a stack trace. */
const NOT_PROSE = [
    /^(?: {4,}|\t)\S/, /^\+/, /^-(?:[^\s-]|\s{2,})/, /^@@/, /^(?:diff --git|index [0-9a-f]+\.\.)/, /^\s*>/,
    /^\s*\[?\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/, /^\s*\[?\d{2}:\d{2}:\d{2}[.,\]\s]/, /^\s*at\s+\S.*:\d+(?::\d+)?\)?\s*$/,
    /^\s*File "[^"]*", line \d+/, /^\s*Traceback \(most recent call last\):/,
];
/** A question mark that ends a sentence (Arabic's and the full-width one too), never one inside an address or a pasted line. */
const ASKS = /[?？؟](?=["'”’»)\]]*(?:\s|$))/u;
const LETTER = /[\p{L}\p{N}]/u;
/** Text without what its person marked private: <private> ... </private>, over several lines, one in another, one left open too. */
export function withoutPrivate(text) {
    let open = "", depth = 0, from = 0;
    for (const mark of text.matchAll(/<private(?:\s[^<>]*)?>|<\/private\s*>/gi)) {
        if (depth === 0)
            open += text.slice(from, mark.index);
        from = mark.index + mark[0].length;
        depth = mark[0].startsWith("</") ? Math.max(0, depth - 1) : depth + 1;
    }
    return depth === 0 ? open + text.slice(from) : open;
}
/** Whether a word holds a part that looks like a key: long, and letters and digits mixed, or very long. */
function looksLikeKey(word) {
    return (word.match(/[\p{L}\p{N}]+/gu) ?? []).some(part => part.length > 40 || (part.length >= 16 && /\d/.test(part) && /\p{L}/u.test(part)));
}
const paragraphsOf = (text) => text.split(/\n[ \t]*\n/).map(part => part.trim()).filter(part => LETTER.test(part));
/** The person's own sentence, at most SENTENCE_MAX characters, cut at a word; "" when there is none. */
export function sentenceOf(text) {
    const fenced = /^[ \t]*(?:```|~~~)/m.test(text);
    let chosen = text;
    if (fenced || paragraphsOf(text).length > 1) {
        const lines = text.replace(/```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)/g, "\n\n").split("\n").filter(line => !NOT_PROSE.some(rule => rule.test(line)));
        const prose = paragraphsOf(lines.join("\n"));
        chosen = [...prose].reverse().find(part => ASKS.test(part)) ?? prose.join(" ");
    }
    let out = "";
    for (const word of chosen.split(/\s+/)) {
        if (word === "" || looksLikeKey(word) || (out === "" && !LETTER.test(word)))
            continue;
        const next = out === "" ? word.slice(0, SENTENCE_MAX) : `${out} ${word}`;
        if (next.length > SENTENCE_MAX)
            break;
        out = next;
    }
    return out;
}
/** A word that names something: a path, a dotted, hyphened or underscored name, letters with a digit, a capital inside, all capitals. */
const NAMES = /[./_@-]|\p{L}\d|\d\p{L}|\p{Ll}\p{Lu}|^\p{Lu}{3,}$/u;
/** At most WORDS_MAX single words of the text that its sentence does not hold: those that name something first. */
export function wordsOf(text, sentence) {
    const has = new Set(sentence.toLowerCase().match(/[\p{L}\p{N}_@][\p{L}\p{M}\p{N}_@./-]*/gu) ?? []);
    const names = [], others = [];
    for (const [found] of text.matchAll(/[\p{L}\p{N}_@][\p{L}\p{M}\p{N}_@./-]*/gu)) {
        const word = found.replace(/[./-]+$/, ""), key = word.toLowerCase();
        if (word.length < 3 || word.length > WORD_MAX || !/\p{L}/u.test(word) || has.has(key) || looksLikeKey(word) || key === "redacted")
            continue;
        has.add(key);
        if (NAMES.test(word))
            names.push(word);
        else if (word.length >= 4)
            others.push(word);
        if (names.length >= WORDS_MAX)
            break;
    }
    return [...names, ...others].slice(0, WORDS_MAX);
}
/**
 * What is sent of a prompt whose secrets are out already: its own sentence, then (a paragraph of its own) single words of the rest;
 * "" when there is nothing to look up, as in one word alone: it asks nothing, and it may be the answer to a question for a password.
 */
export function askedOf(prompt) {
    let own = withoutPrivate(prompt.replace(/\r\n?/g, "\n"));
    for (const rule of HOST_TEXT)
        own = own.replace(rule, " ");
    const typed = own.replace(PASTED, "\n\n");
    if (/^[\x21-\x7e]*$/.test(own.trim()) && !ASKS.test(own))
        return "";
    const sentence = sentenceOf(LETTER.test(typed) ? typed : own.replace(/<\/?pasted_content\b[^>]*>/g, "\n\n"));
    const words = wordsOf(own.replace(/<\/?pasted_content\b[^>]*>/g, " ").replace(/\[redacted:[^\]]*\]/gi, " "), sentence);
    return [sentence, words.join(" ")].filter(part => part !== "").join("\n\n");
}
