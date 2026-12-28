---
name: forget
description: >-
  Delete what the person saved to their Agent Park memory. Use for "forget what I saved about X", "remove that note
  from my memory", "that's no longer true, delete it". Not for "never mind" or "forget it" in conversation, or for
  files or commits.
---

# Forget something in Agent Park memory

This plugin connects Claude to Agent Park. Its memory tools are named `mcp__plugin_agentpark_agentpark__<tool>` in Claude Code, and by their
short names where Agent Park is a connector (the Claude apps, Cowork, other apps).

- `list_saved`: the person's own saves, newest first, with their ids (`limit`, `cursor` for the next page).
- `forget`: by `id` (or `ids`, up to 20), exactly as the list or a search gave them; or by `text`, the save's exact words.

## How

1. Find the save: `list_saved` for something recent, `memory_search` for something by its words.
2. When more than one save could be meant, show the candidates (their words and ids) and ask which; never guess.
3. Forget only the person's own saves, only what they asked. Words that are not an exact match forget nothing and list
   the closest saves: show them and ask.
4. Say what was forgotten, in one line. A team member's or a channel's note cannot be forgotten from here: say where it
   can be removed (Agent Park, the note's own page).
