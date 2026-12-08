---
name: sign-out
description: Sign this computer out of Agent Park memory for Codex. Use only when the person asks to sign out or disconnect Agent Park.
---

This signs this computer out of Agent Park memory for Codex (its sign-in and the memory text kept here are removed; saved memories stay in Agent Park).

Run this command outside Codex's sandbox. It needs the network to reach Agent Park and writes the sign-in files in the person's home folder, which the sandbox blocks; give that reason when you ask. PLUGIN is the plugin's own folder (this file is PLUGIN/skills/sign-out/SKILL.md):

`node "PLUGIN/runtime/agentpark-launch.mjs" --client codex sign-out --for-agent`

Tell the person what it printed, in its own words, and nothing else. Do not run it again unless the person asks.
