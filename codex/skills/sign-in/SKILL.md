---
name: sign-in
description: Sign this computer in to Agent Park memory for Codex. Use only when the person asks to sign in or connect Agent Park.
---

This starts Agent Park's sign-in for Codex on this computer (the person approves it in their browser; Codex shows the code in its own sign-in message, never here).

Run this command outside Codex's sandbox. It needs the network to reach Agent Park and writes the sign-in files in the person's home folder, which the sandbox blocks; give that reason when you ask. PLUGIN is the plugin's own folder (this file is PLUGIN/skills/sign-in/SKILL.md):

`node "PLUGIN/runtime/agentpark-launch.mjs" --client codex sign-in --for-agent`

Tell the person what it printed, in its own words, and nothing else. Do not run it again unless the person asks.
