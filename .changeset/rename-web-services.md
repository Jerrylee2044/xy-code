---
"@xy-code/agent-core-v2": minor
"@xy-code/xy-code-oauth": minor
"@xy-code/xy-code-sdk": minor
"@xy-code/core": minor
"@xy-code/xy-code": minor
---

Rename the web service providers and configuration from vendor-specific names: `[services.web_search]` and `[services.web_fetch]` replace the previous keys, the provider classes are now `WebSearchApiProvider` and `RemoteFetchURLProvider`, and the built-in API-key platforms are gone. The `xycode` provider type now defaults to DeepSeek's OpenAI-compatible endpoint, and the CLI no longer offers the removed platform selection.
