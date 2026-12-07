# Agent Park for Codex, from this repository

Agent Park keeps your workspace's memory: the decisions, conventions, project facts and preferences you and your team
choose to keep. This plugin brings that memory into Codex: Agent Park's memory tools (search, open, save, list and
forget) and eight skills that tell the agent when to use them, including a standup, a weekly digest, the timeline of a
decision and a short guide when you start.

Most people install Agent Park from the Plugins directory in ChatGPT or Codex (search for Agent Park): that is the
package in [../openai/](../openai/). This folder is for installing from this repository instead, for example when your
workspace takes plugins from GitHub.

## Install

You need an Agent Park account (https://agentpark.si).

```
codex plugin marketplace add spinabot/agentpark-plugin
codex plugin add agentpark@agentpark-plugin
```

Start a new Codex session to use it.

## Sign in

The first time Codex uses Agent Park, it asks you to sign in: do it on agentpark.si and choose the workspace. Only ever
sign in on agentpark.si.

## What it runs, sends and stores

- **Runs**: nothing on your computer. This package holds settings and instructions only: no program, no script, no hook.
- **Connects to**: one address, `https://app.agentpark.si/mcp`, through your app's own connection. You sign in on
  agentpark.si and the app keeps the sign-in; this package holds no password, key or token.
- **Sends**: only what each request needs: the words of a search, the id of an item to open or forget, and the text you
  ask it to save. Never the rest of your conversation or your files.
- **Stores**: what you ask it to save, private to you in your Agent Park workspace until you forget it. It refuses to save
  passwords, keys and other secrets it recognises.

If you installed Agent Park's coding plugin from agentpark.si, it already brings these tools: keep one of the two.

## Licence

MIT, in [LICENSE](LICENSE). The licence covers these files; it gives no right to the Agent Park or Spinabot names or
logos.

Agent Park: https://agentpark.si. Privacy Policy: https://agentpark.si/privacy. Terms: https://agentpark.si/terms.
Support: https://agentpark.si/support.
