# Agent Park for Google Antigravity

Agent Park keeps your workspace's memory: the decisions, conventions, project facts and preferences you and your team
choose to keep. This plugin brings that memory into Antigravity: Agent Park's memory tools (search, open, save, list and
forget) and eight skills that tell the agent when to use them, including a standup, a weekly digest and the timeline of a
decision.

## Install

You need an Agent Park account (https://agentpark.si).

- **From a copy of this repository**: `agy plugin install ./antigravity`, then `agy plugin list` to see it enabled.
- **The connection alone**: add this entry to `~/.gemini/config/mcp_config.json`:

  ```json
  { "mcpServers": { "agentpark": { "serverUrl": "https://app.agentpark.si/mcp" } } }
  ```

## Sign in

Antigravity asks you to sign in the first time it uses Agent Park (or from its MCP servers list in the agent settings):
do it on agentpark.si and choose the workspace. Only ever sign in on agentpark.si.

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

MIT, in [LICENSE](LICENSE). The licence covers these files; it gives no right to the Agent Park or Spinabot names or
logos.

Agent Park: https://agentpark.si. Privacy Policy: https://agentpark.si/privacy. Terms: https://agentpark.si/terms.
Support: https://agentpark.si/support.
