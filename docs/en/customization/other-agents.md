# Working with Other Agents

XY Code CLI and the XY Code desktop app include a built-in **XY Code Agent Protocol (KAP)** local server, allowing other AI agents — such as Claude Code, Codex, and Cursor — to interact directly with your local XY Code: handing off sessions in either direction, organizing session history across workspaces, or assembling an Agent Team for multi-round plan discussions.

## Choosing an integration method

| What you want to do | Protocol & usage | Characteristics |
| --- | --- | --- |
| Run one-shot tasks such as benchmarks or fire-and-collect prompts | `xycode -p` — see [Print mode](../reference/xycode-command.md#print-mode) | Executes a single unattended prompt and exits once finished. |
| Embed XY Code into another client such as an IDE or custom client | ACP via `xycode acp` — see [XY Code ACP](../reference/xycode-acp.md) | Connects to ACP-capable editors (Zed, JetBrains, etc.), bound to the host window with editor-delegated file and terminal operations. |
| Collaborate across agents or manage sessions | XY Code Agent Protocol (this guide) | Connects to your local XY Code for richer multi-turn workflows: bidirectional session handoff, cross-workspace session cleanup, and Agent-to-Agent discussions. |

## Prerequisites

- **Version requirements**: XY Code CLI >= v2.7.0; XY Code Desktop >= v1.4.0;
- **Logged in or model configured**: Complete login (`xycode login`) or configure a model provider beforehand — see [Getting Started](../guides/getting-started.md).

## Usage scenarios

Tell your agent what you want in plain language.

You can install the `use-xy-code` Skill:

Install via CLI:

```sh
npx skills add https://code.xycode.ai/xy-code/skills/use-xy-code.md -g
```

Install via your agent:

> Read `https://code.xycode.ai/xy-code/skills/use-xy-code.md` and save it as a local `use-xy-code` skill.

### Example 1: Session Handoff

Hand off to XY Code:

> Organize our current goal, modified files, and next steps into a HandOff brief, hand it off to a new session in my local XY Code to continue, and give me the Session ID.

Pick up from XY Code:

> Read the session about `[topic or session ID]` in my local XY Code, understand its current progress and blockers, and wait for my next instructions.

### Example 2: Organize local session history

Review recent sessions across workspaces, replace vague titles, and batch-archive completed sessions:

> Organize my local XY Code session history across workspaces: rename vague titles with clear ones, archive completed sessions, and summarize the work still in progress.

### Example 3: Assemble an Agent Team to discuss a plan

A minimal example — combine and adapt freely for your workflow:

> Use the `use-xy-code` skill to discuss this plan with XY Code K3.1 Pro for up to 5 rounds, then bring me the conclusion.

## Related docs

- [Print mode](../reference/xycode-command.md#print-mode) — one-shot runs, structured JSONL output, and exit codes
- [Using in IDEs](./ides.md) — connect Zed and JetBrains IDEs via `xycode acp`
