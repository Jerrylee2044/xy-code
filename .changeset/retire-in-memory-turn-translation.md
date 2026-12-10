---
'@xy-code/agent-core-v2': patch
'@xy-code/kap-server': patch
'@xy-code/klient': patch
'@xy-code/xy-code-sdk': patch
'@xy-code/xy-code-product': patch
---

Project legacy SDK and client turn, step, and streaming events from core loop events at the client boundary, retire in-memory turn event translation in the engine, and keep live agent running state accurate when subscribing mid-turn.
