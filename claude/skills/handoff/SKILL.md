---
name: handoff
description: >-
  Write a handoff of the current work, or pick one up. Use when the person wraps up or passes work on ("write a
  handoff", "hand this off", "I'm stopping here, note where we are"), and when they go on with work of an earlier
  session ("continue where we left off", "pick up where we stopped", "keep going from yesterday"). Not for a plain
  "continue" in the middle of a conversation.
---

# Hand work off, or pick it up

This plugin connects Claude to Agent Park. Its memory tools are named `mcp__plugin_agentpark_agentpark__<tool>` in Claude Code, and by their
short names where Agent Park is a connector (the Claude apps, Cowork, other apps).

## Hand it off

1. Write the handoff from this conversation, at most 15 lines:
   - first line exactly `Handoff: <owner/name>, <date>` (the repository's owner and name, or the folder's name;
     the date as `D Mon`), so the next session can find it by that name;
   - **Done**: what was finished, with the files or commits that matter;
   - **In progress**: what is half done, and where it stands;
   - **Next**: the next steps in order, the first one concrete enough to start at once;
   - **Open questions**: what the person still has to decide.
2. Show it to the person and save it with `remember` (`about`: `Handoff <owner/name>`) once they agree. Never put
   secrets, tokens or file contents in it.
3. Say that the next session can find it: "continue where we left off" picks it up, here or in any app connected to
   Agent Park. In Claude Code it opens the next session in this repository by itself where automatic memory is on.

For another agent in the same session, give it the handoff text directly as well.

## Pick it up

1. If the session opened with Agent Park's block for this repository (its last handoff, what earlier sessions did),
   use that. Otherwise `memory_search` for `Handoff <owner/name>` and for `Work in <owner/name>`, and open the newest
   with `memory_read`.
2. Hold it against what is there now before trusting it: the branch, `git status`, the last commits, the files it names.
   Where they disagree, the repository is right; say so in one line.
3. Say in at most five lines where the work stands and what comes next. Then go on with the first next step, unless the
   handoff leaves a question open or the step can't be undone: ask then.
4. If memory holds no handoff and no record of this repository, say so plainly, read the last commits instead, and ask
   what to go on with. Never invent earlier work.
