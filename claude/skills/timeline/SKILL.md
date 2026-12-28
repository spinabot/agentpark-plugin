---
name: timeline
description: >-
  When something was first discussed or decided, and how it changed since, from the person's Agent Park memory. Use
  for "when did we decide X", "how did we end up with X", "the history of X", "since when do we do X".
---

# Timeline from Agent Park memory

This plugin connects Claude to Agent Park. Its memory tools are named `mcp__plugin_agentpark_agentpark__<tool>` in Claude Code, and by their
short names where Agent Park is a connector (the Claude apps, Cowork, other apps).

## How

1. `memory_search` for the topic with two or three phrasings (its name, the system it concerns, the words a decision
   about it would use). Open the matching items with `memory_read`.
2. Date each item by what it says (dates in its text, a handoff's first line) and, for the person's own saves, by
   `savedAt` from `list_saved`.
3. Write the timeline oldest first: date, what was said or decided, the item's id. Mark where a later item changes an
   earlier one.
4. Say what memory cannot date, and never fill a gap with a guess.
