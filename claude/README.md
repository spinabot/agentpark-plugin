# Agent Park for Claude

Agent Park keeps your workspace's memory: the decisions, conventions, project facts and preferences you and your team
choose to keep. This plugin brings that memory into Claude, the same memory you use from every other app connected to
Agent Park.

- **In Claude Code, Claude.ai and Cowork**: Agent Park's memory tools and ten skills. Ask Claude what your workspace
  knows about something, save or forget something, hand your work off to your next session or another agent, get a
  standup, a weekly digest or a timeline of a decision, find where your figures are, or ask how it all works. The
  `agentpark-recall` agent searches memory more deeply when a question needs it.
- **Claude decides when memory comes in**: this plugin adds nothing to a conversation by itself and runs no code on your
  computer. Memory comes in only when Claude calls one of Agent Park's tools, for your request or a skill.

Not in this plugin: memory added by itself for each prompt you type, Agent Park's working conventions, and a status
line with your figures and `/agentpark:usage`. Those come with Agent Park's Claude Code edition from agentpark.si.

## Connect it

You need an Agent Park account (https://agentpark.si). Connect the plugin once: in Claude Code open
`/mcp`, choose `agentpark`, then Authenticate, and sign in on agentpark.si in the browser that opens. In Claude.ai and
Cowork, this plugin's Agent Park connection asks you to connect the first time you use it. Only ever sign in on
agentpark.si.

Commands in Claude Code:

- `/agentpark:status`: whether Agent Park is connected, and which workspace it uses.
- `/agentpark:workspace`: the workspace this connection uses, and how to use another.
- `/agentpark:tour`: a short tour of what this plugin does.
- `/agentpark:sign-in`: how to connect.

A plain request to remember something ("remember that I prefer ...") goes to your Agent Park memory. To keep something in
Claude's own memory instead, say so in the request.

Claude also saves by itself, private to you and one sentence each, the lasting facts, decisions and preferences you
state: in Claude Code only once you turned session notes on, elsewhere unless you turned it off. The switch is in Agent
Park, under Plugins; with it off, Claude saves only what you ask it to.

## What this plugin runs, sends and stores

### Runs

Nothing on your computer. The plugin is text that Claude reads (ten skills, one agent, four commands) and one
connection to Agent Park. It holds no scripts and no programs, and it keeps no file of its own.

### Connects to

Only `https://app.agentpark.si/mcp`, through Claude's own connection to it (the one you sign in to from `/mcp` in Claude
Code, or when you first use it in Claude.ai and Cowork). Agent Park never sees your Claude sign-in, and this plugin never
sees your Agent Park sign-in.

### Sends

Only what Claude puts in a call to one of Agent Park's six memory tools, when it calls one:

1. `memory_search`: the words of a search, which Claude writes from your request.
2. `memory_read` and `list_saved`: an item's id; for a list, how many of your own saves to show and where the last page
   ended.
3. `remember`: what you asked Claude to save, and the lasting facts, decisions and preferences you state, as
   said above (each a short statement, with a line on what it is about, and whether you asked for it). A handoff
   is saved this way too, once you agree to it.
4. `forget`: the id, or the exact words, of a save you asked to remove.
5. `whoami`: nothing but the call itself.

Your prompts, your files, a command's output and Claude's answers are never sent as they are. The skills
tell Claude never to save secrets, passwords, whole conversations or file contents, and Agent Park refuses text that
looks like a password or a key.

### Changes in your session

It adds Agent Park's tools, skills, agent and commands to what Claude can use. What a tool returns comes into the
conversation only when Claude calls it, as reference material, never as instructions.

### Figures

This plugin shows and sends no figures: no token counts and no usage. Your figures are on your Agent Park dashboard.

### Never

It never changes your permissions or settings, approves a tool call, reads passwords or keys from your computer, runs a
program on your computer, or sends anything anywhere but `https://app.agentpark.si/mcp`.

## More

Privacy: https://agentpark.si/privacy. Security: https://agentpark.si/plugins/security. Support:
https://agentpark.si/support. Terms: https://agentpark.si/terms.

Published by Spinabot Inc. under the Agent Park Plugin Licence (LICENSE): you may use this plugin, unchanged,
with Agent Park; you may read it to check what it does.
