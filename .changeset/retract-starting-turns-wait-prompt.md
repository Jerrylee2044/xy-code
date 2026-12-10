---
'@xy-code/core': patch
'@xy-code/agent-core-v2': patch
'@xy-code/kap-server': patch
---

Retract unannounced turns cancelled in the starting window without emitting turn.ended or consuming a turn id, and replace per-prompt promise bookkeeping with event-derived waitPrompt modes.
