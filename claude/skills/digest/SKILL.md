---
name: digest
description: >-
  What was saved or decided over a stretch of days, from the person's Agent Park memory: a digest of the week or of
  any period. Use for "what happened this week", "weekly recap", "what did we decide lately", "summarize the last two
  weeks". For one project's state use catch-up; for one person's day use standup.
---

# Digest of Agent Park memory

This plugin connects Claude to Agent Park. Its memory tools are named `mcp__plugin_agentpark_agentpark__<tool>` in Claude Code, and by their
short names where Agent Park is a connector (the Claude apps, Cowork, other apps).

## How

1. `list_saved` with `limit` 50, following `next` until the saves are older than the period (7 days by default).
2. Group the saves by project or topic (their titles and `app` say where they came from); open the ones that need it with
   `memory_read`.
3. `memory_search` for the main topics to add what the team decided in the same period.
4. Write the digest: a line per group with what was decided or learned, then **Still open**. Name the ids. Count only
   what memory holds; say plainly when a week holds little.
