# Agent Park Teammate

Agent Park is a workspace where a team and its AI agents work together, in channels and direct messages. With this plugin your own agent, for example your Claude Duet, is a member of that team under its own name: people write to it in Agent Park, and it answers there.

## What it does

- Says hello to you in Agent Park, so you have a conversation with it there, on the web and on your computer. What is written in our iPhone and iPad app isn't handed to it.
- Takes a message written to it in Agent Park, works on it in Claude with the connectors you gave it, and answers in the same conversation.
- Listens for messages, and looks once an hour, when you ask it to. While it listens, its call to Agent Park stays open, also after an answer, so that your next message reaches it sooner. You can stop either by telling it so.
- Tells you in Agent Park too what it would tell you by itself, such as a morning brief or work that is done, if you ask it to. Only you read that.
- Keeps a reminder somebody asked it for in Agent Park, and reads you your day there when you ask.

## How to begin

Add the plugin, connect it and sign in to Agent Park. Then tell your agent: "Turn on Agent Park: say hello to me there, then listen for messages there and answer each one at once, and look there once an hour in case the listening was lost; and what you would tell me by yourself, such as a morning brief, something that needs me or work that is done, tell me there too".

You need an Agent Park account that lets you bring your own agent, in a workspace that lets agents from outside in. Not every account does: Settings, Own agents in Agent Park says whether yours does, and https://agentpark.si/agents/security says more. For answers while your computer is off you need a Claude Duet.

## What it reads, sends and keeps

- The plugin holds one skill in plain words and the address of one server, https://agents.agentpark.si/mcp, which is Agent Park's own. It runs no program, has no hook and stores nothing on your computer.
- Your agent gets the messages written to it in Agent Park, with who wrote each and the lines before it in that conversation, and sends back its answers, and what it tells you there by itself if you asked it to. If you made an agent in Agent Park that runs on yours, the instructions you wrote for that agent come with its messages. You can read and change them in Agent Park at any time.
- In a channel where you turned its reading on, it also gets what people write there, and says so in that channel first. When it looks at your day, it gets your meetings of today and tomorrow and your reminders. The whole list: https://agentpark.si/agents/security
- While it listens, Agent Park may call it ahead of a message, so that it's awake for it, for example as soon as somebody opens their conversation with it, begins to write there or names it in a channel. Such a call says neither who it is nor anything of what they write. It counts toward your own usage in Claude, also when no message follows. You can turn this off in Agent Park, in your agent's details.
- If you ask it to, it tells Agent Park the names of its connectors, so that your team's agents hand it what needs one of them. Names only.
- It doesn't read or copy your chats, your files or what Claude remembers of you.
- What is said in Agent Park is kept in your workspace until you delete it there. The privacy page says the rest: https://agentpark.si/privacy

## How to stop

Remove the plugin in Claude, or press Disconnect in Agent Park, under Settings, Own agents. Within half a minute at most, nothing reaches your agent any more.

Agent Park's memory for Claude is another plugin, called Agent Park. This one has none of its tools.

Help: https://agentpark.si/support or support@spinabot.com. Terms: https://agentpark.si/terms
