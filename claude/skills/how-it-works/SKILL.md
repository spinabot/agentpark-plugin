---
name: how-it-works
description: >-
  How Agent Park's memory works in Claude: what it sends and keeps, privacy, and how to turn parts of it off. Use for
  "what does Agent Park send", "is my code uploaded", "where is my memory kept", "turn automatic memory off".
---

# How Agent Park works in Claude

Answer from this page; do not guess beyond it.

- **What it is**: the person's Agent Park workspace memory (their own saves, their team's decisions and conventions),
  reached through Agent Park's own server, signed in on Agent Park's website.
- **What this plugin is**: Agent Park's memory tools, eleven skills, the `agentpark-recall` agent, five commands and, in
  Claude Code, one small program that Claude Code's hooks start (`hooks/agentpark.mjs`; it needs Node.js 18 or later).
- **What comes by itself** (Claude Code, in a repository, once `/agentpark:sign-in` signed the computer in): the
  repository's last handoff and what earlier sessions did there at a session's start, and at most three notes with a
  prompt, marked as Agent Park's, for Claude. A line says so. Everything else comes when Claude calls a tool.
- **What leaves the computer by itself**: of each typed prompt its own sentence, at most 512 characters and never a code
  block, and at most 24 single words of the rest, after passwords, keys and what the person marked `<private>` are taken
  out on the computer; with it the repository's name and the session's id. Outside a repository, or before the sign-in,
  nothing. Agent Park keeps nothing of a prompt it looks up. Never a file's contents, a command's output or Claude's
  answers.
- **What leaves when Claude calls a tool**: the words of a search, an item's id, what to save, or which save to forget.
- **What is kept**: what the person or their team saves; the lasting facts, decisions and preferences the person states,
  which Claude saves by itself, private to them, one sentence each (in Claude Code only once they turned session notes
  on, elsewhere unless they turned that off); and, only while they turned session notes on, a short note and a work
  record of each session: their first request, how many there were, the files Claude changed and the checks that passed.
  Each person decides about their own. The whole of it stands in Agent Park's privacy policy, linked on this plugin's
  page and in its README.
- **Remembering**: a plain request to remember something goes to the person's Agent Park memory. Where they ask for
  Claude's own memory by name, it is kept there instead.
- **Not in this plugin**: Agent Park's working conventions, shorter command outputs, and a status line with their figures
  and `/agentpark:usage` come with Agent Park's Claude Code edition, from Agent Park's website.

## Turning things off

- `/agentpark:sign-out` ends automatic memory on this computer; the options `automatic_memory` and `recall_line` (in
  `/plugin`, Agent Park, Configure) turn off the whole of it, or its line alone.
- On the Agent Park Plugins page: saving without being asked, session notes, pausing a connection, or removing it.
- Turning the plugin off in Claude stops all of it; the memory itself stays in Agent Park.
