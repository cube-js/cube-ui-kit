---
"@cube-dev/ui-kit": minor
---

`Tabs` with many tabs are easier to navigate. The tab picker's button shows a list icon instead of `⋮`, which read as "more actions", and is named "All tabs" in a tooltip and for screen readers. Its accessible name was "Select tab": update tests that find the button by that name, and replace a `tabs.selectTab` translation override with `tabs.allTabs`. The scroll arrows show their names in tooltips, and their labels are now translated, as is the tab list's default name, "Tabs". A vertical mouse wheel over a horizontal strip that overflows scrolls the tabs sideways; the wheel goes on to the page when the strip can't move further that way.
