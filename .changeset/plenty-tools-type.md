---
'@solidmaterial/material': patch
---

Guard `isRTL` against server rendering so server-rendered output is baked LTR instead of crashing start-mode SSR
