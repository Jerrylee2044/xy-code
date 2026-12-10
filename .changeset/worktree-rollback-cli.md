---
"@xy-code/xy-code": patch
---

Fix `xycode -w` leaving a stale git worktree entry behind when creating the worktree fails, which made the same name unavailable afterwards.
