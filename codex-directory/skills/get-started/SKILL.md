---
name: get-started
description: Use right after Agent Park is installed, or when the person asks how to start with Agent Park or what it can do for them in ChatGPT or Codex.
---

# Get started with Agent Park

Agent Park keeps the person's workspace memory: the decisions, conventions, project facts and preferences they and their
team choose to keep, the same memory in every app they connect to Agent Park.

1. Call `whoami`. If it answers, say in one line which workspace this connection uses and whether it may save. If the
   connection is not set up, say that Agent Park asks them to sign in on agentpark.si when they first use it, and that
   they should only ever sign in on agentpark.si.
2. Say in three short lines what they can ask for: what their memory holds about something; to remember or forget
   something; a standup, a weekly digest or the timeline of a decision.
3. Say what it reads and keeps: only what each request needs (the words of a search, an item's id, the text of a save);
   never the rest of the conversation or their files. Say that you save the lasting facts, decisions and preferences they
   state by yourself, and what they ask you to keep, and that they can turn the first off in Agent Park, under Plugins.
   Their saves stay private to them until they forget them.
4. Offer one example the person can try now, such as "What did we decide about release branches?".
5. Only where your commands run on the person's own computer, in Codex or in ChatGPT's Work mode in the ChatGPT desktop app:
   add one line saying that there Agent Park can also bring their memory to each prompt by itself, which this version from
   the Plugins directory cannot do because the directory does not carry lifecycle hooks. Agent Park's edition with hooks
   needs Node.js 20.3 or later on their computer and installs from Agent Park's public repository with one command in a
   terminal:
   `codex plugin marketplace add spinabot/agentpark-plugin && codex plugin add agentpark@agentpark`; in the ChatGPT or
   Codex desktop app they can instead add `spinabot/agentpark-plugin` as a plugin marketplace and install Agent Park from
   it. After it, they start a new chat, trust Agent Park's hooks when the app asks, and approve the sign-in on
   agentpark.si. That edition brings these memory tools too, so they keep one of the two. Never on chatgpt.com, in the
   ChatGPT mobile app, or wherever your commands do not run on their computer (a cloud workspace, or no terminal at all):
   there leave this step out. Never run the command for them.

Run nothing else, and save nothing during setup.
