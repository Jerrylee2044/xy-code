---
'@xy-code/agent-core-v2': patch
'@xy-code/kap-server': patch
---

Anchor wire step records to logical core step.started events, stop writing synthetic error step closures for retried LLM attempts, and keep reminder messages ordered before assistant content when replaying a step.
