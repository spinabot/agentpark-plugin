---
description: The Agent Park workspace this connection uses, and how to use another
disable-model-invocation: true
---

Call Agent Park's `whoami` tool (`mcp__plugin_agentpark_agentpark__whoami` in Claude Code) once, and run nothing else.
Say the workspace and the person's name in one line, and whether this connection may only read. Then, in one sentence:
to use another workspace, run /mcp, choose agentpark, then Authenticate, and pick the workspace when signing in on
Agent Park's website; they should only ever sign in there; automatic memory in Claude Code has a workspace of its own,
picked anew by /agentpark:sign-out and then /agentpark:sign-in. If the tool is not there or answers that Agent Park is not
connected, give that last sentence alone.
