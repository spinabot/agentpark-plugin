# Agent Park plugin

The official Agent Park plugin for Claude: your Agent Park workspace's memory in Claude Code, Claude.ai and Cowork.

- `claude/` is the plugin. Install it from Claude's plugin directory (search for Agent Park), or in Claude Code with
  `/plugin`. Then connect it once: run `/mcp`, choose `agentpark`, then Authenticate, and sign in on agentpark.si.
- It connects to one address only, `https://app.agentpark.si/mcp`, through Claude's own connection. It holds no
  password or token of its own.
- This edition runs no code on your computer: it is ten skills, one agent, four commands and that one connection. What
  it sends and stores is written out in [claude/README.md](claude/README.md), under "What this plugin runs, sends and
  stores".

Agent Park: https://agentpark.si. Privacy: https://agentpark.si/privacy. Support: https://agentpark.si/support.

This repository is published by Spinabot Inc. so that you can read what the plugin does. It is not open source: the
Agent Park Plugin Licence in [LICENSE](LICENSE) allows you to install and run the plugin, unchanged, with Agent Park, and
nothing else. Changes here come only from Agent Park's own releases.
