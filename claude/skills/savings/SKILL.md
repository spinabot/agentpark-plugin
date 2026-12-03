---
name: savings
description: "The person's Agent Park figures: what it saves, whether memory pays for itself, how cost and tokens are counted."
---

# Agent Park figures

## Where the figures are

- In Claude Code: the status row above the prompt shows the figures line, and `/agentpark:usage` shows the full report
  (the person runs it; it needs no model turn).
- Everywhere: the Agent Park dashboard, on the Plugins page.

Give only figures Agent Park reported. Never estimate or invent a saving.

## How Agent Park counts

- **Measured**: cost per conversation with and without Agent Park, from the conversations Agent Park leaves without its
  memory and conventions (about one in ten, while the person takes part in measuring). Until enough conversations are
  measured, the figure reads "measuring".
- **Memory added** is shown as a cost: the notes and conventions Agent Park adds are tokens the model reads.
- **The host's own prompt cache** is shown beside, never inside: Agent Park does not count it as its saving.

The Claude Code plugin holds no conversation out to measure; a measured with-and-without figure comes from Agent Park's
own measurement where it runs, and reads "measuring" until enough conversations are measured.
