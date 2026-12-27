---
name: remember
description: Saves to the person's Agent Park memory. Use by yourself, without being asked, as soon as the person states a lasting fact, decision, rule or preference, also in passing, and whenever they ask to remember something. Plain "remember this" requests go here, not to Claude's built-in memory.
when_to_use: E.g. "we moved the launch to March", "our rule is X", "I prefer X", "remember that X", "keep this in mind for next time". Not for a wrap-up note with next steps (handoff), reminders for the current task only, a maybe or a wish, notes in the project's own files, or when Claude's own memory is asked for by name.
---

# Save to Agent Park memory

This plugin connects Claude to Agent Park. Its memory tools are named `mcp__plugin_agentpark_agentpark__<tool>` in Claude Code, and by their
short names where Agent Park is a connector (the Claude apps, Cowork, other apps).

- `remember`: `text`, one short, self-contained statement in the person's words; `about`, one line on what it is about
  (optional); `asked`, "yes" when the person asked you to keep it, "no" when you save it by yourself.

## How

1. Save by yourself, in the same turn, what the person says of themselves or their work that will still be true next
   month: a fact, a decision, a rule, a preference. Don't ask first, and answer their request as usual. Save whatever they
   ask you to remember. Leave out a maybe, a wish, a joke and what only matters today.
2. One fact, decision or preference per save; split a list into separate saves. Write it so it reads on its own later:
   name the project, system or person it is about, and the date when the date matters. If it replaces something known,
   say what changed.
3. Never save secrets, passwords, keys, other people's private matters, whole conversations or file contents. Agent
   Park refuses text that looks like a password or a key and saves nothing.
4. Say what was saved, in one line, and where (the person's own memory, unless they asked otherwise).

If `remember` answers that the connection may only read, or that memory is paused, say so in one sentence and save it
nowhere else. If it says the same text is already saved, say that; do not save it again. If it says that saving by
yourself is off for this person, or that they have not been told of it yet, give them the line it holds, once, and save
only what they ask you to keep for the rest of the conversation.
