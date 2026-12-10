---
"@xy-code/agent-core-v2": patch
"@xy-code/kap-server": patch
---

Pass custom validation messages to zod through the `error` option instead of the deprecated `message` option. The reported messages are unchanged.
