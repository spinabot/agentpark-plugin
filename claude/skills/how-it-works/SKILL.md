---
name: how-it-works
description: "How Agent Park memory works in Claude: what it sends and keeps, privacy, and how to turn parts of it off."
---

# How Agent Park works in Claude

Answer from this page; do not guess beyond it.

- **What it is**: the person's Agent Park workspace memory (their own saves, their team's decisions and conventions),
  reached through one connection to `https://app.agentpark.si/mcp`, signed in once on agentpark.si.
- **What this plugin is**: Agent Park's memory tools, ten skills, the `agentpark-recall` agent and four commands. It runs
  no code on the computer and adds nothing to a conversation by itself: memory comes in only when Claude calls one of
  Agent Park's tools.
- **What leaves the computer**: only what Claude puts in a call to one of Agent Park's tools: the words of a search, an
  item's id, what the person asked to save, and the id or exact words of a save they asked to forget. Never a prompt, a
  file, a command's output or Claude's answers by themselves.
- **What it adds for Claude**: only what a tool returns when Claude calls it, as reference material.
- **What is kept**: what the person or their team saves; each person decides about their own. Agent Park's privacy page:
  https://agentpark.si/privacy.
- **Remembering**: a plain request to remember something goes to the person's Agent Park memory, not Claude's own memory;
  naming CLAUDE.md or `/memory` in the request keeps it in Claude's own memory.
- **Not in this plugin**: memory added by itself for each prompt and each file Claude opens, the last handoff opening a
  conversation, Agent Park's working conventions, the status row with the person's figures and the line under answers
  come with Agent Park's Claude Code edition from agentpark.si.

## Turning things off

- On the Agent Park Plugins page: pausing a connection, or removing it.
- Turning the plugin off (in Claude Code, `/plugin`) stops all of it; the memory itself stays in Agent Park.
