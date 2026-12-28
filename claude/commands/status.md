---
description: Whether Agent Park is connected, whether automatic memory is on, and which workspace is used
disable-model-invocation: true
---

Call Agent Park's `whoami` tool (`mcp__plugin_agentpark_agentpark__whoami` in Claude Code) once, and run nothing else.
Then tell the person in at most three lines:

1. The memory tools: connected or not, the workspace and their name, and whether this connection may only read. If the
   tool is not there or answers that Agent Park is not connected: to connect, run /mcp, choose agentpark, then
   Authenticate, and sign in on Agent Park's website. If it answers that memory is paused, being set up or unreachable,
   give that sentence as it is.
2. Automatic memory: what the line beginning "Agent Park's hook reports" says. If no such line came with this command, say
   in one sentence: automatic memory is not running here, because it needs Node.js 18 or later on this computer and this
   Claude Code did not find it (or its hooks are turned off); the memory tools work without it.
