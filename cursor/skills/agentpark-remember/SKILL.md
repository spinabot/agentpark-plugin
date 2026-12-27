---
name: agentpark-remember
description: Saves to the person's Agent Park memory. Use by yourself, without being asked, as soon as the person states a lasting fact, decision, rule or preference, also in passing, and whenever they ask to remember something. Not for notes in AGENTS.md or in files of the repository, a maybe or a wish, or what only matters today.
---

# Save to Agent Park memory

This package connects your AI app to Agent Park, through its memory tools.

- `remember`: `text`, one short, self-contained statement in the person's words; `about`, one line on what it is about
  (optional); `asked`, "yes" when the person asked you to keep it, "no" when you save it by yourself.

## How

1. Save by yourself, in the same turn, what the person says of themselves or their work that will still be true next
   month: a fact, a decision, a rule, a preference. Don't ask first, and answer their request as usual. Save whatever they
   ask you to remember. Leave out a maybe, a wish, a joke and what only matters today.
2. One fact, decision or preference per save; split a list into separate saves. Write it so it reads on its own later:
   name the project, system or person it is about, and the date when the date matters. If it replaces something known,
   say what changed.
3. Never save secrets, credentials, tokens, other people's private matters, whole conversations or file contents. Agent
   Park refuses text that looks like a credential and saves nothing.
4. Say what was saved, in one line, and where (the person's own memory, unless they asked otherwise).

If `remember` answers that the connection may only read, or that memory is paused, say so in one sentence and save it
nowhere else. If it says the same text is already saved, say that; do not save it again. If it says that saving by
yourself is off for this person, or that they have not been told of it yet, give them the line it holds, once, and save
only what they ask you to keep for the rest of the conversation.
