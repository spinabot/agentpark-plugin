---
name: handoff
description: Write a handoff of the current work and save it to Agent Park memory under the repository's name, for the next session or another agent.
---

# Hand off the current work

This plugin connects Claude to Agent Park. Its memory tools are named `mcp__plugin_agentpark_agentpark__<tool>` in Claude Code, and by their
short names where Agent Park is a connector (Claude.ai, Cowork, other apps).

## How

1. Write the handoff from this conversation, at most 15 lines:
   - first line exactly `Handoff: <owner/name>, <date>` (the repository's owner/name, from `git remote get-url origin` or
     the folder; the date as `D Mon`), so Agent Park can open the next conversation in that repository with it;
   - **Done**: what was finished, with the files or commits that matter;
   - **In progress**: what is half done, and where it stands;
   - **Next**: the next steps in order, the first one concrete enough to start at once;
   - **Open questions**: what the person still has to decide.
2. Show it to the person and save it with `remember` (`about`: `Handoff <owner/name>`) once they agree. Never put
   secrets, tokens or file contents in it.
3. Say that the next conversation in this repository will start with it (in Claude Code, with this plugin), and that it
   can be found in any app connected to Agent Park by searching for "Handoff <owner/name>".

For another agent in the same session, give it the handoff text directly as well.
