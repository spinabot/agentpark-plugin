---
name: agentpark-remember
description: Use when the person asks to save, keep or remember something in their Agent Park memory for later sessions, other apps or their team ("remember this in Agent Park", "save this to my Agent Park memory"). Not for notes in AGENTS.md or in files of the repository, and never on your own initiative.
---

# Save to Agent Park memory

This package connects your AI app to Agent Park, through its memory tools.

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
