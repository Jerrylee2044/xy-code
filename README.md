# XY Code CLI

[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE) [![Docs](https://img.shields.io/badge/docs-online-blue)](https://jerrylee2044.github.io/xy-code/en/) <br>
[Documentation](https://jerrylee2044.github.io/xy-code/en/) · [Issues](https://github.com/Jerrylee2044/xy-code/issues) · [中文](README.zh-CN.md)

![Demo of using XY Code](./docs/media/intro.gif)

## What is XY Code CLI

XY Code CLI is an AI coding agent that runs in your terminal — it can read and edit code, run shell commands, search files, fetch web pages, and choose the next step based on the feedback it receives. It works out of the box with Moonshot AI’s XYCode models and can also be configured to use other compatible providers.

## Install

Install with the official script. No Node.js required.

- **macOS or Linux**:

```sh
curl -fsSL https://code.xycode.com/xy-code/install.sh | bash
```

- **Windows (PowerShell)**:

```powershell
irm https://code.xycode.com/xy-code/install.ps1 | iex
```

> On Windows, install [Git for Windows](https://gitforwindows.org/) before first launch because XY Code CLI uses the bundled Git Bash as its shell environment. If Git Bash is installed in a custom location, set `XY_CODE_SHELL_PATH` to the absolute path of `bash.exe`.

Then, run it with a new shell session:

```sh
xycode --version
```

For npm install, upgrade, uninstall, see [Getting Started](https://jerrylee2044.github.io/xy-code/en/guides/getting-started).

## Quick Start

Open a project and start the interactive UI:

```sh
cd your-project
xycode
```

On first launch, run `/login` inside XY Code CLI and choose either XY Code OAuth or a Moonshot AI Open Platform API key. After login, try your first task:

```
Take a look at this project and explain its main directories.
```

## Key Features

- **Single-binary distribution.** Install with one command: no Node.js setup, PATH gymnastics, or global module conflicts.
- **Blazing-fast startup.** The TUI is ready in milliseconds, so starting a session never feels heavy.
- **Purpose-built TUI.** A carefully tuned interface, optimized end to end for long, focused agent sessions.
- **Video input.** Drop a screen recording or demo clip into the chat and let the agent watch what is hard to describe in words — turn a reference clip into a LUT, a long video into a short, a screen recording into working code, and more.
- **AI-native MCP configuration.** Add, edit, and authenticate Model Context Protocol servers conversationally with `/mcp-config`, without hand-editing JSON.
- **Rich plugin ecosystem.** Install skills, MCP servers, and data sources from the marketplace or any GitHub repo, with each install's trust level surfaced up front.
- **Subagents for focused, parallel work.** Dispatch built-in `coder`, `explore`, and `plan` subagents in isolated contexts while keeping the main conversation clean.
- **Lifecycle hooks.** Run local commands at key points to gate risky tool calls, audit decisions, trigger desktop notifications, or connect to your own automation.
- **Editor & IDE integration (ACP).** Drive a XY Code CLI session straight from Zed, JetBrains, or any [Agent Client Protocol](https://agentclientprotocol.com/) client with `xycode acp`.

## Use it in your editor (ACP)

XY Code CLI speaks the [Agent Client Protocol](https://agentclientprotocol.com/), so ACP-compatible editors and IDEs (Zed, JetBrains, …) can drive a session over stdio. Log in once, then point your editor at the `xycode acp` subcommand — no extra login needed.

For Zed, add this to `~/.config/zed/settings.json`:

```json
{
  "agent_servers": {
    "XY Code CLI": {
      "type": "custom",
      "command": "xycode",
      "args": ["acp"],
      "env": {}
    }
  }
}
```

Then open a new conversation in Zed's Agent panel. See [Using in IDEs](https://jerrylee2044.github.io/xy-code/en/customization/ides) for JetBrains setup and troubleshooting, and the [`xycode acp` reference](https://jerrylee2044.github.io/xy-code/en/reference/xycode-acp) for the full capability matrix.

## Docs

- [Getting Started](https://jerrylee2044.github.io/xy-code/en/guides/getting-started)
- [Interaction and approvals](https://jerrylee2044.github.io/xy-code/en/guides/interaction)
- [Sessions](https://jerrylee2044.github.io/xy-code/en/guides/sessions)
- [Using in IDEs (ACP)](https://jerrylee2044.github.io/xy-code/en/customization/ides)
- [Configuration](https://jerrylee2044.github.io/xy-code/en/configuration/config-files)
- [Command reference](https://jerrylee2044.github.io/xy-code/en/reference/xycode-command)

## Develop

Requirements: Node.js ≥ 24.16.0, pnpm 10.33.0.

```sh
git clone https://github.com/Jerrylee2044/xy-code.git
cd xy-code
pnpm install
```

```sh
pnpm dev:cli    # run the CLI in dev mode
pnpm test       # run tests
pnpm typecheck  # TypeScript check
pnpm lint       # oxlint
pnpm build      # build all packages
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full contribution guide.

## Community

- [Issues](https://github.com/Jerrylee2044/xy-code/issues)
- For security vulnerabilities, see [SECURITY.md](SECURITY.md).

## Acknowledgements

Our TUI is built on top of [`pi-tui`](https://github.com/earendil-works/pi-mono/tree/main/packages/tui). We thank the authors of `pi-tui` for their valuable work.

## License

Released under the [MIT License](LICENSE).
