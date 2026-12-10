---
'@xy-code/agent-core-v2': patch
'@xy-code/kap-server': patch
'@xy-code/xy-code-product': patch
---

Persist loop journal records through the event dispatcher, replay late state and fold subscribers from the in-memory replica in a single batched draft, and remove unused state blob codec and mutable replay branches.
