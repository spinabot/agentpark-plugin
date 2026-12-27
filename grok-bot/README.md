# Agent Park for Grok Bot

Agent Park keeps your workspace's memory: the decisions, conventions, project facts and preferences you and your team
choose to keep. This package brings that memory into Grok Bot: Agent Park's memory tools (search, open, save, list and
forget) and one skill, `agentpark-memory`, that tells the Bot when to use them.

Grok Bot runs no hooks, so nothing is recalled by itself: the skill asks the Bot to search Agent Park before it answers
about your work, and to save the lasting facts, decisions and preferences you state, by itself, and whatever you ask it to
keep. You can turn saving by itself off in Agent Park (Plugins). Grok Bot's own memory stays on beside it; a plugin cannot
turn it off.

## Install

You need an Agent Park account (https://agentpark.si). Connections in Grok Bot are account-wide: once added, every Bot of
yours has Agent Park.

- **Ask your Bot** (the connection): send it
  `Add the MCP server at https://app.agentpark.si/mcp as a custom connector called "Agent Park" and start its sign-in. When it is connected, tell me which tools it has.`
  Agent Park's Plugins page has a button that opens your Bot with this message typed.
- **Then the skill**: send it
  `Save the skill at https://github.com/spinabot/agentpark-plugin/blob/main/grok-bot/skills/agentpark-memory/SKILL.md as one of your skills, word for word.`
  Without the skill the Bot uses the tools only when you ask it to.
- **The whole package, for a team**: import this repository as a team marketplace
  (`https://github.com/spinabot/agentpark-plugin`); its marketplace files list this folder as the plugin
  `agentpark-grok-bot`. Then add Agent Park for Grok Bot from Connect apps.
- **By hand**: Connect apps, Add a custom connector, name it Agent Park, choose Remote HTTPS, paste
  `https://app.agentpark.si/mcp` as the Server URL, then Add plugin.

## Sign in

When the Bot first uses Agent Park it shows a Connect card: sign in on agentpark.si and choose the workspace. Only ever
sign in on agentpark.si. Agent Park's sign-in page names cursor.com, the service Grok Bot signs in through. If the Bot
says the app is missing, open it in Connect apps and choose Authenticate.

On a Team Bot, don't make Agent Park a shared connector: everyone who talks to that Bot could then use your memory.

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
