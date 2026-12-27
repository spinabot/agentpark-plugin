# Agent Park skills

Agent Park keeps your workspace's memory: the decisions, conventions, project facts and preferences you and your team
choose to keep. These eight skills tell an AI app's agent when to use Agent Park's memory tools: search, save, forget, a
standup, a weekly digest, the timeline of a decision, which workspace you are using, and a short guide to start. They
need the Agent Park connection in the same app (below).

## Install the skills

Each skill is a folder with a `SKILL.md`; copy the `agentpark-*` folders where your app reads skills:

- OpenCode: `~/.config/opencode/skills/` (it also reads `~/.agents/skills/`)
- Cline: `~/.cline/skills/`
- Kilo Code, Goose and Warp: `~/.agents/skills/`
- Apps that install skills from a repository: `npx skills add https://github.com/spinabot/agentpark-plugin/tree/main/skills`

## Add the connection

- OpenCode: `opencode mcp add agentpark --url https://app.agentpark.si/mcp` (outside a project, it adds it for every
  project), then `opencode mcp auth agentpark`.
- Cline: MCP Servers, Remote Servers, name `agentpark`, address `https://app.agentpark.si/mcp`, Streamable HTTP; or
  `cline mcp install agentpark --transport http https://app.agentpark.si/mcp`.
- Kilo Code: `kilo mcp add` with the address above, then `kilo mcp auth agentpark`.
- Goose: in `~/.config/goose/config.yaml`, an extension named `agentpark` with `type: streamable_http` and
  `uri: https://app.agentpark.si/mcp`.
- Warp: Settings, Agents, MCP servers, Add: `{ "agentpark": { "url": "https://app.agentpark.si/mcp" } }`.

Each app asks you to sign in on agentpark.si the first time it uses Agent Park. Only ever sign in on agentpark.si.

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
