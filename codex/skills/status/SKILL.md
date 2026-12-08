---
name: status
description: Show whether Agent Park memory works in Codex on this computer, and what to do when it does not. Use when the person asks about Agent Park's status or memory.
---

This checks Agent Park memory for Codex on this computer.

Run this command outside Codex's sandbox. It needs the network to reach Agent Park and writes the sign-in files in the person's home folder, which the sandbox blocks; give that reason when you ask. PLUGIN is the plugin's own folder (this file is PLUGIN/skills/status/SKILL.md):

`node "PLUGIN/runtime/agentpark-launch.mjs" --client codex status --for-agent`

Tell the person what it printed, in its own words, and nothing else. Do not run it again unless the person asks.
