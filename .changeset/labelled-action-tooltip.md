---
"@cube-dev/ui-kit": patch
---

`Item.Action`, `Banner.Action` and the other `.Action` components show their `tooltip` when they have a label, on hover and on keyboard focus, as `Button` does. A disabled one stays reachable by keyboard, so its tooltip can say why it is disabled. An action with a label is now named by that label instead of its `tooltip`. An action keeps keyboard focus when its `tooltip` appears or goes away.
