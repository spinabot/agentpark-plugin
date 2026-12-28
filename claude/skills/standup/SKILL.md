---
name: standup
description: >-
  A standup or end-of-day summary of what the person did, from their Agent Park memory. Use for "write my standup",
  "what did I do yesterday", "sum up my day", "what did I get done".
---

# Standup from Agent Park memory

This plugin connects Claude to Agent Park. Its memory tools are named `mcp__plugin_agentpark_agentpark__<tool>` in Claude Code, and by their
short names where Agent Park is a connector (the Claude apps, Cowork, other apps).

## How

1. `list_saved` (newest first) for the person's own saves and session notes since the day asked (yesterday by default;
   since Friday on a Monday). Follow `next` while the saves are still inside the period.
2. `memory_search` for "Handoff" and for the projects those saves name, to add decisions their team recorded.
3. Write three short sections: **Done**, **Today / next**, **Blockers**. Each line names its source (a save's title or a
   note's id). Leave out what memory does not say; never invent work.
4. If memory holds nothing for the period, say so and offer to write the standup from what the person tells you.
