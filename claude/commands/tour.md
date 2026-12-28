---
description: A short tour of what the Agent Park plugin does here
disable-model-invocation: true
---

Give the person a short tour in at most nine lines, from this page alone, and run nothing:

- Ask in plain words: "catch me up on this project", "continue where we left off", "what did we decide about ...",
  "remember that ...", "forget what I saved about ...", "write a handoff", "my standup", "what happened this week",
  "when did we decide ...", "which workspace am I on".
- The agentpark-recall agent searches memory more deeply when a question needs it.
- In Claude Code, once /agentpark:sign-in has signed this computer in: a repository's last handoff opens the session, and
  what the workspace's memory holds goes with each prompt they type there. A line says when it did.
- Before anything of a prompt leaves the computer, passwords, keys and what they marked `<private>` are taken out, and
  only the prompt's own sentence and single words go.
- With Session notes turned on in Agent Park, a short note and a record of the work done are kept for the next session.
- /agentpark:status says whether both are on; /agentpark:workspace says which workspace is used; /agentpark:sign-out signs
  this computer out.
- Say plainly that Agent Park's working conventions, shorter command outputs, and a status line with their figures and
  /agentpark:usage come with Agent Park's Claude Code edition, from Agent Park's website, not with this plugin.
