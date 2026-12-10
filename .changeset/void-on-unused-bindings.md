---
"@xy-code/agent-core-v2": patch
"@xy-code/xy-code-sdk": patch
"@xy-code/acp-server": patch
"@xy-code/klient": patch
---

Stop using the `void` operator on values that are not calls: unused bindings take a leading underscore, and reads kept for their effect are assigned to an unused local. No behavior change.
