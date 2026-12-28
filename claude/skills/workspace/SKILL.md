---
name: workspace
description: >-
  Which Agent Park workspace or account is connected, or how to switch to another. Use for "which workspace am I on",
  "who am I signed in as in Agent Park", "switch my workspace".
---

# Agent Park workspace

This plugin connects Claude to Agent Park. Its memory tools are named `mcp__plugin_agentpark_agentpark__<tool>` in Claude Code, and by their
short names where Agent Park is a connector (the Claude apps, Cowork, other apps).

- `whoami`: the person, the workspace and the connection this memory belongs to, and whether it may save.

## How

1. Call `whoami` and say the workspace and the person's name in one line, and whether this connection may only read.
2. To use another workspace: in Claude Code run `/mcp`, choose agentpark, then Authenticate, and pick the workspace when
   signing in on Agent Park's website; in other apps, reconnect Agent Park in the app's connector settings. Only ever sign in on
   Agent Park's own website.
3. In Claude Code, automatic memory is signed in by itself and may use another workspace: `/agentpark:status` says which,
   and `/agentpark:sign-out`, then `/agentpark:sign-in`, picks another.
