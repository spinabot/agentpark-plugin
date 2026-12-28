---
name: digest
description: A weekly or two-week digest of what was saved or decided in the person's Agent Park memory.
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
