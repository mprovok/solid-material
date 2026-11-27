---
'@solidmaterial/material': patch
---

Adopt typescale styles while MaterialTheme is mounted instead of on module import, fix the adoptedStyleSheets cleanup to remove only its own sheets, and document that MaterialTheme must be rendered exactly once
