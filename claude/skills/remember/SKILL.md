---
name: remember
description: Save a fact, preference, decision or note to the person's Agent Park memory, for later sessions, other apps and, if they share it, their team. Plain "remember this" requests go here, not to Claude's built-in memory.
when_to_use: E.g. "remember that I prefer X", "save this to memory", "keep this in mind for next time", "don't forget that X". Not for a wrap-up note with next steps (handoff), reminders for the current task only, notes in the repository's files, or when CLAUDE.md, MEMORY.md or /memory is named. Never on your own initiative.
---

# Save to Agent Park memory

This plugin connects Claude to Agent Park. Its memory tools are named `mcp__plugin_agentpark_agentpark__<tool>` in Claude Code, and by their
short names where Agent Park is a connector (Claude.ai, Cowork, other apps).

- `remember`: `text`, one short, self-contained statement in the person's words; `about`, one line on what it is about
  (optional).

## How

1. Save only what the person asked you to keep, or confirmed when you offered. Nothing is saved for them otherwise.
2. One fact, decision or preference per save; split a list into separate saves. Write it so it reads on its own later:
   name the project, system or person it is about, and the date when the date matters.
3. Never save secrets, credentials, tokens, whole conversations or file contents. Agent Park refuses text that looks like
   a credential and saves nothing.
4. Say what was saved, in one line, and where (the person's own memory, unless they asked otherwise).

If `remember` answers that the connection may only read, or that memory is paused, say so in one sentence and save it
nowhere else. If it says the same text is already saved, say that; do not save it again.
