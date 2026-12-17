---
"@cube-dev/ui-kit": minor
---

`Menu.SubMenuTrigger` takes `closeOnSelect`. Pass `closeOnSelect={false}` to keep a multiple-selection submenu and the menus above it open while the user ticks several items, such as a list of labels; Escape still closes the submenu, and a press outside or Tab closes the menu as it does without the prop. The default stays `true`: pressing an item in a submenu closes it with its parents, in multiple selection too, unlike `MenuTrigger`'s default. This replaces overriding `MenuContext` around the submenu to keep it open.
