---
name: how-it-works
description: "How Agent Park memory works in Claude: what it sends and keeps, privacy, and how to turn parts of it off."
---

# How Agent Park works in Claude

Answer from this page; do not guess beyond it.

- **What it is**: the person's Agent Park workspace memory (their own saves, their team's decisions and conventions),
  reached through one connection to `https://app.agentpark.si/mcp`, signed in once on agentpark.si.
- **What leaves the computer** (Claude Code), in a repository: of each typed prompt its own sentence, at most
  512 characters and never a code block, and up to 24 single words of the rest, after secrets and what the person marked
  `<private>` are removed on the computer; the path inside the project of a file Claude opens (never its contents); the
  repository's name with these and at a session's start (outside a repository no prompt or file path is sent); numbers
  only after each turn (token counts, the plan's usage percentages); and, only when the person turned session notes on,
  a short session note and the session's work record (the paths of files Claude changed and read, the commands of
  checks that passed, and whether every change was seen). Never a file's contents, a command's output or Claude's
  answers.
- **What it adds for Claude**: the repository's own records in memory (its handoffs, and its work records when session
  notes are on) that match a prompt or a file, the last handoff and what earlier sessions did there at the start, and,
  only when the person turned them on (`ruleset`, off by default), Agent Park's working conventions at the start of a
  conversation; all marked as Agent Park's, for Claude only. Notes the person may read that are about the prompt come
  too, their own and those their team shares, even when they name no repository; a connected repository's code and
  documents come only when the person names them.
- **What is kept**: what the person or their team saves; the lasting facts, decisions and preferences the person states,
  which Claude saves by itself, private to them, one sentence each (in Claude Code only once they turned session notes on,
  elsewhere unless they turned that off); and session notes and work records when session notes are turned on. Each person
  decides about their own. Agent Park's privacy page: https://agentpark.si/privacy.

- **Remembering**: a plain request to remember something goes to the person's Agent Park memory, not Claude's own memory;
  naming CLAUDE.md or `/memory` in the request keeps it in Claude's own memory.

## Turning things off

- In Claude Code, `/config` for this plugin: `ruleset` (working conventions), `file_memory`, `status_row`, `spinner`,
  `answer_line`, `tour`.
- On the Agent Park Plugins page: session notes, and with them all that is saved without being asked; pausing a
  connection, or removing it.
- Turning the plugin off in `/plugin` stops all of it; the memory itself stays in Agent Park.
