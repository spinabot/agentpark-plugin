# Agent Park plugin

The official Agent Park plugin for Claude: your Agent Park workspace's memory in Claude Code, Claude.ai and Cowork.

- `claude/` is the plugin. Find it in Claude's plugin directory (search for Agent Park). Then connect it once: open
  `/mcp`, choose `agentpark`, then Authenticate, and sign in on agentpark.si.
- It connects to Agent Park only: the memory tools to `https://app.agentpark.si/mcp`, through Claude's own connection;
  in Claude Code, once you type `/agentpark:sign-in`, one small program of this plugin's hooks to
  `https://app.agentpark.si`, so that what your workspace knows comes with each prompt.
- That program is `claude/hooks/agentpark.mjs`, plain JavaScript, every line readable. Until you sign the computer in it
  sends nothing. What it runs, sends and stores is written out in [claude/README.md](claude/README.md), under "What this
  plugin runs, sends and stores".

Agent Park: https://agentpark.si. Privacy: https://agentpark.si/privacy. Support: https://agentpark.si/support.

This repository is published by Spinabot Inc. so that you can read what the plugin does. It is not open source: the
Agent Park Plugin Licence in [LICENSE](LICENSE) allows you to use the plugin, unchanged, with Agent Park, and nothing
else. Changes here come only from Agent Park's own releases.
