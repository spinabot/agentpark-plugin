---
name: how-it-works
description: "How Agent Park memory works in Claude: what it sends and keeps, privacy, and how to turn parts of it off."
---

# How Agent Park works in Claude

Answer from this page; do not guess beyond it.

- **What it is**: the person's Agent Park workspace memory (their own saves, their team's decisions and conventions),
  reached through one connection to Agent Park's own server, signed in once on Agent Park's website.
- **What this plugin is**: Agent Park's memory tools, ten skills, the `agentpark-recall` agent and four commands. It runs
  no code on the computer and adds nothing to a conversation by itself: memory comes in only when Claude calls one of
  Agent Park's tools.
- **What leaves the computer**: only what Claude puts in a call to one of Agent Park's tools: the words of a search, an
  item's id, what the person asked to save, the lasting facts, decisions and preferences they state (as
  said below), and the id or exact words of a save they asked to forget. Never a prompt, a file, a command's output or
  Claude's answers as they are.
- **What it adds for Claude**: only what a tool returns when Claude calls it, as reference material.
- **What is kept**: what the person or their team saves, and the lasting facts, decisions and preferences the person
  states, which Claude saves by itself, private to them, one sentence each (in Claude Code only once
  they turned session notes on, elsewhere unless they turned that off). Each person decides about their own. The whole of it stands
  in Agent Park's privacy policy, linked on this plugin's page and in its README.
- **Remembering**: a plain request to remember something goes to the person's Agent Park memory. Where they ask for
  Claude's own memory by name, it is kept there instead.
- **Not in this plugin**: memory added by itself for each prompt the person types, Agent Park's working conventions,
  and a status line with their figures and `/agentpark:usage` come with Agent Park's Claude Code edition,
  from Agent Park's website.

## Turning things off

- On the Agent Park Plugins page: saving without being asked, pausing a connection, or removing it.
- Turning the plugin off in Claude stops all of it; the memory itself stays in Agent Park.
