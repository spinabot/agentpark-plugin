# Agent Park for Codex, with hooks

Agent Park keeps your workspace's memory: the decisions, conventions, project facts and preferences you and your team
choose to keep. This is Agent Park's Codex plugin with its hooks: for each prompt you type, Codex gets what your memory
holds for it, and Agent Park's memory tools are there when Codex needs them. It is the same plugin, with the same hooks,
that Agent Park's own install line puts in Codex; this repository is where Codex's plugin directory finds it.

The version in the Plugins directory (ChatGPT and Codex), [../openai/](../openai/), brings the memory tools and skills
only: that directory does not take lifecycle hooks.

## Install

You need Codex 0.156.1 or later, Node.js 20.3 or later on this computer, and an Agent Park account
(https://agentpark.si).

1. Add this repository to Codex and install Agent Park from it. In a terminal:

   ```
   codex plugin marketplace add spinabot/agentpark-plugin
   codex plugin add agentpark@agentpark
   ```

   In the Codex app you can instead add `spinabot/agentpark-plugin` as a marketplace and install Agent Park from its
   plugins.
2. Start a new Codex chat and trust Agent Park's hooks when Codex asks (in a terminal: `/hooks`; in the app: Review hooks
   where you type, or Settings > Hooks). Codex runs no plugin hook you have not trusted, and shows each hook's command
   first.
3. Your browser then opens on agentpark.si so you can approve this computer. Only ever sign in on agentpark.si. Once you
   approve it, your memory joins from your next prompt. If you do not approve it then, the setup tries again only at the
   start of a later chat (six hours on at the soonest), never in the middle of work; `$agentpark:sign-in` starts it at once.
   Where no browser can open (over SSH, in a container or a cloud session), Agent Park promises no browser window: it says
   the one step instead, to run its install line in a terminal there, which shows an address and a code to approve from any
   device.

Codex runs hooks by default from version 0.124: nothing needs turning on, unless you turned hooks off yourself with
`[features] hooks = false` in Codex's `config.toml`.

Updates: Codex updates this folder from this repository by itself, and Agent Park's runtime updates beside it in
`~/.agentpark/runtime/`, so the folder whose hooks you trusted stays the same and Codex keeps your trust. When Agent Park
changes any file in this folder (its hooks, its launcher or its first-start step), Codex asks you to trust its hooks once
more.

Agent Park's install line, `curl -fsSL https://app.agentpark.si/connect.sh | sh -s -- --client codex` (on Windows,
`$env:AGENTPARK_CONNECT_ARGS = "--client codex"; irm https://app.agentpark.si/connect.ps1 | iex`), gives the same plugin
and also offers the trust step in your terminal. Both install it as `agentpark@agentpark`: keep one Agent Park plugin in
Codex. On a computer with this plugin, that line keeps it as Codex installed it and only signs in and updates the runtime
beside it; it also keeps three lines on when to use Agent Park's memory tools in Codex's own `AGENTS.md`, between two
marks of its own (the first start does not).

## Commands

In Codex: `$agentpark:sign-in`, `$agentpark:status` and `$agentpark:sign-out`.

## What it runs, sends and stores

### Runs

Two files in this folder, plain JavaScript started by `node`: `runtime/agentpark-launch.mjs`, which every hook and the
memory server start, and `runtime/agentpark-plugin.mjs`, the first-start step. The launcher runs the newest copy of
Agent Park's runtime on this computer. Until there is one, it runs the first-start step, which downloads Agent Park's
connector from `https://app.agentpark.si/connect.mjs`, checks it against the SHA-256 that
`https://app.agentpark.si/connect.sh` pins (the same check as the install line, both over https), keeps it in
`~/.agentpark/connect/`, and runs its sign-in for Codex. It starts only in a chat you type in: never in `codex exec` or for
a sub-agent, which it tells apart by reading the first line of Codex's own record of the session, and sends nothing from. Once you
approve this computer, the connector downloads Agent Park's runtime, checks it against the SHA-256 Agent Park states, and
keeps it in `~/.agentpark/runtime/<version>/`. That runtime is not in this repository: it is Agent Park's licensed
software, and it is what the hooks and the memory tools run from then on. Your sign-in is kept in
`~/.agentpark/codex-credentials.json`, private to your account on this computer.

### Connects to

`https://app.agentpark.si`, with your own Agent Park sign-in for Codex (listed under Codex in Agent Park, Plugins).

### Sends

1. For each prompt you type: the words of one search of your memory, made from your prompt after keys, tokens, passwords
   and other secrets are removed on your computer (at most 2,000 characters, with a shorter form of your question of at
   most 512). A sub-agent's prompt and a `codex exec` run search nothing and send nothing.
2. At the start of a chat in a repository: the repository's name (owner/name), to find what earlier sessions did there.
3. When a turn ends: the usage figures Codex reports (token counts and the model).
4. Only if you turned session notes on in Agent Park: a short note of what you asked in the session, and in a repository
   the session's work record (the paths of files changed and read, and the commands of checks that passed, secrets
   removed). Once Codex told you so in one line, the record can also hold the names of the functions changed (never their
   code), which check failed first, how long it took and whether the change was undone later. Never a file's contents or
   a command's output.
5. What you ask Codex to save, through Agent Park's memory tools.

### Changes in your session

It adds what your memory holds for a prompt to that prompt, for Codex, marked as Agent Park's, and at the start of a chat
in a repository up to three records of what earlier sessions did there, with what is gone since: for that it looks on your
computer whether the files they name are still there. It lets Agent Park's read-only memory tools run
without an approval prompt, unless your own Codex settings ask first. When a turn ends having said it would change a file
it did not change, it may ask Codex once to go on.

### Never

It never reads or writes Codex's own memories, changes your Codex settings, keeps a copy of your code, or runs a
background service: each hook starts, does its part and ends. The one exception is the first start's setup, which waits
in the background for your approval in the browser and ends once you approve, or once the sign-in's code runs out.

## Licence

Published by Spinabot Inc. so that you can read what it does. It is not open source: the Agent Park Plugin Licence in
[LICENSE](LICENSE) allows you to install and use it, unchanged, with Agent Park, and nothing else.

Agent Park: https://agentpark.si. Privacy Policy: https://agentpark.si/privacy. Terms: https://agentpark.si/terms.
Support: https://agentpark.si/support.
