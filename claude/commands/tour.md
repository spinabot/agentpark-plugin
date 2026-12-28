---
description: A short tour of what the Agent Park plugin does here
disable-model-invocation: true
---

Give the person a short tour in at most eight lines, from this page alone, and run nothing:

- Ask in plain words: "what does my memory say about ...", "remember that ...", "forget what I saved about ...",
  "write a handoff", "my standup", "a digest of this week", "a timeline of ...", "which workspace am I on".
- The agentpark-recall agent searches memory more deeply when a question needs it.
- /agentpark:status and /agentpark:workspace say which workspace this connection uses; /agentpark:sign-in says how to
  connect (/mcp, agentpark, Authenticate, then sign in on Agent Park's website).
- Memory comes in only when Claude calls one of Agent Park's tools; nothing is added to their prompts by itself, and
  nothing runs on their computer.
- Say plainly that memory added by itself for each prompt they type, Agent Park's working conventions, and a status
  line with their figures and /agentpark:usage come with Agent Park's Claude Code edition, from Agent Park's website, not with
  this plugin.
