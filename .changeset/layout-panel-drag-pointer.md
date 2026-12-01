---
'@cube-dev/ui-kit': patch
---

A resizable `Layout.Panel` keeps its edge under the pointer when a drag goes past `minSize` or `maxSize` and comes back: the edge waits at the limit until the pointer returns to it, instead of starting to move as soon as the pointer turns. A drag that ends right after its last move reports its size through `onSizeChange` once, not twice.
