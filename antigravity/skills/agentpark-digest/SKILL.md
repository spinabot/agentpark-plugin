---
name: agentpark-digest
description: A weekly or two-week digest of what was saved or decided in the person's Agent Park memory.
---

# Digest of Agent Park memory

This package connects your AI app to Agent Park, through its memory tools.

## How

1. `list_saved` with `limit` 50, following `next` until the saves are older than the period (7 days by default).
2. Group the saves by project or topic (their titles and `app` say where they came from); open the ones that need it with
   `memory_read`.
3. `memory_search` for the main topics to add what the team decided in the same period.
4. Write the digest: a line per group with what was decided or learned, then **Still open**. Name the ids. Count only
   what memory holds; say plainly when a week holds little.
