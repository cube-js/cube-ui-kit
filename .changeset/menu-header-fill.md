---
'@cube-dev/ui-kit': patch
---

`Menu`'s `headerStyles` and `footerStyles` now pass `tasty/no-protected-restyle` with a container's layout props (`display`, `padding`, `gap`, `flow`, …), the sizing props and `fill`, the same terms as a field's header and footer. A field's header and footer (`ListBox`, `FilterListBox`, `Picker`, `FilterPicker` and `CommandMenu`) also take `fill` now, since they are the same element and draw no fill of their own. A menu title or a card in `header` can take its spacing and fill without a disable comment; the border, radius, text color and preset stay the menu's. `Menu`'s `header` is no longer marked deprecated: it is where a menu's title goes. The header neither names nor describes the menu for assistive technology, so the Menu docs now say how to do both.

A filled header or footer now meets the corners of the box it closes. It used to round to a fixed `1cr`, so the box's background showed at the corners of a `ListBox` (barely in a card or a popover, as in `Picker`, and fully in a `plain` one) and of a `FilterListBox` (also in `FilterPicker`). It now rounds to the box's inner radius. In `FilterListBox`, `FilterPicker` and `CommandMenu`, the search row under a filled header also takes the header's fill, so the title and the search read as one area instead of leaving a bare strip between the header and the list. Without a fill nothing changes.
