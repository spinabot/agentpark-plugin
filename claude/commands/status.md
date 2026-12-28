---
description: Whether Agent Park is connected, and which workspace this connection uses
disable-model-invocation: true
---

Call Agent Park's `whoami` tool (`mcp__plugin_agentpark_agentpark__whoami` in Claude Code) once, and run nothing else.
If it answers, tell the person in one or two lines: Agent Park is connected, the workspace and their name, and whether
this connection may only read. If the tool is not there or answers that Agent Park is not connected, say in one
sentence: to connect, run /mcp, choose agentpark, then Authenticate, and sign in on Agent Park's website. If it answers that
memory is paused, being set up or unreachable, give that sentence as it is.
