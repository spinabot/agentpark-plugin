---
name: catch-up
description: >-
  Where a project stands, for somebody who comes to it new or comes back to it, from the Agent Park memory they may read
  and the repository itself. Use for "catch me up on this project", "bring me up to speed", "where are we with X", "what's
  the state of this repo", "I'm new here, what should I know", "I was away, what changed". To go straight on with the work
  itself use handoff.
---

# Catch the person up on a project

This plugin connects Claude to Agent Park. Its memory tools are named `mcp__plugin_agentpark_agentpark__<tool>` in Claude Code, and by their
short names where Agent Park is a connector (the Claude apps, Cowork, other apps).

## How

1. Name the project: the repository's owner and name, or what the person called it.
2. Ask memory, a few searches at most, each in plain words: `memory_search` for `Handoff <owner/name>`, for
   `Work in <owner/name>`, for the project's name with "decided", and for its name with "problem" or "open". Open the
   newest and the most telling items with `memory_read`. Use first what Agent Park added to this session already.
3. Where there is a repository, look at it beside memory: the README, the last ten commits, the branch. Memory says why
   and what was tried; the repository says what is so now. Where they disagree, the repository is right.
4. Write it in at most 15 lines, the newest first, each line of memory with its date and id:
   - **What it is**: one sentence.
   - **Where it stands**: what was finished lately, what is half done.
   - **Decided**: the decisions that still hold, with the reason where memory gives one.
   - **Watch out**: what went wrong before, or is known to be fragile.
   - **Next**: the next step somebody named, and who has to decide what.
   Leave out a heading memory and the repository say nothing about; never fill one with a guess.
5. Offer in one line to go on with the next step. If memory holds nothing on the project, say so first, and give what the
   repository alone shows.
