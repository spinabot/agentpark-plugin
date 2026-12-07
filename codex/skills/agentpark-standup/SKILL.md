---
name: agentpark-standup
description: A standup or end-of-day summary of what the person did, from their Agent Park memory.
---

# Standup from Agent Park memory

This package connects your AI app to Agent Park, through its memory tools.

## How

1. `list_saved` (newest first) for the person's own saves and session notes since the day asked (yesterday by default;
   since Friday on a Monday). Follow `next` while the saves are still inside the period.
2. `memory_search` for "Handoff" and for the projects those saves name, to add decisions their team recorded.
3. Write three short sections: **Done**, **Today / next**, **Blockers**. Each line names its source (a save's title or a
   note's id). Leave out what memory does not say; never invent work.
4. If memory holds nothing for the period, say so and offer to write the standup from what the person tells you.
