---
'@solidmaterial/material': patch
---

Make carousel and spacer drags work in SSR apps with static prerendering by using plain pointer event handlers instead of the client-only listeners from `@solid-primitives/pointer`, which never attach through hydration due to its isServer early return
