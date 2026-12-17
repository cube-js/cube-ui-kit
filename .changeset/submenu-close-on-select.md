---
"@cube-dev/ui-kit": minor
---

`Menu.SubMenuTrigger` takes `closeOnSelect`, as `MenuTrigger` does. Pass `closeOnSelect={false}` to keep a multiple-selection submenu and the menus above it open while the user ticks several items, such as a list of labels; Escape, a press outside and Tab still close them. The default stays `true`: pressing an item in a submenu closes it with its parents. This replaces overriding `MenuContext` around the submenu to keep it open.
