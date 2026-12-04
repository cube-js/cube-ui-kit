---
'@cube-dev/ui-kit': minor
---

Shadows are deeper in light and unchanged in dark. Glaze 3.4 measures a shadow's step in lighting tone, on which one step reads alike on the white and the dark surface, so UI Kit's shadow colors were re-fit to keep each dark shadow and give light the same step: `#shadow-sm` (the raised button's `$button-shadow` and `$item-shadow`) goes from α 0.066 to 0.124 on white, `#shadow-md` from 0.132 to 0.189, `#shadow-lg` from 0.196 to 0.212, and the primary button's `#shadow-accent` from 0.099 to 0.179. `#accent-surface-shadow` (`$banner-action-shadow`) follows the primary button's shadow onto the accent fill, which keeps its tone in every scheme, so it deepens in dark too: α 0.071 to 0.146 in light, 0.075 to 0.151 in dark. UI Kit now pins Glaze 3.4 and re-exports its `LIGHTING_EPS`.
