# Agent Park plugins

The official Agent Park plugins: your Agent Park workspace's memory in the AI apps you use, and, in `teammate/`, your own
agent as a member of your team's workspace. Each folder is one app's package. Every memory package but one connects to one
address only, `https://app.agentpark.si/mcp`, through the app's own connection, and holds no password or token of its own.
The exception is `codex/`, Agent Park's Codex plugin with its hooks: it signs in to `https://app.agentpark.si` with its own
Agent Park sign-in, as its README says. In `codex/` too, once you turned session notes on, the assistant saves the lasting
decisions, rules and preferences you state by itself. `teammate/` connects to `https://agents.agentpark.si/mcp` and has none
of the memory's tools. You need an Agent Park account (https://agentpark.si).

| App | Package | Install |
|---|---|---|
| Claude Code, Claude.ai and Cowork | [claude/](claude/) | Claude's plugin directory (search for Agent Park), or `/plugin` in Claude Code |
| ChatGPT and Codex | [openai/](openai/) | version 1.2.0, listed in the Plugins directory in ChatGPT or Codex (search for Agent Park) |
| Codex, and ChatGPT's Work mode in the desktop app, with hooks | [codex/](codex/) | `codex plugin marketplace add spinabot/agentpark-plugin`, then `codex plugin add agentpark@agentpark` (or, in the desktop app, add `spinabot/agentpark-plugin` as a plugin marketplace), then trust its hooks; needs Node.js 20.3 or later |
| ChatGPT and Codex, next directory version | [codex-directory/](codex-directory/) | version 1.2.2, the next version for the Plugins directory (ChatGPT and Codex), for the directory's review; the version listed today is 1.2.0, in [openai/](openai/) |
| Cursor | [cursor/](cursor/) | [cursor/README.md](cursor/README.md) |
| Grok Bot | [grok-bot/](grok-bot/) | [grok-bot/README.md](grok-bot/README.md): ask your Bot to add the connection, then to save the skill |
| Kiro | [kiro/](kiro/) | Powers, Add Custom Power, Import power from a repository URL: `https://github.com/spinabot/agentpark-plugin/tree/main/kiro` |
| VS Code and GitHub Copilot | [copilot/](copilot/) | `copilot plugin install spinabot/agentpark-plugin:copilot` |
| Devin Desktop (formerly Windsurf) | [devin/](devin/) | `devin plugins install spinabot/agentpark-plugin#devin` |
| Google Antigravity | [antigravity/](antigravity/) | [antigravity/README.md](antigravity/README.md) |
| Gemini CLI and Qwen Code | its own repository | `gemini extensions install https://github.com/spinabot/agentpark-gemini` |
| Claude, for your own agent (a Claude Duet) | [teammate/](teammate/) | Agent Park Teammate, version 1.0.0, for the directory's review: people write to your agent in Agent Park, and it answers there; see [teammate/README.md](teammate/README.md) |
| OpenCode, Cline, Kilo Code, Goose, Warp | [skills/](skills/) | [skills/README.md](skills/README.md): the skills and the connection |

## Apps that take the connection alone

- **Zed**: in settings, `"context_servers": { "agentpark": { "url": "https://app.agentpark.si/mcp" } }`; Zed asks you to
  sign in.
- **JetBrains AI Assistant**: Settings, Tools, AI Assistant, Model Context Protocol (MCP):
  `{ "mcpServers": { "agentpark": { "url": "https://app.agentpark.si/mcp" } } }`. Junie: the same entry in
  `~/.junie/mcp/mcp.json`, then Authorize.
- **Grok Build**: `grok mcp add --transport http agentpark https://app.agentpark.si/mcp`.
- **Hermes**: in `~/.hermes/config.yaml`, `mcp_servers`, `agentpark`, with `url: "https://app.agentpark.si/mcp"` and
  `auth: oauth`.
- **OpenClaw**: `openclaw mcp set agentpark '{"url":"https://app.agentpark.si/mcp","transport":"streamable-http","auth":"oauth"}'`,
  then `openclaw mcp login agentpark`.

Added this repository to Codex before, as `agentpark@agentpark-plugin`? Remove that copy first with
`codex plugin remove agentpark@agentpark-plugin` and `codex plugin marketplace remove agentpark-plugin`, then install as the
table says: the Codex marketplace here is now named `agentpark`.

Each app asks you to sign in on agentpark.si the first time it uses Agent Park. Only ever sign in on agentpark.si. What
each package runs, sends and stores is written out in its own README.

## Licence

`claude/`, `codex/`, `openai/` and `codex-directory/` are under the Agent Park Plugin Licence in [LICENSE](LICENSE): you
may install and use them, unchanged, with Agent Park, and nothing else. The other folders hold settings and instructions
only and are MIT, as the LICENSE in each of them says; the MIT licence gives no right to the Agent Park or Spinabot names
or logos. Changes here come only from Agent Park's own releases.

The Agent Park name and logo are trademarks of Spinabot Inc and are not licensed under MIT.

Agent Park: https://agentpark.si. Privacy Policy: https://agentpark.si/privacy. Terms: https://agentpark.si/terms.
Support: https://agentpark.si/support.
