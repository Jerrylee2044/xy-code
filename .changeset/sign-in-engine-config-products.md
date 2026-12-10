---
"@moonshot-ai/xy-code": patch
"xy-code": patch
---

Fix signing in, signing out and switching workspaces failing with an invalid config error when config.toml has entries the rest of the app accepts, such as a model without `max_context_size`.
