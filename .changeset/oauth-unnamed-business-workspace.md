---
"@moonshot-ai/xy-code-oauth": patch
"@moonshot-ai/agent-core-v2": patch
"@moonshot-ai/kap-server": patch
"@moonshot-ai/xy-code": patch
"xy-code-app": patch
"xy-code": patch
---

Accept empty business workspace names from the OAuth workspaces endpoint instead of failing with a malformed-response or schema validation error, and display unnamed business workspaces as "Not set" ("未设置" in Chinese) across the CLI, Desktop, Web, and VS Code workspace menus.
