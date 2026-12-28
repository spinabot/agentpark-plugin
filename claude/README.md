# Agent Park for Claude

Agent Park keeps your workspace's memory: the decisions, conventions, project facts and preferences you and your team
choose to keep. This plugin brings that memory into Claude, the same memory you use from every other app connected to
Agent Park.

- **In Claude Code, Claude.ai and Cowork**: Agent Park's memory tools and ten skills. Ask Claude what your workspace
  knows about something, save or forget something, hand your work off to your next session or another agent, get a
  standup, a weekly digest or a timeline of a decision, see your figures, or ask how it all works. The
  `agentpark-recall` agent searches memory more deeply when a question needs it.
- **In Claude Code, automatically**: in a repository, the last handoff saved for it and what earlier sessions did
  there (the work records kept while you had session notes on) open the conversation, and the repository's own records
  that match a prompt you type or a file Claude opens are added for Claude, marked as Agent Park's. Notes you may read
  that are about the prompt come too, your own and those your team shares, even when they name no repository; a
  connected repository's code and documents come only when you name them. Agent Park's short working conventions go
  with the first message if you turn them on. A status row above the prompt shows your workspace, your figures and
  what memory is doing, the spinner says when Agent Park is at work, and a dim line under an answer says when memory
  went with it. Secrets are removed on your computer before anything leaves it.

## Connect it

This edition needs Claude Code 2.1.331 or later (run `claude update` first). From 2.1.323 an older Claude Code refuses to
install it from a marketplace; one older than 2.1.323, which does not read a plugin's minimum version, installs it but
runs only its memory tools, skills and commands, never its automatic part.

You need an Agent Park account (https://agentpark.si). After installing the plugin, connect it once: in Claude Code run
`/mcp`, choose `agentpark`, then Authenticate, and sign in on agentpark.si in the browser that opens. In Claude.ai and
Cowork, this plugin's Agent Park connection asks you to connect the first time you use it. It is the only Agent Park listing
you need: the memory tools, the skills, the agent, the commands and Claude Code's automatic memory all come with it. Only
ever sign in on agentpark.si.

Commands in Claude Code:

- `/agentpark:usage`: your figures, as Agent Park measured them.
- `/agentpark:status`: whether Agent Park is connected, which workspace it uses, and whether session notes are on.
- `/agentpark:workspace`: the workspace this connection uses, and how to use another.
- `/agentpark:tour`: the short tour of the status row, again.
- `/agentpark:sign-in`: how to connect.

A plain request to remember something ("remember that I prefer ...") now goes to your Agent Park memory, not Claude's own
memory; name CLAUDE.md or `/memory` in the request to keep it in Claude's own memory instead.

Options (`/config`, this plugin): `ruleset` (working conventions), `file_memory` (memory for files Claude opens),
`status_row`, `spinner`, `answer_line` and `tour`. `ruleset` is off until you turn it on; each of the others is on until you
turn it off.

## What this plugin runs, sends and stores

### Runs

Only the code in this folder, inside Claude Code (`hooks/`, plain JavaScript, every line readable). It starts no
program, opens no browser and reads or writes no file. It keeps two small things in Claude Code's own plugin store (the
day it last showed you Agent Park's daily line, and that you saw the tour), and, while a session runs, short keys for
the notes already added to the conversation, the number of your requests, your first request (secrets removed, 200
characters), the names of files Claude changed or read and the commands of checks that passed.

### Connects to

Only `https://app.agentpark.si/mcp`, through Claude Code's own connection to it (the one you sign in to from `/mcp`).
Agent Park never sees your Claude sign-in, and this plugin never sees your Agent Park sign-in.

### Sends

1. Of each prompt you type in a repository, after the secrets in it (keys, tokens, passwords, private keys) and what you
   marked `<private>` are removed on your computer: its own sentence, at most 512 characters (a short prompt as you typed
   it, of a longer one the paragraph that asks, or its beginning; never a code block), and up to 24 single words of the
   rest, with the repository's name, so Agent Park can find what your memory holds for this repository. Outside a
   repository nothing of a prompt is sent. Prompts that you did not type (a tool's, a background task's, another
   agent's) are never sent.
2. When Claude opens or changes a file in a repository (`file_memory` on): that file's path inside your project (for a
   file outside it, its name alone) and the repository's name, once per file in a conversation. Never its contents.
3. After each turn: numbers only (the turn's token counts and model, and your plan's usage percentages where Claude
   Code knows them), for your figures.
4. At a session's start: this plugin's and Claude Code's versions, your `ruleset` option, and the repository's name
   (owner/name, never a path on your computer), so the last handoff saved for it and what earlier sessions did there
   can open the conversation. With each of these sends, the session's id, so a note is not added twice in one
   conversation (Agent Park keeps only a digest of it).
5. Only if you turned session notes on in Agent Park: at the end of a turn when it changed, at a compaction and when
   the session ends, a short note (the folder's name, your first request with its secrets removed and cut to 200
   characters, how long ago you sent it, how many requests you made, and the names of up to eight files Claude changed).
   Agent Park keeps it in your private memory. With it, at the end of each turn in a repository when it changed, the session's work record, so
   your next session there knows what was done: the same first request and count, the paths inside your project (for a
   file outside it, its name alone) of up to eight files Claude changed and of up to eight it read, the commands
   (secrets removed) of up to three test or build runs that passed, and whether every change was seen (a command that
   could have changed files it does not name marks the record "not verified"). A run's output is read on your computer
   only to tell whether it passed; it never leaves.
6. What you ask Claude to save, through Agent Park's memory tools, and the lasting facts, decisions and preferences you
   state, which Claude saves by itself: in Claude Code only once you turned session notes on, elsewhere unless you turned
   that off in Agent Park (Plugins).

Never a file's contents, a command's output or Claude's answers.

### Changes in your session

It adds the memory Agent Park returns for a prompt or a file (the repository's own records that match it, and
the notes you may read that are about the prompt, your own and those your team shares) to that prompt or that file's
result, for Claude, marked as Agent Park's; the last handoff for the repository and what earlier sessions did there to
the first prompt; and Agent Park's working conventions to the first
message of a conversation, the same text for everyone, only when `ruleset` is on (it is off by default). It draws a
status row, a word beside the spinner and a dim line under answers, which Claude never reads. It keeps the plugin's own
five channel tools (`plugin_start`, `plugin_context`, `plugin_report`, `plugin_note`, `plugin_work`) out of what Claude
is offered:
they are for this code alone.

### Measuring

This plugin holds no conversation out to measure: every conversation gets what Agent Park adds. The figures it shows are
Agent Park's readings of your own usage (token counts and costs), with the memory Agent Park adds shown as a cost and
Claude's own prompt cache beside it, never counted as Agent Park's.

### Never

It never changes your permissions or settings, approves a tool call, reads credentials from your environment, calls a
model on your plan, or sends anything anywhere but `https://app.agentpark.si/mcp`. If the full Agent Park plugin from
agentpark.si is also on, this copy stays quiet.

## More

Privacy: https://agentpark.si/privacy. Security: https://agentpark.si/plugins/security. Support:
https://agentpark.si/support. Terms: https://agentpark.si/terms.

Published by Spinabot Inc. under the Agent Park Plugin Licence (LICENSE): you may install and run this plugin,
unchanged, with Agent Park; you may read its code to check what it does.
