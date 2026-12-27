# Agent Park for ChatGPT and Codex

Agent Park keeps your workspace's memory: the decisions, conventions, project facts and preferences you and your team
choose to keep. This plugin brings that memory into ChatGPT and Codex: Agent Park's memory tools (search, open, save,
list and forget) and eight skills, including a standup, a weekly digest, the timeline of a decision and a short guide
when you start. It is the package listed in the Plugins directory that ChatGPT and Codex share.

## Install

You need an Agent Park account (https://agentpark.si).

- **ChatGPT or the Codex app**: open Plugins, search for Agent Park, choose Install, and connect when asked.
- **Codex, with hooks**: see [../codex/](../codex/), Agent Park's Codex plugin with its hooks (your memory brought to each
  prompt by itself), installed from this repository. The directory does not take lifecycle hooks.

The next version for the directory is in [../codex-directory/](../codex-directory/), until the directory's review lists it.

## Sign in

You sign in on agentpark.si and choose Read and save, or Read only. Only ever sign in on agentpark.si.

## What it runs, sends and stores

- **Runs**: nothing on your computer. This package holds settings and instructions only: no program, no script, no hook.
- **Connects to**: one address, `https://app.agentpark.si/mcp`, through your app's own connection. You sign in on
  agentpark.si and the app keeps the sign-in; this package holds no password, key or token.
- **Sends**: only what each request needs: the words of a search, the id of an item to open or forget, and the text of a
  save. Never the rest of your conversation or your files.
- **Stores**: what you ask it to save, and the lasting facts, decisions and preferences you state, which your assistant
  saves by itself unless you turn that off in Agent Park (Plugins). They are private to you in your Agent Park workspace
  until you forget them. It refuses to save passwords, keys and other secrets it recognises.

If you installed Agent Park's coding plugin from agentpark.si, it already brings these tools: keep one of the two.

## Licence

Published by Spinabot Inc. so that you can read what it does. It is not open source: the Agent Park Plugin Licence in
[LICENSE](LICENSE) allows you to install and use it, unchanged, with Agent Park, and nothing else.

Agent Park: https://agentpark.si. Privacy Policy: https://agentpark.si/privacy. Terms: https://agentpark.si/terms.
Support: https://agentpark.si/support.
