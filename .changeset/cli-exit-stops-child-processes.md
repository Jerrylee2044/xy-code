---
"@xy-code/xy-code": patch
---

Fix MCP servers and background commands being left running when the CLI, `xycode web` or `xycode acp` exits on a closed terminal, a second Ctrl+C, a crash or a termination signal.
