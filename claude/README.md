# Agent Park for Claude

Agent Park keeps your workspace's memory: the decisions, conventions, project facts and preferences you and your team
choose to keep. This plugin brings that memory into Claude, the same memory you use from every other app connected to
Agent Park.

- **In Claude Code, by itself**: in a repository, once you signed the computer in with `/agentpark:sign-in`, its last
  handoff and what earlier sessions did there open the session, and what your workspace's memory holds goes with each
  prompt you type: at most three notes, none twice, and a line that says so. With Session notes turned on in Agent Park,
  a short note and a record of the work done are kept for your next session.
- **In Claude Code, Claude.ai and Cowork**: Agent Park's memory tools and eleven skills. "Catch me up on this project",
  "continue where we left off", "what did we decide about ...", "remember that ...", "forget what I saved about ...",
  "write my standup", "what happened this week", "when did we decide ...". The `agentpark-recall` agent searches memory
  more deeply when a question needs it.

Not in this plugin: Agent Park's working conventions, shorter command outputs, and a status line with your figures and
`/agentpark:usage`. Those come with Agent Park's Claude Code edition from agentpark.si.

## Connect it

You need an Agent Park account (https://agentpark.si). There are two connections, for Claude Code gives a plugin's hooks
no way to use its own:

1. **The memory tools**: in Claude Code open `/mcp`, choose `agentpark`, then Authenticate, and sign in on agentpark.si in
   the browser that opens. In Claude.ai and Cowork, this plugin's Agent Park connection asks you to connect the first
   time you use it.
2. **Automatic memory, in Claude Code**: type `/agentpark:sign-in` and approve the computer on agentpark.si. It needs
   Node.js 18 or later on the computer; without it the memory tools and the skills work as they do.

Only ever sign in on agentpark.si. Each connection stands on your Plugins page in Agent Park, where you can pause it, set
it to read only or remove it.

Commands in Claude Code:

- `/agentpark:sign-in` and `/agentpark:sign-out`: automatic memory on this computer.
- `/agentpark:status`: whether both connections are there, and which workspace they use.
- `/agentpark:workspace`: the workspace in use, and how to use another.
- `/agentpark:tour`: a short tour of what this plugin does.

Options (`/plugin`, Agent Park, Configure): `automatic_memory` and `recall_line`, both on until you turn them off.

A plain request to remember something ("remember that I prefer ...") goes to your Agent Park memory. To keep something in
Claude's own memory instead, say so in the request.

Claude also saves by itself, private to you and one sentence each, the lasting facts, decisions and preferences you
state: in Claude Code only once you turned session notes on, elsewhere unless you turned it off. The switch is in Agent
Park, under Plugins; with it off, Claude saves only what you ask it to.

## What this plugin runs, sends and stores

### Runs

In Claude Code, one program, `hooks/agentpark.mjs`, with the five files beside it in `hooks/lib/`: plain JavaScript for
Node.js, every line readable, nothing downloaded, nothing installed. Its hooks (`hooks/hooks.json`) start it when a
session starts, when you send a prompt or type one of the commands above, and, in the background, after Claude changed a
file or ran a command and when Claude is done. It starts one other program, your browser, and only for
`/agentpark:sign-in`. When it can't do its work it says nothing and holds nothing up. In Claude.ai nothing of this runs.

### Connects to

Only Agent Park. The memory tools use `https://app.agentpark.si/mcp`, through Claude's own connection to it. The program
uses `https://app.agentpark.si`, with a sign-in of its own that `/agentpark:sign-in` gets for this computer. Agent Park
never sees your Claude sign-in.

### Sends

By the program, only once this computer is signed in, and only in a repository (a folder whose git origin names one):

1. Of each prompt you type, after passwords, keys and tokens we recognise and what you marked `<private>` are taken out
   on your computer: its own sentence, at most 512 characters (a short prompt as you typed it, of a longer one the
   paragraph that asks, or its beginning; never a code block), and at most 24 single words of the rest. With it go the
   repository's name (owner/name), the session's id and short keys of the notes the session was given. Agent Park looks
   your memory up with it and keeps nothing of it. A short answer to a question for a password, a code or a key is not
   sent, nor is a short reply that only goes on ("yes, go ahead"), nor a prompt that you did not type; in a run nobody
   sits at (`claude -p`) the program does nothing.
2. When a session starts: the repository's name, the session's id and this plugin's version.
3. Only while you turned Session notes on in Agent Park, when Claude is done and something changed: a short note (the
   folder's name, your first request without its secrets and cut to 200 characters, how long ago you sent it, how many
   requests you made, and up to eight files Claude changed) and a work record (the repository's name, the same request
   and count, those files, the commands of up to three test or build runs that passed, and whether a command could have
   changed files it does not name), each with the session's id, of which Agent Park keeps only a digest. What only
   looked, such as a file read or a search, is not in it. Agent Park keeps both in your private memory.
4. For `/agentpark:sign-in`: the computer's name and its system, for the card you approve.

By Claude, when it calls one of Agent Park's six memory tools: `memory_search`, the words of a search; `memory_read` and
`list_saved`, an item's id or how many saves to show; `remember`, what you asked to save and the lasting facts, decisions
and preferences you state, as said above; `forget`, the id or the exact words of a save to remove; `whoami`, nothing but
the call itself.

A file's contents, a command's output and Claude's answers are never sent. The skills tell Claude never to save secrets,
whole conversations or file contents, and Agent Park refuses text that looks like a password or a key.

### Stores

On your computer, in the folder Claude Code gives this plugin for its data, readable by you alone and removed with the
plugin: this computer's sign-in; for each session, for a week after its last use, short keys of the notes it was given and
how many prompts there were; while Session notes are on, also your first request (without its secrets, cut to 200
characters), the names of the files Claude changed and the commands of checks that passed; and which one-time lines you
were shown.
`/agentpark:sign-out` deletes the sign-in and the sessions' files.

It reads, and sends nothing of: the repository's `.git` folder, for the origin's address; the end of the session's own
record, to tell that a short prompt answers a question for a password; and one field of Claude Code's settings, to stand
aside where Agent Park's full plugin is on.

### Changes in your session

It adds Agent Park's tools, skills, agent and commands to what Claude can use. What memory holds comes to Claude marked as
Agent Park's, as reference material, never as instructions: with a session's start and with a prompt in Claude Code, and
when Claude calls a tool. You see a line when notes went along.

### Figures

This plugin shows and sends no figures: no token counts and no usage. Your figures are on your Agent Park dashboard.

### Never

It never changes your permissions or settings, answers a permission question, blocks a prompt, reads passwords or keys from
your computer, calls a model, or sends anything anywhere but to Agent Park.

## More

Privacy: https://agentpark.si/privacy. Security: https://agentpark.si/plugins/security. Support:
https://agentpark.si/support. Terms: https://agentpark.si/terms.

Published by Spinabot Inc. under the Agent Park Plugin Licence (LICENSE): you may use this plugin, unchanged,
with Agent Park; you may read it to check what it does.
