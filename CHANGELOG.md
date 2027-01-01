# @cube-dev/ui-kit

## 0.245.2

### Patch Changes

- [#1973](https://github.com/cube-js/cube-ui-kit/pull/1973) [`9bb1164b3`](https://github.com/cube-js/cube-ui-kit/commit/9bb1164b328566c00c303c55aa7b9bc13a52f9f7) Thanks [@tenphi](https://github.com/tenphi)! - A menu opened with `useAnchoredMenu` or `useContextMenu` no longer has an `aria-labelledby` that points at an element that doesn't exist. That reference hid React Aria's development warning about a menu without a name, so the warning "An aria-label or aria-labelledby prop is required for accessibility" can show now. To fix it, pass an `aria-label` or `aria-labelledby` with the menu's props. The context menus of `Tree`, `Tabs`, `ItemTable` and `DataTable` now have names, and so does the `⋮` button of a tab: the `aria-label` in the trigger props you pass, or a translated default. An `aria-label` or `aria-labelledby` in the menu's own props still wins.

  Outside a `MenuTrigger`, the `aria-label` of a `CommandMenu` now names its list of commands too, not only its search field. The list used to say "Command menu".

## 0.245.1

### Patch Changes

- [#1971](https://github.com/cube-js/cube-ui-kit/pull/1971) [`ef40839bc`](https://github.com/cube-js/cube-ui-kit/commit/ef40839bc001c32a43343258559ae23cf9d882a6) Thanks [@tenphi](https://github.com/tenphi)! - `Layout.Panel` without `isResizable` gets its `size` or `defaultSize` back when its Layout has room for it again. It used to stay as narrow as it was once squeezed, even after it was closed and opened. Such a panel no longer calls `onSizeChange` or writes to `sizeStorageKey` when it shrinks. Two of them on opposite sides that don't fit together share the room in proportion to their sizes, and a resizable panel opposite one gives way first, down to its `minSize`. The content no longer runs under a panel held at a `minSize` in pixels or percent, such as `"200px"` or `"25%"`.

## 0.245.0

### Minor Changes

- [#1968](https://github.com/cube-js/cube-ui-kit/pull/1968) [`0261a0a72`](https://github.com/cube-js/cube-ui-kit/commit/0261a0a72ea6f92f70e3ed165080d474d9e1feba) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable` can bring a cell into view from code: `apiRef.current.scrollToCell(rowKey, columnKey)` turns to the row's client page, scrolls the cell clear of the sticky header and everything pinned, and resolves to whether it is in view. Focus and the selection stay as they are.

- [#1969](https://github.com/cube-js/cube-ui-kit/pull/1969) [`3fbb5d059`](https://github.com/cube-js/cube-ui-kit/commit/3fbb5d05958b836d931fa3059a4c481f72239639) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` and `DataTable` columns take `colSpan`, which lets a body cell cover several columns while the rest of its row keeps its own cells: a group label over the columns beside it, with the subtotals in theirs. The bottom cell of a card table with one column now follows the frame at both corners.

### Patch Changes

- [#1966](https://github.com/cube-js/cube-ui-kit/pull/1966) [`dfb6ef185`](https://github.com/cube-js/cube-ui-kit/commit/dfb6ef185277386f2bc4180bda3b9f06cddf8b24) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` and `ListBox`, with the pickers built on it, no longer ask for a page of an infinite list again and again when it fails to load. A page that adds no rows while `hasMore` stays on is asked for once, then again when the user scrolls towards the end, or when the rows or `hasMore` change.

- [#1969](https://github.com/cube-js/cube-ui-kit/pull/1969) [`3fbb5d059`](https://github.com/cube-js/cube-ui-kit/commit/3fbb5d05958b836d931fa3059a4c481f72239639) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable` no longer asks `isFullWidthRow` and `isMergedWithPrevious` about every row of the page on each arrow key, range step and resize: only when the rows, the columns or the predicate change.

- [#1970](https://github.com/cube-js/cube-ui-kit/pull/1970) [`03c6e92e9`](https://github.com/cube-js/cube-ui-kit/commit/03c6e92e9db53b517d5cf24ffd1ef85288232f3d) Thanks [@tenphi](https://github.com/tenphi)! - `tabListPadding` of `Tabs` now also sets the start padding of the prefix slot and the end padding of the suffix slot in horizontal `default` and `chip` strips, so a padded strip lines up at both ends. The slots kept `1x` there before, whatever the prop said. Strips without the prop don't change, and `prefixStyles` and `suffixStyles` still win.

## 0.244.2

### Patch Changes

- [#1959](https://github.com/cube-js/cube-ui-kit/pull/1959) [`25505fdf4`](https://github.com/cube-js/cube-ui-kit/commit/25505fdf4ff8a5e019c29c6c8641f89e400115b6) Thanks [@tenphi](https://github.com/tenphi)! - Fixed what happens to a `Dialog`, a picker or another menu opened from a `Menu`, such as from the `footer` of a `Menu.SubMenuTrigger` submenu. A press on the page outside it now acts on it alone and leaves the menus open, so a `Dialog` with `isDismissable={false}` stays. One in a popover also stays open when the mouse leaves the submenu. As before, opening another popover or pressing inside an `<iframe>` closes them all, and a submenu closes when the mouse is no longer over it, for example after a press on the backdrop of a modal `Dialog`.

- [#1961](https://github.com/cube-js/cube-ui-kit/pull/1961) [`9f2c5da01`](https://github.com/cube-js/cube-ui-kit/commit/9f2c5da01651d852376c8cd7fcfb79e994f3966a) Thanks [@tenphi](https://github.com/tenphi)! - The published lint config lets `Content`, `Header`, `Footer`, `Panel`, `Layout`, `GridLayout` and `Layout`'s sections, such as `Layout.Content`, keep `fade`, which masks the edges of your scrolling content, so `tasty/no-protected-restyle` no longer reports it there. On `Layout.Container` and `Layout.Center`, set it in root `styles`, since the root is what scrolls.

- [#1961](https://github.com/cube-js/cube-ui-kit/pull/1961) [`9f2c5da01`](https://github.com/cube-js/cube-ui-kit/commit/9f2c5da01651d852376c8cd7fcfb79e994f3966a) Thanks [@tenphi](https://github.com/tenphi)! - The published lint config treats each `GridLayout` sub-component like the same one on `Layout`. `tasty/no-protected-restyle` now also reports a `fill` or `border` on `GridLayout.Panel` and `GridLayout.PanelHeader`, and a `border` on its sections, such as `GridLayout.Header`.

- [#1964](https://github.com/cube-js/cube-ui-kit/pull/1964) [`d62e3087d`](https://github.com/cube-js/cube-ui-kit/commit/d62e3087d7b8d36db16cbbce50f0f41d905042bf) Thanks [@tenphi](https://github.com/tenphi)! - Fixed a `useContextMenu` menu shown as a tray (`mobileType: 'tray'`), which closed by itself when the page behind it scrolled, for example because a list there reloaded with fewer rows. A tray doesn't stand beside its target, so it now stays open on a scroll.

## 0.244.1

### Patch Changes

- [#1958](https://github.com/cube-js/cube-ui-kit/pull/1958) [`678dad325`](https://github.com/cube-js/cube-ui-kit/commit/678dad32597b8f4e5c71e7a39ee3c45b5afc3359) Thanks [@tenphi](https://github.com/tenphi)! - Fix focus and presses around a `Menu.SubMenuTrigger`. A submenu that closes while it holds focus, because the mouse left it or a Button in its header or footer was pressed, gives focus back to the item that opened it, so Escape, Tab and the arrow keys go on from there. A mouse press on a Button in a submenu's header or footer closes only that submenu, as Enter does, instead of every open menu. A press inside a dialog, menu or list opened from a `Menu`, from a popover `DialogTrigger` or from an option of a `Select` no longer closes the overlay it was opened from.

- [#1957](https://github.com/cube-js/cube-ui-kit/pull/1957) [`1f6c486ac`](https://github.com/cube-js/cube-ui-kit/commit/1f6c486acfcc04e027e2fd418c7ea10797075c15) Thanks [@tenphi](https://github.com/tenphi)! - Fix the keyboard in `Menu` and `CommandMenu`. In a menu that opens as a tray (`mobileType="tray"`), Tab keeps focus inside the tray instead of moving it behind the backdrop, so Escape always closes it. A `Menu.SubMenuTrigger` of a `Menu` in a tray opens its submenu instead of closing the whole tray. In an inline `Menu`, Tab and Shift+Tab from a submenu close the open submenus and move focus to the element after or before the menu.

  In a tray, two things work differently now. The tray holds focus until it closes, so an item's action that focuses an element outside it has to do that as the element mounts or in a `setTimeout`. A Button in the header or footer of a tray that `useContextMenu` or `useAnchoredMenu` opens closes the tray when pressed, as it does in their popovers.

- [#1954](https://github.com/cube-js/cube-ui-kit/pull/1954) [`4b3aa3a4d`](https://github.com/cube-js/cube-ui-kit/commit/4b3aa3a4d2e8943ab29db91ed113c1fef79e3114) Thanks [@tenphi](https://github.com/tenphi)! - **NumberInput**: a number changed and then disabled while the field still has focus, as when a form saves, keeps the new number. It went back to the number from before the edit, in the field and in the form's value.

- [#1954](https://github.com/cube-js/cube-ui-kit/pull/1954) [`4b3aa3a4d`](https://github.com/cube-js/cube-ui-kit/commit/4b3aa3a4d2e8943ab29db91ed113c1fef79e3114) Thanks [@tenphi](https://github.com/tenphi)! - **TextInputMapper**: `className`, `style`, `tokens`, `mods` and `qaVal` now reach its element, as its docs say. Only `qa` did.

- [#1956](https://github.com/cube-js/cube-ui-kit/pull/1956) [`673820dae`](https://github.com/cube-js/cube-ui-kit/commit/673820dae68727da94afebfa6a2ffc88d77d5a7a) Thanks [@tenphi](https://github.com/tenphi)! - In a tree `ItemTable`, or a tree `DataTable` without cell navigation, moving between rows with the keyboard now shows the start of a row taller than the table, not its end. In a tree `ItemTable` with draggable rows, Alt+Enter after a click on a row now starts at the first place it can drop, and on a row with a link that doesn't drag, it no longer opens the link.

## 0.244.0

### Minor Changes

- [#1950](https://github.com/cube-js/cube-ui-kit/pull/1950) [`3fd5db84d`](https://github.com/cube-js/cube-ui-kit/commit/3fd5db84dcf826c0b73de31b304bb010579cd9e5) Thanks [@tenphi](https://github.com/tenphi)! - Add `anchor="item"` to `TooltipProvider`, `TooltipTrigger` and the `tooltip` object of badges, actions and other components: a tooltip opened by an element inside an item is placed beside the whole item. It works in list options, menu items, tree rows and `ItemButton`, goes below the item on mobile or when neither side has room, and changes nothing outside an item.

### Patch Changes

- [#1951](https://github.com/cube-js/cube-ui-kit/pull/1951) [`2e5d74d84`](https://github.com/cube-js/cube-ui-kit/commit/2e5d74d84188ed8f1773a2623e75aa2734e27d01) Thanks [@tenphi](https://github.com/tenphi)! - `Item` with `size="inline"` is flush, so it lines up with the header and the plain text of a table: no padding or border inset, an icon slot that fits the icon, with `.5x` before the label, a 24px action button, and room for a description or an avatar. The other sizes, `Badge` and `Tag` look the same.

- [#1951](https://github.com/cube-js/cube-ui-kit/pull/1951) [`2e5d74d84`](https://github.com/cube-js/cube-ui-kit/commit/2e5d74d84188ed8f1773a2623e75aa2734e27d01) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable`: the checkbox column is 32px wide at every size, half of the cell padding on each side of the checkbox. It was up to 52px wide.

## 0.243.2

### Patch Changes

- [#1948](https://github.com/cube-js/cube-ui-kit/pull/1948) [`19222f5b9`](https://github.com/cube-js/cube-ui-kit/commit/19222f5b9fadfaf7b2a4707851fcc8cc81769ff7) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` now drags a flat row by the current text of its row-header column. When only the column's `format` or `getValue` changed, the drop indicators, the dragged text and the Alt+Arrow announcement kept the old one.

- [#1945](https://github.com/cube-js/cube-ui-kit/pull/1945) [`81156eb57`](https://github.com/cube-js/cube-ui-kit/commit/81156eb5792fbb69960ee70f29f45101a9673627) Thanks [@tenphi](https://github.com/tenphi)! - An item's tooltip opens again when the pointer comes back to the item from a badge inside it that has a tooltip of its own.

- [#1945](https://github.com/cube-js/cube-ui-kit/pull/1945) [`81156eb57`](https://github.com/cube-js/cube-ui-kit/commit/81156eb5792fbb69960ee70f29f45101a9673627) Thanks [@tenphi](https://github.com/tenphi)! - The tooltip of a `Menu.Item` or a list option stays on the screen: it opens below its item on mobile, or when neither side has room. A `placement` you pass still wins.

- [#1945](https://github.com/cube-js/cube-ui-kit/pull/1945) [`81156eb57`](https://github.com/cube-js/cube-ui-kit/commit/81156eb5792fbb69960ee70f29f45101a9673627) Thanks [@tenphi](https://github.com/tenphi)! - A tooltip opened by a tap closes any other open one, and closes when another opens on hover or focus, so an item's tooltip and its badge's no longer show together.

- [#1945](https://github.com/cube-js/cube-ui-kit/pull/1945) [`81156eb57`](https://github.com/cube-js/cube-ui-kit/commit/81156eb5792fbb69960ee70f29f45101a9673627) Thanks [@tenphi](https://github.com/tenphi)! - A `TextItem` with a tooltip calls your own pointer, focus and key handlers too, and keeps your `aria-describedby`, instead of dropping them.

- [#1945](https://github.com/cube-js/cube-ui-kit/pull/1945) [`81156eb57`](https://github.com/cube-js/cube-ui-kit/commit/81156eb5792fbb69960ee70f29f45101a9673627) Thanks [@tenphi](https://github.com/tenphi)! - The tooltip of an item that takes focus as its `Menu`, submenu or `Select` opens now keeps its gap to the item, instead of covering its edge.

## 0.243.1

### Patch Changes

- [#1941](https://github.com/cube-js/cube-ui-kit/pull/1941) [`27fbcae2b`](https://github.com/cube-js/cube-ui-kit/commit/27fbcae2bfe47015978d8e2dca9b8aac38ba689a) Thanks [@tenphi](https://github.com/tenphi)! - A screen reader now hears where an item went when `Alt` and an arrow key move it in `Tabs`, `ListBox`, `ItemTable` or `DataTable`: "Moved Alpha after Beta". A reorderable tab is described by those keys, instead of by `Enter`, which selects a tab and never dragged it. An icon-only tab goes by its `aria-label` there and in the tab picker's search, not by its key.

- [#1942](https://github.com/cube-js/cube-ui-kit/pull/1942) [`94b959e3b`](https://github.com/cube-js/cube-ui-kit/commit/94b959e3b4cf66cd2148a5919bb6e75f84d00b0e) Thanks [@tenphi](https://github.com/tenphi)! - Fix `FilterListBox` with `defaultSelectedKey` or `defaultSelectedKeys`: the list now opens on the selected option, so Enter acts on it and not on the first one, and with `allowsCustomValue` a selected custom value is listed, before the other options. In `FilterListBox` and `FilterPicker` with `allowsCustomValue`, Select All no longer adds an option called "all", and the custom values listed in the open list stay in it.

- [#1941](https://github.com/cube-js/cube-ui-kit/pull/1941) [`27fbcae2b`](https://github.com/cube-js/cube-ui-kit/commit/27fbcae2bfe47015978d8e2dca9b8aac38ba689a) Thanks [@tenphi](https://github.com/tenphi)! - In Safari, a drag near the edge of a scrolled table, list or tab strip scrolls it over items that take no drop too, so a folder out of view in an `ItemTable` with `dropOnRow` can be reached.

- [#1946](https://github.com/cube-js/cube-ui-kit/pull/1946) [`002c85c39`](https://github.com/cube-js/cube-ui-kit/commit/002c85c3987c773a02bda12e1e9aca786787ed9d) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` and `DataTable` render only the rows that changed, instead of every mounted row on each scroll step, selection, arrow key and drag step. In a list of 500 rows a scroll frame takes about a fifth of the time and a ticked checkbox shows more than three times sooner. A new `columns`, `rowMenu` or other function still renders every row, so keep them at module level or memoized, and give a `render` that reads an outside value new `columns` when that value changes. A changed record needs a new object, not a mutated one.

- [#1947](https://github.com/cube-js/cube-ui-kit/pull/1947) [`05277575e`](https://github.com/cube-js/cube-ui-kit/commit/05277575e379d7dd9a670477978e586cfa18f010) Thanks [@tenphi](https://github.com/tenphi)! - A tree row in `ItemTable` and `DataTable` is named by the tree column it shows now. After a change of `treeColumnKey`, of the column order or of that column's `format` or `getValue`, a screen reader and typing to find a row used the old text until `data` changed. A dragged `ItemTable` tree row carries the same name.

## 0.243.0

### Minor Changes

- [#1937](https://github.com/cube-js/cube-ui-kit/pull/1937) [`5d38283e9`](https://github.com/cube-js/cube-ui-kit/commit/5d38283e942bdb3c58ac8d67df54eeaa4ab5b900) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` gets `isRowDraggable`, which says which rows a drag can pick up. A row it refuses has no grab cursor and no drag hint, and a drag of a selection leaves it behind. It still opens, selects and takes drops. A row in `disabledKeys`, which never dragged, no longer shows the grab cursor either.

### Patch Changes

- [#1937](https://github.com/cube-js/cube-ui-kit/pull/1937) [`5d38283e9`](https://github.com/cube-js/cube-ui-kit/commit/5d38283e942bdb3c58ac8d67df54eeaa4ab5b900) Thanks [@tenphi](https://github.com/tenphi)! - After a mouse click, Alt+Enter on a sortable `DataTable` header or an `ItemTable` row with a link or an action starts the drag at its first drop position, so the arrow keys move it. Outside macOS it started with none.

- [#1936](https://github.com/cube-js/cube-ui-kit/pull/1936) [`52c1c6af6`](https://github.com/cube-js/cube-ui-kit/commit/52c1c6af6de79d16ff0e57767172fdfbfb488a37) Thanks [@tenphi](https://github.com/tenphi)! - After a bulk action of `ItemTable` that opens a dialog, such as a delete confirmation, a keyboard user keeps their place: once the dialog closes and the bulk bar is gone, focus moves to the "Select all" checkbox instead of the page.

- [#1940](https://github.com/cube-js/cube-ui-kit/pull/1940) [`c3e3b7821`](https://github.com/cube-js/cube-ui-kit/commit/c3e3b782110dc19f1c15534a7e3c739ed082b58b) Thanks [@tenphi](https://github.com/tenphi)! - Fix custom values in `FilterListBox` and `FilterPicker` with `allowsCustomValue`. A selected custom value is now the active option when the list opens, so Enter acts on it, as on any selected option, and no longer picks the first option instead. An empty string is not listed as a custom value. An option in a section is no longer listed a second time as a custom value when it is selected or its text is typed.

- [#1937](https://github.com/cube-js/cube-ui-kit/pull/1937) [`5d38283e9`](https://github.com/cube-js/cube-ui-kit/commit/5d38283e942bdb3c58ac8d67df54eeaa4ab5b900) Thanks [@tenphi](https://github.com/tenphi)! - In an `ItemTable` where nothing can take a row, picking it up with the keyboard no longer holds it while no key moves it: the drag ends at once and the arrow keys keep working. A drop target outside the table (`getRowDragData`) counts when it can take focus, as the docs ask: give it a `tabIndex` or make it a button, or it takes only pointer drags.

- [#1939](https://github.com/cube-js/cube-ui-kit/pull/1939) [`d58728a7f`](https://github.com/cube-js/cube-ui-kit/commit/d58728a7fb833d33081c682b742606d0bafd9a1a) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` and `DataTable` keep focus on the row or column that moved after a keyboard reorder, instead of losing it to the page. In a virtualized table, Home, End, Page Up and Page Down in a keyboard drag scroll to the place the row would land.

## 0.242.0

### Minor Changes

- [#1928](https://github.com/cube-js/cube-ui-kit/pull/1928) [`6fd9b30bb`](https://github.com/cube-js/cube-ui-kit/commit/6fd9b30bbea86e2e8571996a81af3cb848c3e99d) Thanks [@tenphi](https://github.com/tenphi)! - A bulk action of `ItemTable` can open a menu over the selected rows: give it `menu`, which returns a `Menu` or a `CommandMenu`, instead of `onAction`. The menu closes on a pick, or stays open while the user ticks several items with `closeOnSelect: false`, and the selection stays either way. When a key press takes the bulk bar away, focus now moves to the "Select all" checkbox instead of the page.

### Patch Changes

- [#1928](https://github.com/cube-js/cube-ui-kit/pull/1928) [`6fd9b30bb`](https://github.com/cube-js/cube-ui-kit/commit/6fd9b30bbea86e2e8571996a81af3cb848c3e99d) Thanks [@tenphi](https://github.com/tenphi)! - Escape in a `CommandMenu` opened as a sub-menu closes it and returns focus to its item, so the next Escape closes the menu above. Before, focus fell to the page and the menu above stayed open.

- [#1935](https://github.com/cube-js/cube-ui-kit/pull/1935) [`edf377dfd`](https://github.com/cube-js/cube-ui-kit/commit/edf377dfdec54dfe01039da1fe6dec5ab5762e45) Thanks [@tenphi](https://github.com/tenphi)! - Dragging with the pointer now works in long and scrolled lists. In a windowed `ItemTable`, `dropOnRow` and `isReorderable` find the row under the pointer. In any flat `ItemTable`, a row whose id equals a column's key takes a drop too. In Safari, a drag in scrolled `Tabs`, `ListBox`, `ItemTable` rows or `DataTable` columns no longer runs the list to its end. In every browser, the drop follows the list when it scrolls under a still pointer.

- [#1932](https://github.com/cube-js/cube-ui-kit/pull/1932) [`632b51ef2`](https://github.com/cube-js/cube-ui-kit/commit/632b51ef25803a07a1a8866d76f29a4f36e82160) Thanks [@tenphi](https://github.com/tenphi)! - In forced colors (Windows High Contrast), a drag now shows the line where the item would land, in `ListBox`, `Tabs`, `ItemTable` rows and `DataTable` columns. The browser painted it in the page's own color.

- [#1933](https://github.com/cube-js/cube-ui-kit/pull/1933) [`9f1cd6e95`](https://github.com/cube-js/cube-ui-kit/commit/9f1cd6e95591ddd824f3c878bcedf29ad2fc26f7) Thanks [@tenphi](https://github.com/tenphi)! - `FilterListBox` and `FilterPicker` with `allowsCustomValue`: the arrow keys and End now reach the typed custom value while other options match, and Enter picks it. With options passed as `items` and a render function, focus jumped back to the first match. The search input also names the option Enter picks (`aria-activedescendant`) after a click, a hover, a change of `disabledKeys` or `isDisabled`, and loading that hides options. `ListBox` gets `onFocusedKeyChange`, called when its focused option changes.

  `FilterListBox` and `FilterPicker` with options passed as `items` and a render function now render no more than with options passed as elements, as you type, move or pick. Every option used to render on each key.

- [#1932](https://github.com/cube-js/cube-ui-kit/pull/1932) [`632b51ef2`](https://github.com/cube-js/cube-ui-kit/commit/632b51ef25803a07a1a8866d76f29a4f36e82160) Thanks [@tenphi](https://github.com/tenphi)! - In a keyboard drag, the row of an `ItemTable`, the column header of a `DataTable` or the `ListBox` option you picked up now looks lifted, with the surface, border and shadow of the chip a pointer drag shows. Rows and headers used to fade as if disabled, and an option showed nothing.

- [#1932](https://github.com/cube-js/cube-ui-kit/pull/1932) [`632b51ef2`](https://github.com/cube-js/cube-ui-kit/commit/632b51ef25803a07a1a8866d76f29a4f36e82160) Thanks [@tenphi](https://github.com/tenphi)! - A keyboard drag of `ItemTable` rows or `DataTable` columns now shows one drop line, where Enter would drop, instead of a line at every position.

- [#1929](https://github.com/cube-js/cube-ui-kit/pull/1929) [`3e88212c7`](https://github.com/cube-js/cube-ui-kit/commit/3e88212c735ff7705ca8ef018872e2e848295f40) Thanks [@tenphi](https://github.com/tenphi)! - An arrow key in a `ListBox` now renders only the two options it changes instead of every option, so focus keeps up with a held key in long lists with sections and in reorderable lists. `Picker`, `ComboBox`, `SearchComboBox`, `FilterListBox` and `FilterPicker` get the same.

- [#1929](https://github.com/cube-js/cube-ui-kit/pull/1929) [`3e88212c7`](https://github.com/cube-js/cube-ui-kit/commit/3e88212c735ff7705ca8ef018872e2e848295f40) Thanks [@tenphi](https://github.com/tenphi)! - A long `ListBox` now scrolls to the focused option when two keys come in quick succession, as End and then Home on a busy page. It could stay at the end, with the focused option out of view.

- [#1934](https://github.com/cube-js/cube-ui-kit/pull/1934) [`56390aa0e`](https://github.com/cube-js/cube-ui-kit/commit/56390aa0e848a96aeac383d4928d87e3a82fafae) Thanks [@tenphi](https://github.com/tenphi)! - A submenu of `Menu.SubMenuTrigger` that a tap or a pen press opened stays open. On a touch screen in Chromium it closed by itself 300 ms after the tap.

- [#1930](https://github.com/cube-js/cube-ui-kit/pull/1930) [`9b0223a09`](https://github.com/cube-js/cube-ui-kit/commit/9b0223a09d292d34ecf3c06b3028279fb3831aa4) Thanks [@tenphi](https://github.com/tenphi)! - In an `ItemTable` with checkboxes whose rows open, have a menu or drag, Tab always lands on a row, also on a second pass or after a click on a lower row. The row's checkbox comes right after it, as its `ItemTable.RowAction` and `⋮` do, and then Tab leaves the table. Space on a focused row selects it and Shift+Space extends the selection, in a tree table too, and the arrow keys stop on every row of a table that selects.

## 0.241.2

### Patch Changes

- [#1926](https://github.com/cube-js/cube-ui-kit/pull/1926) [`dc008fba8`](https://github.com/cube-js/cube-ui-kit/commit/dc008fba8f5a614de2b80b037c9e261a2f8bf308) Thanks [@tenphi](https://github.com/tenphi)! - Dragging a selected row of an `ItemTable` now drags every selected row on the page, with the pointer or the keyboard. `dropOnRow`, `getRowDragData`, the drag preview and `isReorderable` all get the same rows, in the table's order. If your `onDrop` adds the rest of the selection itself, remove that code. `isReorderable` also reorders on a drag when the row keys are numbers.

- [#1925](https://github.com/cube-js/cube-ui-kit/pull/1925) [`ed1c00ce9`](https://github.com/cube-js/cube-ui-kit/commit/ed1c00ce9e9065215085bc831cb2bfbc96417ac0) Thanks [@tenphi](https://github.com/tenphi)! - A `FilterPicker` trigger is now described to screen readers by its value (the selection, the `renderSummary` output or the placeholder) and has `aria-haspopup="dialog"`, as `Picker` does. `triggerDescription` is now part of the accessible description of the `Select`, `Picker` and `FilterPicker` triggers. `Picker` and `FilterPicker` leave out a value that is exactly the trigger's label, so it isn't read twice. Accessible names don't change, but a test that checks a trigger's exact description may need an update.

- [#1927](https://github.com/cube-js/cube-ui-kit/pull/1927) [`e53c212d8`](https://github.com/cube-js/cube-ui-kit/commit/e53c212d889bcfca69cf9a878259a8ee448a0ae4) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` and `DataTable` now keep their empty, no-results and error message in the middle of the visible part when the table is wider than its box, such as on a phone. It used to sit in the middle of the whole table, often off screen.

- [#1922](https://github.com/cube-js/cube-ui-kit/pull/1922) [`add0ffd68`](https://github.com/cube-js/cube-ui-kit/commit/add0ffd68e32d58b485ebd670b39e2392190e6ba) Thanks [@tenphi](https://github.com/tenphi)! - A `Dialog` or `CommandMenu` in a bottom tray no longer runs past the bottom of the screen when it has more content than fits. Both now take the tray's own `90dvh` cap, so the last row and the footer show whole. A `height` you set still replaces the cap.

- [#1926](https://github.com/cube-js/cube-ui-kit/pull/1926) [`dc008fba8`](https://github.com/cube-js/cube-ui-kit/commit/dc008fba8f5a614de2b80b037c9e261a2f8bf308) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable` now windows `dataType: 'number'` columns, as it does text columns, so a wide table of numbers mounts only the cells near the visible part. A number column with `cellStyles` of its own stays mounted.

## 0.241.1

### Patch Changes

- [#1919](https://github.com/cube-js/cube-ui-kit/pull/1919) [`03ed62c7f`](https://github.com/cube-js/cube-ui-kit/commit/03ed62c7f9c06b247ce37d65ed41e60ede62bd8b) Thanks [@tenphi](https://github.com/tenphi)! - `Picker` with no options, and `ListBox` with `autoFocus` and no options, no longer hold keyboard focus: Tab and Shift+Tab reach the controls around the list, such as a button in `footer`. In `ListBox`, `FilterListBox`, `FilterPicker` and `Picker`, a control in `emptyLabel` comes after the list in the Tab order, and screen readers read it as a control.

- [#1920](https://github.com/cube-js/cube-ui-kit/pull/1920) [`dfe4b2754`](https://github.com/cube-js/cube-ui-kit/commit/dfe4b2754968bab9e45feea30f2cf4b48ff89bc1) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` keeps focus on the row a key moved to, such as the last one after End, when a virtualized table's rows are much taller than one line. Arrow keys pressed right after it now count from that row. In a tree table without cell navigation, `DataTable` included, a row reached with End or by typing its name no longer ends partly hidden.

- [#1916](https://github.com/cube-js/cube-ui-kit/pull/1916) [`540d7578f`](https://github.com/cube-js/cube-ui-kit/commit/540d7578ff0b58080bb79a59ce77115df745475d) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable` keeps focus on the cell or tree row a key moved to, such as the last one after Ctrl+End, when a virtualized table's rows are much taller than one line. Focus no longer ends up on the scrolling area.

- [#1921](https://github.com/cube-js/cube-ui-kit/pull/1921) [`f507d3c53`](https://github.com/cube-js/cube-ui-kit/commit/f507d3c53106e5fd61ac13a1332b978c77f21921) Thanks [@tenphi](https://github.com/tenphi)! - In a tree `ItemTable`, and a tree `DataTable` without cell navigation, Page Down and Page Up move one screen of rows instead of going to the last and the first row.

- [#1917](https://github.com/cube-js/cube-ui-kit/pull/1917) [`5dbe89b4e`](https://github.com/cube-js/cube-ui-kit/commit/5dbe89b4ee68fe6ae60a4bdf1eeec8afaf3ae862) Thanks [@tenphi](https://github.com/tenphi)! - In a tree table (`getRowChildren`) whose cells take no focus (an `ItemTable`, or a `DataTable` with `cellSelectionMode="none"` and no `cellMenu`), Tab now stops on the header's controls (select-all, sortable and menu headers, resize handles, an `InfoBadge`), then on a row, then on that row's own checkbox, `RowAction`s, buttons and links. Shift+Tab goes back the same way. The row's `⋮` stays out of the Tab order: Shift+F10 or the Menu key opens it. A click on a sortable header keeps focus there instead of moving it to a row. Right on a row without children no longer walks into its controls: Tab does that. A focused row that scrolled out of a virtualized tree no longer takes focus back from another control.

## 0.241.0

### Minor Changes

- [#1915](https://github.com/cube-js/cube-ui-kit/pull/1915) [`70cccabdc`](https://github.com/cube-js/cube-ui-kit/commit/70cccabdcb17849499c6dd547c5ccad5cfe3294b) Thanks [@tenphi](https://github.com/tenphi)! - `Picker` takes `emptyLabel`, the label its list shows when it has no options, as `FilterPicker` and `ComboBox` do. Without it, the list still says "No items". Use it instead of a disabled option that says there is nothing to choose, which the arrow keys stop on and screen readers read as an unavailable choice.

### Patch Changes

- [#1914](https://github.com/cube-js/cube-ui-kit/pull/1914) [`570e81d23`](https://github.com/cube-js/cube-ui-kit/commit/570e81d2348abebc4b03b954c0b9f96dba037218) Thanks [@tenphi](https://github.com/tenphi)! - A plain `InfoBadge` in a column header that isn't sortable, has no menu and can't be dragged is now a Tab stop, so its tooltip opens from the keyboard: in an `ItemTable`, and in a `DataTable` with `cellSelectionMode="none"` and no `cellMenu`. Tree tables (`getRowChildren`) don't get this yet: Tab still skips their headers. On a touch screen, a tap in such a header now opens the tooltip of an `ItemBadge` or a `TooltipProvider` too.

- [#1913](https://github.com/cube-js/cube-ui-kit/pull/1913) [`92998b161`](https://github.com/cube-js/cube-ui-kit/commit/92998b1617a3944d5c1896477f1285a450af89b6) Thanks [@tenphi](https://github.com/tenphi)! - An autofilled disabled field keeps its disabled text color instead of turning `#primary-text`, as an enabled one does.

- [#1911](https://github.com/cube-js/cube-ui-kit/pull/1911) [`b25957c36`](https://github.com/cube-js/cube-ui-kit/commit/b25957c369eeec69d6d6aeaba30e9e11a4f11c9b) Thanks [@tenphi](https://github.com/tenphi)! - An autofilled field keeps the fill of its box: a disabled or read-only one no longer turns white, and a `fill` you set on the field with `styles` still shows. An autofilled `InlineInput` no longer shows the browser's autofill color, and its text turns `#primary-text`, as in the other fields. If you use the `input-autofill` recipe on your own input, paint the `fill` on the box around it and keep `fill` out of the input's `transition`: the recipe now clips the browser's color to the text instead of covering the input with `#surface`. A field's inner input now transitions only its `color`, so set `transition` too if your `inputStyles` animate another property.

- [#1910](https://github.com/cube-js/cube-ui-kit/pull/1910) [`4ee11f41d`](https://github.com/cube-js/cube-ui-kit/commit/4ee11f41dddaf0c73071ec94e8a6d1aebcf3c516) Thanks [@tenphi](https://github.com/tenphi)! - **Palette**: with a nearly black brand color, such as `#111827`, solid buttons in light mode now get lighter on hover and lighter still when pressed. Before, some of these colors got darker on hover and lighter when pressed, and others got darker on both. Dark mode and the default palette look the same as before.

## 0.240.0

### Minor Changes

- [#1903](https://github.com/cube-js/cube-ui-kit/pull/1903) [`45fd47c04`](https://github.com/cube-js/cube-ui-kit/commit/45fd47c0474a67a3e1c9c90c66734c5286158d01) Thanks [@tenphi](https://github.com/tenphi)! - **ItemTable, DataTable**: a table wider than its frame now fades on each side that has more columns to scroll to, beside any pinned columns. A cell or a control that takes focus from the keyboard scrolls clear of the fade. There is no fade where it would cover something that should stay readable: in a table with section captions or group rows, or where the pinned columns leave little room between them. Forced colors mode shows none either.

### Patch Changes

- [#1905](https://github.com/cube-js/cube-ui-kit/pull/1905) [`45cd5e879`](https://github.com/cube-js/cube-ui-kit/commit/45cd5e879297a6b0f3424ce148b88caf0cbd7a83) Thanks [@tenphi](https://github.com/tenphi)! - Fix the always-shown `actions` of an `Item` reading as invisible in tests that run on jsdom 26, so `toBeVisible()` passes for them again.

- [#1905](https://github.com/cube-js/cube-ui-kit/pull/1905) [`45cd5e879`](https://github.com/cube-js/cube-ui-kit/commit/45cd5e879297a6b0f3424ce148b88caf0cbd7a83) Thanks [@tenphi](https://github.com/tenphi)! - `Item.Action`, `Banner.Action` and the other `.Action` components show their `tooltip` when they have a label, on hover and on keyboard focus, as `Button` does. A disabled one stays reachable by keyboard, so its tooltip can say why it is disabled. An action with a label is now named by that label instead of its `tooltip`. An action keeps keyboard focus when its `tooltip` appears or goes away.

- [#1906](https://github.com/cube-js/cube-ui-kit/pull/1906) [`e1f47032c`](https://github.com/cube-js/cube-ui-kit/commit/e1f47032c49e2749c21c4e14527bd55ae6293c12) Thanks [@tenphi](https://github.com/tenphi)! - Fix how `DataTable` and `ItemTable` size flexible columns at their limits. When some stop at `minWidth` and others at `maxWidth`, the table no longer comes out wider or narrower than its box, and the rest share the space by `flex`. A column with a `maxWidth` under 150px no longer grows past it when the table scrolls.

- [#1909](https://github.com/cube-js/cube-ui-kit/pull/1909) [`b4cc69e9b`](https://github.com/cube-js/cube-ui-kit/commit/b4cc69e9b27d9fe379e5556f73666f9c2a540e94) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable`: a navigation key pressed while keyboard cell navigation is still scrolling a far cell into view is no longer lost. Focus stays in the table until the cell is on screen, so quick keys, such as `Ctrl+End` then `Home`, land on the right cell instead of reaching the page.

- [#1906](https://github.com/cube-js/cube-ui-kit/pull/1906) [`e1f47032c`](https://github.com/cube-js/cube-ui-kit/commit/e1f47032c49e2749c21c4e14527bd55ae6293c12) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable` and `ItemTable` keep filling their box after a column is resized. The resized column and the columns before it get fixed widths, and the flexible columns after it give way, down to their `minWidth`, and keep following the table's width. `onColumnResize` and storage get only the fixed widths.

- [#1904](https://github.com/cube-js/cube-ui-kit/pull/1904) [`80bc90bb4`](https://github.com/cube-js/cube-ui-kit/commit/80bc90bb4de869ad155059ec7d4452a5a1fda1c5) Thanks [@tenphi](https://github.com/tenphi)! - **ItemTable, DataTable**: rows slide to their new places on a sort again, and now in virtualized tables too. The published package had stopped showing the slide. It takes 200ms instead of 120ms, and only the rows in view move: one that comes from outside the window slides in over the edge it was beyond, and one that goes there slides out and fades, as a copy that can't be focused or read by a screen reader. `isRowMoveAnimated={false}` and `prefers-reduced-motion` still turn it off.

- [#1908](https://github.com/cube-js/cube-ui-kit/pull/1908) [`250688aed`](https://github.com/cube-js/cube-ui-kit/commit/250688aed3a48b23c65a655e78c2a6e1c4ddb7f6) Thanks [@tenphi](https://github.com/tenphi)! - Takes Tasty 3.27.0 and Glaze 3.5.3. No palette color changes. What can change in your own Tasty code:

  - `@parent(Name)` with a capitalized name now matches an ancestor with `data-element="Name"`. To match an ancestor's mod, write it in lower case, `@parent(name)`, or as `@parent([data-name])`.
  - A single `borderTop`, `borderRight`, `borderBottom` or `borderLeft` wins over a `border` state map in every state, and `outlineOffset` wins over the `/ offset` of an `outline`. So an `outlineOffset` alone in `styles`, `inputStyles` or `cellStyles`, or a `borderTop` alone in a tooltip's `tipStyles`, changes only that part, whatever the component's state. The other way round, `Button`, `Link`, `Item`, `ItemAction`, `ListBox` options and `Slider` thumbs set their own `outlineOffset`, so a `/ offset` in an `outline` you pass them no longer applies: pass `outlineOffset` instead.
  - A state map without a `''` default keeps the element's other styles outside its states: `{ display: 'grid', hide: { compact: true } }` renders the grid when not `compact`. A state no longer loses to its own `_` fallback, and a state set to `null` keeps that fallback: use `false` to turn it off.
  - `#color` and `$token` references inside a color function resolve in `color` and in custom colors too, as in `color: 'oklch(from #border l c 257)'`.
  - `defineHandler()` returns the handler itself instead of a tuple, and a custom handler that replaces `border` must list the four sides too: see 3.26.1 and 3.27.0 in [Tasty's changelog](https://github.com/tenphi/tasty/blob/main/CHANGELOG.md).

  `Checkbox`, `Switch`, `InlineInput` and table cells now set the offset of their focus ring inside `outline`, and the tooltip arrow its color inside `border`. If you set the `outline` of one of the first four, whole or for one state, end each value with `/ $outline-offset` to keep the ring's offset (`/ (-2 * $ring-width)` in a table cell). If you set `border` in a tooltip's `tipStyles`, it now replaces the arrow's color too: add it as `borderTop: '.5x solid #surface'`, with your own color.

## 0.239.2

### Patch Changes

- [#1901](https://github.com/cube-js/cube-ui-kit/pull/1901) [`41c6f39f2`](https://github.com/cube-js/cube-ui-kit/commit/41c6f39f203c7089ea6db9f5f69da8a94fd4b819) Thanks [@tenphi](https://github.com/tenphi)! - With a brand color as the palette's `accent`, the hover and pressed fills of solid buttons, and `#accent-surface-border`, keep the saturation of the fill. Before, a muted brand such as `#64748b` turned blue on hover.

- [#1899](https://github.com/cube-js/cube-ui-kit/pull/1899) [`47103860a`](https://github.com/cube-js/cube-ui-kit/commit/47103860a944fd29311178a50821c701de039380) Thanks [@tenphi](https://github.com/tenphi)! - `DateInput`, `TimeInput`, `DatePicker`, `DateRangePicker` and `DateRangeSeparatedPicker` keep the edited date or time when they are disabled while focused, as when a form disables its fields while it saves. Before, the field went back to showing its old value once focus left it, though `onChange` and the form had the new one, and focusing and leaving the field again once it was enabled put the old value back.

- [#1890](https://github.com/cube-js/cube-ui-kit/pull/1890) [`628ec2201`](https://github.com/cube-js/cube-ui-kit/commit/628ec22013020819f9a3e1a1669c1f50da0e26d0) Thanks [@tenphi](https://github.com/tenphi)! - On a touch screen, a tap on a disabled control now toggles the tooltip that says why it is disabled: the control's own `tooltip` (`Button`, `ItemButton`, `ItemAction`, `Checkbox`, `Switch`, `Radio`, the text inputs, `InlineInput`, and list and menu items), or a `TooltipProvider` with a render-function child around it. A second tap, a tap on the tooltip or anywhere else, or `Escape` closes it. A tap on an enabled control still runs its action and opens nothing. An `InfoBadge` inside a disabled control opens on a tap too.

- [#1895](https://github.com/cube-js/cube-ui-kit/pull/1895) [`eef1ed0e3`](https://github.com/cube-js/cube-ui-kit/commit/eef1ed0e376915c159419b5497dcfba84212a764) Thanks [@tenphi](https://github.com/tenphi)! - `FileInput` no longer renders its native file input inside its button, which HTML doesn't allow. Screen readers now find one control, the button, and it opens the file dialog when a screen reader activates it. The `FileInputWrapper` element is now a `<div>` that holds the button and the native input side by side. Enter and Space now send one `Button Press` tracking event instead of two, and open the dialog when the key is released.

- [#1891](https://github.com/cube-js/cube-ui-kit/pull/1891) [`e7666889d`](https://github.com/cube-js/cube-ui-kit/commit/e7666889dd710590410c9ca22ef2d9b2e5d1ddb4) Thanks [@tenphi](https://github.com/tenphi)! - `HueSlider` in a `Form` paints its thumb in the color of the form's hue, on the first render and after `form.setValue` or a reset. Before, the thumb stayed at hue 0's pink until the user moved it.

- [#1896](https://github.com/cube-js/cube-ui-kit/pull/1896) [`be192f4a6`](https://github.com/cube-js/cube-ui-kit/commit/be192f4a6d65987b1161ac5dde3365f801f4104e) Thanks [@tenphi](https://github.com/tenphi)! - A read-only `ColorPicker`, `WeekPicker`, `MonthPicker`, `QuarterPicker` or `YearPicker`, by its own `isReadOnly` or a read-only `Form`'s, now takes focus with Tab, so keyboard and screen reader users reach its value. It still doesn't open, and a month, quarter or year panel that is already open no longer takes a change. `ColorPicker` shows the read-only look of `Picker` and `Select` instead of the disabled one, and a screen reader now always says its color, read-only or not, also when a label names it or it shows only a swatch. A read-only `ColorSwatchGroup` with `allowCustom` keeps its custom color button in the tab order while it holds the color.

- [#1896](https://github.com/cube-js/cube-ui-kit/pull/1896) [`be192f4a6`](https://github.com/cube-js/cube-ui-kit/commit/be192f4a6d65987b1161ac5dde3365f801f4104e) Thanks [@tenphi](https://github.com/tenphi)! - `Slider`, `RangeSlider`, `HueSlider`, `ListBox`, `FilterListBox`, `FileInput`, `Picker`, `FilterPicker` and `TextInputMapper` now honor `isReadOnly`, their own or a read-only `Form`'s: the user can focus and read them, but no key, press, drag or dropped file changes the value, and `value` and form commands still do. They set `aria-readonly` where the role takes it, and show the read-only look other inputs have, as does `Select`. The time in the popover of a read-only `DatePicker` or `DateRangePicker` can't be changed either, and "Remove mapping" in a disabled `TextInputMapper` no longer removes a row. Inside a read-only `Form`, the selects of `Pagination` and the selection checkboxes of tables and trees work, and a `ColorInput`, `ColorPicker`, `DatePicker`, `DateRangePicker` or `TextInputMapper` with `isReadOnly={false}` can be edited in full.

- [#1892](https://github.com/cube-js/cube-ui-kit/pull/1892) [`afe82386f`](https://github.com/cube-js/cube-ui-kit/commit/afe82386f77ee7408c9b10edecddb3ee18030f97) Thanks [@tenphi](https://github.com/tenphi)! - **ItemTable, DataTable**: the sort arrow in a column header is now Tabler's regular arrow (`arrow-up`, `arrow-down`) instead of the narrow one. `ArrowNarrowUpIcon` and `ArrowNarrowDownIcon` are still exported.

- [#1897](https://github.com/cube-js/cube-ui-kit/pull/1897) [`99de4e947`](https://github.com/cube-js/cube-ui-kit/commit/99de4e947f182e484842b8f83ec7a6e8df64659f) Thanks [@tenphi](https://github.com/tenphi)! - The time in a calendar popover of `DateRangeSeparatedPicker` now changes that end of the range: the field shows it, and `onChange` and the form get it. Before, it changed nothing once the field had a value, and picking a day for an end with no date yet threw an error in a picker with a time. A time set before the day is kept, and an end with no time, picked on the other end's day, takes that end's time when the two would be out of order. The calendars also open on the month of `placeholderValue`, as in the other date pickers. The popover's time in `DatePicker`, `DateRangePicker` and `DateRangeSeparatedPicker` now follows the picker's own `isDisabled`: it can't change once the picker is disabled, and it can with `isDisabled={false}` in a disabled `Form`. A read-only `DateRangeSeparatedPicker` keeps its time too.

- [#1901](https://github.com/cube-js/cube-ui-kit/pull/1901) [`41c6f39f2`](https://github.com/cube-js/cube-ui-kit/commit/41c6f39f203c7089ea6db9f5f69da8a94fd4b819) Thanks [@tenphi](https://github.com/tenphi)! - Solid (`type="primary"`) buttons and items show a different fill at rest, on hover and when pressed in high contrast, in every theme. Before, all three states had the same fill. `#<theme>-accent-surface-2`, `#<theme>-accent-surface-3` and `#<theme>-accent-surface-hover` now step down from `#<theme>-accent-surface` itself, so the hover and pressed fills of `success` and `warning` are also a little darker in light and dark.

## 0.239.1

### Patch Changes

- [#1887](https://github.com/cube-js/cube-ui-kit/pull/1887) [`b04e75f55`](https://github.com/cube-js/cube-ui-kit/commit/b04e75f55c5d505ae0e14de4e6d8eff51a0060a7) Thanks [@tenphi](https://github.com/tenphi)! - `Form`: a disabled or read-only field, set on the input or inherited from its `Form` or `DialogForm`, is now left out of validation, as HTML leaves it. Its rules no longer block `submit()` or `form.validate()`, it no longer counts toward `isValid` and `isInvalid` (a form whose fields are all disabled is valid), and it shows no errors, those set with `setFieldErrors` included. A required, empty disabled field used to stop the form from submitting with no visible reason. Its value still submits as before. A field that becomes disabled or read-only keeps its errors, and they show and count again once it is editable. A submit that disables its own form while it runs, such as `isDisabled={isSubmitting}`, still stops on a field it found invalid. A form that drops a disabled field's rules itself, such as `rules={isDisabled ? [] : rules}`, can drop that workaround. A field whose own `isDisabled` or `isReadOnly` is derived from `isValid` or `isInvalid` now flips on every render, since those leave it out while it is uneditable: derive it from the other fields' state instead. A submit made during a check while a form-wide lock such as `isReadOnly={isValidating}` is on now ends `stale` when that lock frees inputs it didn't check: show `Form.Submit` as loading during the check (`isLoading={isValidating}`) instead of locking the inputs.

- [#1885](https://github.com/cube-js/cube-ui-kit/pull/1885) [`db1a4a0f5`](https://github.com/cube-js/cube-ui-kit/commit/db1a4a0f5d960cbea81cb09c1ba1f47f64290f8d) Thanks [@tenphi](https://github.com/tenphi)! - `Menu`: a hover on a menu that is closing no longer moves focus to its items or closes the popover a menu item opened. The dialog or popover a menu item opened keeps focus and stays open, so the first `Escape` closes it.

- [#1888](https://github.com/cube-js/cube-ui-kit/pull/1888) [`fc51e9f87`](https://github.com/cube-js/cube-ui-kit/commit/fc51e9f87a42c6633249f705ac0aaf47da6e2bd7) Thanks [@tenphi](https://github.com/tenphi)! - `Item`, `ItemButton` and the components built on them, such as `Tabs`: on a device without hover, such as a phone, `autoHideActions` now shows the actions at rest, so a tap can reach them. With `hiddenActionsSpace="suffix"`, they sit beside the suffix there instead of replacing it.

## 0.239.0

### Minor Changes

- [#1866](https://github.com/cube-js/cube-ui-kit/pull/1866) [`025fbcae6`](https://github.com/cube-js/cube-ui-kit/commit/025fbcae62fabda82707e0633052afdbbeee5194) Thanks [@tenphi](https://github.com/tenphi)! - New `CubeWordmark` export: the Cube wordmark on its own, for a layout that moves the mark and the wordmark apart, such as a sidebar that keeps the mark and hides the wordmark when it collapses. It draws the same artwork as `CubeFullLogo`'s wordmark in `currentColor`, takes `Icon`'s props, sizes like `CubeFullLogo` (`size` sets the height, the width follows the artwork) and renders `role="img"` with `aria-label="Cube"`; pass `aria-hidden` when a `CubeLogo` beside it or the control around it already carries the name. A `CubeLogo` and a `CubeWordmark` of the same `size` line up as the two halves of `CubeFullLogo` do, so an app that kept its own copy of the wordmark path can use this instead.

- [#1868](https://github.com/cube-js/cube-ui-kit/pull/1868) [`f848457ea`](https://github.com/cube-js/cube-ui-kit/commit/f848457ea6a5975016b1ec2761decba9421b821e) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` and `DataTable`: `loadingIndicator` takes `'line'`, which keeps the rows as they are while a highlight sweeps along the header's bottom border, starting after 200ms so a quick load shows nothing. With the header hidden the line runs along the table's top edge; under reduced motion, and in forced colors, it holds still. `line` is now `ItemTable`'s default, in place of `overlay`: pass `loadingIndicator="overlay"` to keep the faded rows and their skeleton rows before the first response, or `loadingIndicator="skeleton"` for placeholders. `DataTable` keeps `overlay` as its default.

  With no rows yet, `line` and `none` leave the body blank at the height of a one-line empty state, in a row hidden from screen readers, so the table no longer collapses to its header while the first response loads. The `emptyLabel` still mounts only once the load ends with no rows.

- [#1864](https://github.com/cube-js/cube-ui-kit/pull/1864) [`318d2b6c4`](https://github.com/cube-js/cube-ui-kit/commit/318d2b6c4ddc36c6aa837969dc662b252c128013) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable`: new `getRowDragData` prop lets a row be dropped on a target outside the table, such as a folder in the page's header path, and tells that target which row it got. It returns drag types keyed by MIME type, `(row) => ({ 'application/x-item-id': row.id })`, which a dragged row carries beside its `text/plain`. Any React Aria drop target (`useDrop`, `DropZone`) reads them, for pointer and keyboard drags. It turns dragging on by itself, and composes with `dropOnRow` and `isReorderable`.

- [#1864](https://github.com/cube-js/cube-ui-kit/pull/1864) [`318d2b6c4`](https://github.com/cube-js/cube-ui-kit/commit/318d2b6c4ddc36c6aa837969dc662b252c128013) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable`: new `toolbarSize` prop, `'small'` (the default) or `'medium'`, sizes the toolbar's own controls to match the `filters` and `actions` beside them: the search, the refresh button and, with `bulkBarPlacement="toolbar"`, the bulk bar's buttons. `ItemTable.Search`, `ItemTable.Toolbar` and `ItemTable.BulkBar placement="toolbar"` in a custom `toolbar` follow it too. The floating bulk bar stays small.

- [#1867](https://github.com/cube-js/cube-ui-kit/pull/1867) [`c26c8024d`](https://github.com/cube-js/cube-ui-kit/commit/c26c8024d683ee9197461b60358db35110582abe) Thanks [@tenphi](https://github.com/tenphi)! - `Menu.Item` and `CommandMenu.Item` take `isIndeterminate`, a mixed state for a checkable item, such as a label on some of the selected objects. In a `selectionMode="multiple"` menu, an unselected item marked `isIndeterminate` reports `aria-checked="mixed"` and, with `icon="checkmark"`, shows a dash where the tick goes; a press selects it. A selected item shows as selected even when marked. `Item` with `icon="checkmark"` draws the same dash for the `indeterminate` mod. A menu that drew its own dash in the icon slot and passed `aria-checked="mixed"` can use `icon="checkmark"` with `isIndeterminate` instead.

- [#1862](https://github.com/cube-js/cube-ui-kit/pull/1862) [`5d689f18a`](https://github.com/cube-js/cube-ui-kit/commit/5d689f18a7dbab673be6b750a568f746dbd88e57) Thanks [@tenphi](https://github.com/tenphi)! - `Menu.SubMenuTrigger` takes `closeOnSelect`. Pass `closeOnSelect={false}` to keep a multiple-selection submenu and the menus above it open while the user ticks several items, such as a list of labels; Escape still closes the submenu, and a press outside or Tab closes the menu as it does without the prop. The default stays `true`: pressing an item in a submenu closes it with its parents, in multiple selection too, unlike `MenuTrigger`'s default. This replaces overriding `MenuContext` around the submenu to keep it open.

### Patch Changes

- [#1875](https://github.com/cube-js/cube-ui-kit/pull/1875) [`82f315461`](https://github.com/cube-js/cube-ui-kit/commit/82f31546144af0c37ab66cbfb0323fcc7d98f33b) Thanks [@tenphi](https://github.com/tenphi)! - `CommandMenu` tells screen readers about its empty label: the search field is described by it while it shows, so focus landing on a menu that is empty from the start says why, and a polite status announces a text label once a search matches nothing, as `ComboBox` and `SearchComboBox` do. A text label is then on the page twice, so a test that finds it with `getByText` should use the `EmptyState` test id or the search field's description instead.

- [#1865](https://github.com/cube-js/cube-ui-kit/pull/1865) [`ef29000fd`](https://github.com/cube-js/cube-ui-kit/commit/ef29000fdbf9a77941e993f3c1953cfacba9a626) Thanks [@tenphi](https://github.com/tenphi)! - `CommandMenu` shows `emptyLabel` whenever it has no item to list, not only for a search that matches nothing: a menu that is empty before anything is typed, or whose sections hold no items, now says so instead of showing the search field over an empty list or bare section headings. While `isLoading`, the loading indicator shows as before, so pass `isLoading` while items load, or the label shows until they arrive. A menu that showed a hint of its own for an empty list, such as in `footer`, can drop it for `emptyLabel`; to word the two cases differently, switch the label on the search value.

- [#1874](https://github.com/cube-js/cube-ui-kit/pull/1874) [`56fa5a1c3`](https://github.com/cube-js/cube-ui-kit/commit/56fa5a1c3e9a0d0011885e37885531a1ea93447e) Thanks [@tenphi](https://github.com/tenphi)! - `CopySnippet` with `showTooltip` no longer wraps the snippet, copy button included, in another button. The tooltip with the full content still opens on hover over the snippet, and the copy button and the snippet's other actions stay its only Tab stops.

- [#1874](https://github.com/cube-js/cube-ui-kit/pull/1874) [`56fa5a1c3`](https://github.com/cube-js/cube-ui-kit/commit/56fa5a1c3e9a0d0011885e37885531a1ea93447e) Thanks [@tenphi](https://github.com/tenphi)! - `Dialog` and `DialogForm` now apply `closeButtonStyles` to the close button, and the deprecated `ResizablePanel` applies `handlerStyles` to its resize handle instead of passing them to the panel. Both props were documented but had no effect.

- [#1870](https://github.com/cube-js/cube-ui-kit/pull/1870) [`87f23ff55`](https://github.com/cube-js/cube-ui-kit/commit/87f23ff551e67a1b05f3b265290741b468677b23) Thanks [@tenphi](https://github.com/tenphi)! - Fields with a `side` or `split` label no longer squeeze their control in a narrow row, such as on a phone or in a narrow dialog or panel. The control moves under its label and takes the row, as under a top label, with no breakpoint. Beside a split label it moves when the row cannot hold a 20x label column and the control at its natural width, message included, so a switch, a checkbox and segmented tabs usually stay at the end. Beside a side label it moves when the control's column would be narrower than 25x, so the side fields of a form stack together, and text in a `Field` still wraps beside its label. Wide rows keep the control beside its label, as do side fields in rows sized to their content; a split field in a row sized to its content, such as a `Flex` row or a horizontal form, moves its control under a label shorter than 20x. A label's `extra` keeps a 1x gap from the label. A form that switched to `labelPosition="top"` on small screens only to avoid the squeeze can keep `side` or `split` everywhere. A field whose style props fill its height keeps its control beside the label.

- [#1876](https://github.com/cube-js/cube-ui-kit/pull/1876) [`88ea733a5`](https://github.com/cube-js/cube-ui-kit/commit/88ea733a55aec5884c11373b1cb23a46b94c18e6) Thanks [@tenphi](https://github.com/tenphi)! - `InfoBadge`: a plain badge now drops its Tab stop when the row, cell or header around it starts taking focus after mount, and takes it back when that stops. It used to decide once, on mount, so an `ItemTable` row whose `onRowAction` turned on later had two Tab stops.

- [#1871](https://github.com/cube-js/cube-ui-kit/pull/1871) [`b2c60da8e`](https://github.com/cube-js/cube-ui-kit/commit/b2c60da8e68aedcd3c20b992e5a955295834b913) Thanks [@tenphi](https://github.com/tenphi)! - `InfoBadge`: a plain badge (no `to` or `onPress`), a field's `labelTooltip` included, is now a Tab stop, so keyboard users can open its tooltip. Keyboard focus shows the focus ring and opens the tooltip; `Escape`, any other key or moving focus away closes it. Hover and the tap toggle work as before, and the badge still never presses the control or `<label>` around it. Inside another control — a button, a link, a native `select`, a list option, a menu item, a tab, or a table row or cell that takes focus — the badge takes no focus at all, as before, so nested badges need no change. A standalone badge you hide until its row is hovered now takes focus while hidden: show it on `:focus-within` too (`opacity: { '': 0, ':hover | :focus-within': 1 }`). Each standalone badge and each field with a `labelTooltip` adds one Tab stop, so a test that presses Tab a fixed number of times may need one more. A disabled plain badge stays reachable too, as a disabled interactive one already was.

- [#1869](https://github.com/cube-js/cube-ui-kit/pull/1869) [`9a03a14ac`](https://github.com/cube-js/cube-ui-kit/commit/9a03a14acf9c0531b59aca1be31e9f9deaf58d1a) Thanks [@tenphi](https://github.com/tenphi)! - `InlineInput` keeps Home, End and the up and down arrows in its field while editing, as it already did for the left and right arrows, so they move the caret instead of reaching the host. In `Tabs`, renaming a tab and pressing Home or End no longer jumps to the first or last tab, and the arrows no longer move between the tabs of a vertical tab list.

- [#1868](https://github.com/cube-js/cube-ui-kit/pull/1868) [`f848457ea`](https://github.com/cube-js/cube-ui-kit/commit/f848457ea6a5975016b1ec2761decba9421b821e) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable`: with `bulkActions`, the checkboxes hide until a row is hovered or holds focus (the header's, until any part of the header is), and all of them show once a row is selected. A device without hover always shows them, and so does a table with `selectionMode="multiple"` and no `bulkActions`. A hidden checkbox keeps its place, its tab stop and its accessible name. The table's root carries the `auto-hide-selection` modifier while they hide.

- [#1864](https://github.com/cube-js/cube-ui-kit/pull/1864) [`318d2b6c4`](https://github.com/cube-js/cube-ui-kit/commit/318d2b6c4ddc36c6aa837969dc662b252c128013) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable`: a draggable row (`isReorderable`, `dropOnRow` or `getRowDragData`) with a link or `onRowAction`, in a flat table or a tree, now opens on Enter, and Alt+Enter picks it up, as in React Aria; a screen reader hears Alt+Enter in its description. Enter used to start a drag on every draggable row, so such a row could not be opened from the keyboard. A screen reader's click on such a row now only opens it; it used to start a drag as well. Any other draggable row is still picked up with Enter.

- [#1863](https://github.com/cube-js/cube-ui-kit/pull/1863) [`692ecc4e9`](https://github.com/cube-js/cube-ui-kit/commit/692ecc4e99905b7c3a1563c07961335dcbd46f0f) Thanks [@tenphi](https://github.com/tenphi)! - Dragging `ItemTable` rows now names them: the drop indicators read "Insert between Revenue and Churn" instead of "Insert between and ", and a row dragged out of the table carries its row-header text as `text/plain` instead of its key.

- [#1863](https://github.com/cube-js/cube-ui-kit/pull/1863) [`692ecc4e9`](https://github.com/cube-js/cube-ui-kit/commit/692ecc4e99905b7c3a1563c07961335dcbd46f0f) Thanks [@tenphi](https://github.com/tenphi)! - An `ItemTable` row that `dropOnRow.isAllowed` refuses for the dragged rows is no longer offered as the drop target: it does not highlight or report `isDropTarget`, a pointer drag falls through to reordering when that is on, and a keyboard drag skips it.

- [#1863](https://github.com/cube-js/cube-ui-kit/pull/1863) [`692ecc4e9`](https://github.com/cube-js/cube-ui-kit/commit/692ecc4e99905b7c3a1563c07961335dcbd46f0f) Thanks [@tenphi](https://github.com/tenphi)! - An `ItemTable` row with `dropOnRow` takes a drop only from a drag of the table's own rows. A drag from elsewhere (another list, text, a file) no longer highlights the row or calls `onDrop` with the rows of the table's previous drag.

- [#1864](https://github.com/cube-js/cube-ui-kit/pull/1864) [`318d2b6c4`](https://github.com/cube-js/cube-ui-kit/commit/318d2b6c4ddc36c6aa837969dc662b252c128013) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable`: `isDropTarget` in a cell's and a row's render context is now set, as the docs promise for `dropOnRow`. It is `true` in `column.render`, `cellStyles`, `cellProps`, `getRowProps` and `rowMenu` for the row a drop would land on, under the pointer or a keyboard drag, and only for a row `dropOnRow.isTarget` accepts; `false` otherwise. It used to be missing, so a folder could not show itself open while a drag hovered it. The table's own purple ring around that row now shows as well: it was drawn under the row's cells, so only a faint tint marked the target.

- [#1864](https://github.com/cube-js/cube-ui-kit/pull/1864) [`318d2b6c4`](https://github.com/cube-js/cube-ui-kit/commit/318d2b6c4ddc36c6aa837969dc662b252c128013) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable`: a keyboard or screen reader drag onto a row (`dropOnRow`) now moves focus with the drop target, scrolling it into view, so the focus ring sits on the row Enter drops onto, and that row no longer says Enter starts a drag. Focus used to stay on the row picked up. A drop leaves focus on the row dropped onto, and Escape puts it back on the row picked up. In a virtualized `ItemTable`, the row a drag picks up now stays mounted while the drag scrolls away from it, so a keyboard drop far from where it started lands instead of being refused.

- [#1871](https://github.com/cube-js/cube-ui-kit/pull/1871) [`b2c60da8e`](https://github.com/cube-js/cube-ui-kit/commit/b2c60da8e68aedcd3c20b992e5a955295834b913) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable`: `selectionTooltip` now opens. It wrapped the row's checkbox, which `isRowSelectable` disables, and a disabled control takes neither hover nor focus, so the tooltip never showed. The checkbox now carries the tooltip itself: it stays hoverable and focusable, marked `aria-disabled`, and still can't be selected.

- [#1880](https://github.com/cube-js/cube-ui-kit/pull/1880) [`82a095498`](https://github.com/cube-js/cube-ui-kit/commit/82a095498cb74801ff546620aefaec419b112293) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable`: in a tree (`getRowChildren`), a keyboard or screen reader drag onto a row (`dropOnRow`) now starts at the first drop target after the row picked up, as in a flat table, instead of at the top of the table. A pointer drop onto a tree row now moves focus to that row, as a keyboard drop does: one that moved the dragged row into a collapsed folder used to leave no row in the Tab order.

- [#1863](https://github.com/cube-js/cube-ui-kit/pull/1863) [`692ecc4e9`](https://github.com/cube-js/cube-ui-kit/commit/692ecc4e99905b7c3a1563c07961335dcbd46f0f) Thanks [@tenphi](https://github.com/tenphi)! - Enter on a focused `ItemTable` tree row now opens its `rowLink` or runs `onRowAction`, as on a flat row. The arrow keys still expand and collapse, and a disabled row stays inert.

- [#1874](https://github.com/cube-js/cube-ui-kit/pull/1874) [`56fa5a1c3`](https://github.com/cube-js/cube-ui-kit/commit/56fa5a1c3e9a0d0011885e37885531a1ea93447e) Thanks [@tenphi](https://github.com/tenphi)! - The `cube-ui-kit/no-redundant-default-prop` lint rule no longer reports a `Button`'s `type="outline"` or `theme="default"`. Inside a `Button.Split` a Button without them takes the split's type and theme, so the autofix removed props that mattered and restyled the button.

- [#1875](https://github.com/cube-js/cube-ui-kit/pull/1875) [`82f315461`](https://github.com/cube-js/cube-ui-kit/commit/82f31546144af0c37ab66cbfb0323fcc7d98f33b) Thanks [@tenphi](https://github.com/tenphi)! - A plain `Menu.Item` given its own `aria-label` is now named by it, as a link item already was: screen readers read that name instead of the item's visible text, so a label such as "Comment on this chart, 3 open threads" can carry what a badge beside the item shows.

- [#1862](https://github.com/cube-js/cube-ui-kit/pull/1862) [`5d689f18a`](https://github.com/cube-js/cube-ui-kit/commit/5d689f18a7dbab673be6b750a568f746dbd88e57) Thanks [@tenphi](https://github.com/tenphi)! - A selectable `Menu` or `CommandMenu` item no longer carries `aria-selected`, which a `menuitemcheckbox` or `menuitemradio` does not take and axe reports as a critical violation. React Aria already reports the selection as `aria-checked`, so screen readers announce it as before and the selected look is unchanged. A test or style that reads `aria-selected` on a menu item should read `aria-checked` instead.

- [#1878](https://github.com/cube-js/cube-ui-kit/pull/1878) [`5b7333ad8`](https://github.com/cube-js/cube-ui-kit/commit/5b7333ad8dc052bdb66791ceea0cef83f7cb093e) Thanks [@tenphi](https://github.com/tenphi)! - A popover, menu, list or calendar opened again after the window got narrower no longer closes by itself when a field inside it focuses itself as it opens (`autoFocus`). Each opening now starts unplaced, as the first one does, instead of at the place the last opening ended at: that place could be off the narrowed screen, so the browser scrolled the page sideways to show the field and the overlay closed on that scroll. A plain `autoFocus` now works in an overlay on every opening, so an `inputProps={{ 'data-autofocus': '' }}` used instead of it to avoid this can go back to `autoFocus`.

- [#1863](https://github.com/cube-js/cube-ui-kit/pull/1863) [`692ecc4e9`](https://github.com/cube-js/cube-ui-kit/commit/692ecc4e99905b7c3a1563c07961335dcbd46f0f) Thanks [@tenphi](https://github.com/tenphi)! - A press anywhere on a `MonthPicker`, `QuarterPicker`, `YearPicker` or `WeekPicker` field, its padding included, now opens the calendar. Before, a press on the strip beside the text showed the pointer cursor but opened nothing.

- [#1876](https://github.com/cube-js/cube-ui-kit/pull/1876) [`88ea733a5`](https://github.com/cube-js/cube-ui-kit/commit/88ea733a55aec5884c11373b1cb23a46b94c18e6) Thanks [@tenphi](https://github.com/tenphi)! - `Picker` and `FilterPicker`: Ctrl and ⌘ key combinations now travel on from a closed trigger with keyboard focus, as from a plain button, so page-wide shortcuts such as undo work there. The trigger used to hold every key but `Escape` and `Tab`. Ctrl or ⌘ with an arrow still opens the popover.

- [#1874](https://github.com/cube-js/cube-ui-kit/pull/1874) [`56fa5a1c3`](https://github.com/cube-js/cube-ui-kit/commit/56fa5a1c3e9a0d0011885e37885531a1ea93447e) Thanks [@tenphi](https://github.com/tenphi)! - A button or tabs `Radio` no longer puts `aria-selected` on its `<label>`, where no role allows it and axe reports `aria-allowed-attr`. The native radio inside still carries the checked state, and the `selected` mod and styles are unchanged.

- [#1872](https://github.com/cube-js/cube-ui-kit/pull/1872) [`1e4d0623b`](https://github.com/cube-js/cube-ui-kit/commit/1e4d0623b0353a3a003d9f3e3b1b8d8403063114) Thanks [@tenphi](https://github.com/tenphi)! - Components now write the positions, paddings and focus rings of their parts as Tasty shorthands (`inset`, `inlinePadding`/`blockPadding`, `outline` with its `/ offset`) instead of separate sides, and render the same CSS. A few overrides behave differently:

  - A whole `inset` now replaces the component's own instead of losing to its side offsets, for example on `Dialog`, `Layout.Panel`, `Prefix` and `Suffix`, and through `Panel`'s `innerStyles`, `Tooltip`'s `tipStyles`, `Slider`'s `thumbStyles` and `trackStyles` and `Switch`'s `inputStyles.Thumb`. A single side (`top`, `left`) still layers over it as before.
  - Set a table cell's padding with `inlinePadding` and `blockPadding`: a raw `paddingInline` or `paddingBlock` in the table's `cellStyles`, or a `paddingBlock` in its `headerCellStyles`, no longer replaces the cell's own.
  - An `outlineOffset` on its own in a table's `styles` for `Resizer`, `DropIndicator`, `RowFocusRing` or `FocusRing` no longer moves their ring: pass the whole `outline` with its `/ offset`.

- [#1868](https://github.com/cube-js/cube-ui-kit/pull/1868) [`f848457ea`](https://github.com/cube-js/cube-ui-kit/commit/f848457ea6a5975016b1ec2761decba9421b821e) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` and `DataTable`: a header cell no longer changes its fill on hover. A sortable header still previews its sort arrow, and a header whose column menu is open keeps its fill.

- [#1860](https://github.com/cube-js/cube-ui-kit/pull/1860) [`7e611ea05`](https://github.com/cube-js/cube-ui-kit/commit/7e611ea053c595618ae0901682d0dbff78cf31e9) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` and `DataTable`: a `plain` table (the default shape) no longer paints a frame. Its toolbar, footer, scrollbar gutter and the room beside or below its columns and rows show whatever the table sits on, and the toolbar has no line under it, so a toolbar on a `#surface-2` page no longer sits on a white band. The header, the rows and the empty or error state keep their own fills. A `card` table keeps its surface and the toolbar's line. To keep the old look in `plain` shape, pass `fill="#surface"`, and on `ItemTable` also `toolbarStyles={{ border: '1bw #border bottom' }}`.

- [#1880](https://github.com/cube-js/cube-ui-kit/pull/1880) [`82a095498`](https://github.com/cube-js/cube-ui-kit/commit/82a095498cb74801ff546620aefaec419b112293) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` and `DataTable`: a tree (`getRowChildren`) whose row keys are numbers, such as numeric `id`s or rows with no `id`, now works by those keys: the arrow keys expand and collapse its rows, `expandedKeys` and `defaultExpandedKeys` expand them, and `onExpand` is called; in `ItemTable`, a client search opens the rows above a match, a row in `disabledKeys` stays collapsed, and focus follows a keyboard drag's drop target. Pass the keys as the rows give them: a string `'1'` no longer stands in for the key `1`.

- [#1879](https://github.com/cube-js/cube-ui-kit/pull/1879) [`42eed1930`](https://github.com/cube-js/cube-ui-kit/commit/42eed1930b77b4041618ee0098138d8ea40c4a59) Thanks [@tenphi](https://github.com/tenphi)! - `Tabs`: the "All tabs" trigger (`showTabPicker`) and `clear` `Tabs.Action` buttons now take a button's default border radius in every strip but `file`, instead of a square hover and focus ring beside rounded tabs. `clear` is the default action type in `narrow` and `radio` strips, so this also rounds their actions without a `type` and a `narrow` strip's scroll arrows. In a `chip` strip the trigger and actions now match the chips. `file` strips keep their square, divided buttons. An app that rounded these controls itself, with `radius` on the action or a style aimed at the picker's trigger, can drop that override.

- [#1874](https://github.com/cube-js/cube-ui-kit/pull/1874) [`56fa5a1c3`](https://github.com/cube-js/cube-ui-kit/commit/56fa5a1c3e9a0d0011885e37885531a1ea93447e) Thanks [@tenphi](https://github.com/tenphi)! - `Tabs`: a tab rename that ends because the user tabs or clicks away still commits, and no longer pulls focus back to the renamed tab. Enter and Escape return focus to the tab as before.

- [#1869](https://github.com/cube-js/cube-ui-kit/pull/1869) [`9a03a14ac`](https://github.com/cube-js/cube-ui-kit/commit/9a03a14acf9c0531b59aca1be31e9f9deaf58d1a) Thanks [@tenphi](https://github.com/tenphi)! - `Tabs` keeps focus in the title's input when a rename starts from a tab's menu or context menu, so on iOS the on-screen keyboard opens, as it already did for a double-tap on the title. The tab list used to move focus from the input to the tab button in the same tap: the input got it back a frame later, which iOS doesn't count as part of the tap, so the field stayed selected with no keyboard.

- [#1881](https://github.com/cube-js/cube-ui-kit/pull/1881) [`e6760d9e0`](https://github.com/cube-js/cube-ui-kit/commit/e6760d9e0f02d30ba17af86ddb6d56c2ac73e353) Thanks [@tenphi](https://github.com/tenphi)! - `TooltipProvider` with a render-function child, `ItemBadge` with a `tooltip` and `CopySnippet` with `showTooltip`: on a touch screen, a tap on the trigger now toggles the tooltip. A second tap, a tap on the tooltip or anywhere else, or `Escape` closes it. The tap still reaches the trigger's own `onClick` and the handlers around it, and a `<label>` around it still checks its checkbox or focuses its field. A tap that lands in a control — the trigger itself, such as an `ItemAction`, or a button, link, list option, menu item, tab or focusable table row inside or around it, such as `CopySnippet`'s copy button — opens nothing and runs that control's action. Mouse, hover, focus, `isOpen`, `defaultOpen` and `onOpenChange` work as before; a focus-only tooltip (`trigger="focus"`), a disabled one and one with no `title` take no tap.

## 0.238.0

### Minor Changes

- [#1854](https://github.com/cube-js/cube-ui-kit/pull/1854) [`92f666414`](https://github.com/cube-js/cube-ui-kit/commit/92f666414fbd4a0bdebb29f92c68b87d4607a629) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` and `DataTable`: a column header now follows `column.align`, so its title lines up with the values below it, centred or at the end, where it used to stay at the start. A `DataTable` `number` column's title moves to the end with its numbers. The sort arrow now sits beside the title instead of at the cell's far end: after the title, or before it in an end-aligned column (`↑ Orders`), so that title stays flush with the numbers. The header's `actions` and column menu `⋮` stay at the cell's end in every alignment. In an end-aligned column, auto-hidden ones take no room until they show, so the title lines up with the numbers at rest and makes room for them on hover. On a device without hover, auto-hidden header actions now show at rest, as row actions do. `header.suffix` and `header.rightIcon` now follow the title, the suffix before the arrow and the icon after it. `header.styles` now styles the title only, not the actions: use `autoHideActions` to show or hide them. **Breaking:** `header.align` is removed: delete it, as `column.align` now aligns the header and the values together.

### Patch Changes

- [#1853](https://github.com/cube-js/cube-ui-kit/pull/1853) [`f2e555108`](https://github.com/cube-js/cube-ui-kit/commit/f2e55510832440580e80c0975d680298acaba154) Thanks [@tenphi](https://github.com/tenphi)! - `Calendar`, `RangeCalendar` and the calendars of `DatePicker`, `DateRangePicker`, `DateRangeSeparatedPicker` and `WeekPicker`: a day shows the focus ring only while it holds keyboard focus. A pointer press, a range drawn with the pointer, or a calendar opened with a pointer click no longer shows it.

- [#1852](https://github.com/cube-js/cube-ui-kit/pull/1852) [`e0a438668`](https://github.com/cube-js/cube-ui-kit/commit/e0a438668dff391fe33ebeb2e8f8121594cfa636) Thanks [@tenphi](https://github.com/tenphi)! - `MonthPicker`, `QuarterPicker` and `YearPicker`, and the month and year lists of the day calendar: the period that holds keyboard focus now shows the focus ring, the same one a focused day shows. A pointer press doesn't show it.

- [#1858](https://github.com/cube-js/cube-ui-kit/pull/1858) [`466606341`](https://github.com/cube-js/cube-ui-kit/commit/466606341a7aff8df6a0e4506a76709d18d060f1) Thanks [@tenphi](https://github.com/tenphi)! - `MonthPicker`, `QuarterPicker` and `YearPicker`, and the month and year lists in the calendars of `DatePicker`, `DateRangePicker`, `DateRangeSeparatedPicker` and `WeekPicker`, keep keyboard focus inside the picker, so Escape still closes it. A year or decade arrow that turns disabled while it holds focus hands focus to the period list, as React Aria's calendar does for days. Paging, an arrow key or opening the picker past `minValue`/`maxValue` lands on the first or last allowed period instead. A period that can't be picked is now `aria-disabled` and stays focusable, as an unavailable day is, instead of natively `disabled`: a jest-dom or Vitest `toBeDisabled()` check on one should check `aria-disabled` instead (Playwright's `toBeDisabled()` counts both).

- [#1850](https://github.com/cube-js/cube-ui-kit/pull/1850) [`381153a1e`](https://github.com/cube-js/cube-ui-kit/commit/381153a1ebd141a1c4cad2fc0632146cfd1f6059) Thanks [@tenphi](https://github.com/tenphi)! - `MonthPicker` and `QuarterPicker`: the year arrows, the year list and the decade arrows no longer disable a year whose first month or quarter is unavailable while later ones are not. A year, or a decade, is out of reach only when every period inside it is unavailable or outside `minValue`/`maxValue`. `YearPicker`'s decade arrows follow the same rule.

- [#1856](https://github.com/cube-js/cube-ui-kit/pull/1856) [`91916f0c7`](https://github.com/cube-js/cube-ui-kit/commit/91916f0c7cd8e7fc1be61066ca7d18ebd2a16aad) Thanks [@tenphi](https://github.com/tenphi)! - A list, menu, popover or tooltip opened in a modal, fullscreen or tray `Dialog` that sits over another one now stays readable to screen readers. Before, the dialog underneath hid it with `aria-hidden`, so a screen reader couldn't reach its options and role queries in tests didn't find them.

- [#1854](https://github.com/cube-js/cube-ui-kit/pull/1854) [`92f666414`](https://github.com/cube-js/cube-ui-kit/commit/92f666414fbd4a0bdebb29f92c68b87d4607a629) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` and `DataTable`: every part in `styles` now reaches the table. `styles.HeaderCell` and `styles.HeaderGroupCell`, and `DataTable`'s `styles.Table`, used to be dropped without a trace, and `styles.Cell`, `styles.HeadRow`, `styles.Body` and `styles.Row` were dropped whenever the matching prop (`cellStyles` or a column `color`, `headerStyles`, `bodyStyles`, `rowStyles`) was set. They now merge key by key: those props still win where both set the same property, and a `preset` in `styles` wins over the table's default one.

- [#1855](https://github.com/cube-js/cube-ui-kit/pull/1855) [`4efa6d319`](https://github.com/cube-js/cube-ui-kit/commit/4efa6d319a9b904446dd6827f5749655f2da9a48) Thanks [@tenphi](https://github.com/tenphi)! - `Tag`: on a touch screen, a tap now toggles a tooltip of the Tag's own (a string, or an object with a `title` and no `auto: true`), as on a plain `InfoBadge`. A second tap, a tap on the tooltip or anywhere else, or `Escape` closes it, and a React press handler or a `<label>` around the Tag no longer takes the tap; a listener added natively on an ancestor, such as a data grid's row click, still gets it. The automatic tooltip of a cut-off label, a tap on the close button and a mouse click work as before.

- [#1857](https://github.com/cube-js/cube-ui-kit/pull/1857) [`f1f7c0c7e`](https://github.com/cube-js/cube-ui-kit/commit/f1f7c0c7e1c9ea538a25a459e81f0812609dfffc) Thanks [@tenphi](https://github.com/tenphi)! - Takes Tasty 3.25.0 and Glaze 3.5.2. What can change in your own Tasty code:

  - `gap: '1x 2x'` on a block no longer renders an invalid `margin-bottom`, and `rowGap` and `columnGap` render with `gap` in one declaration.
  - A state map with several width or height ranges renders one merged range per rule.
  - `isDisabled`, `isHidden` and `isChecked` also reach a component passed as `as`.
  - `tasty({ … })` now applies its `className`, `style`, `theme` (as `data-theme`) and `mods` options, which it used to drop or render as raw attributes. In `tasty(Base, { … })`, `mods` and `tokens` merge under the instance's key by key instead of being replaced.
  - In both forms, an instance prop passed as `undefined` keeps the option of the same name: a wrapper that forwards an unset `type` to `tasty(Button, { type: 'primary' })` now stays primary.
  - `overflow` has its own style handler: truncating `textOverflow` with `scrollbar: 'always'` gives `overflow: hidden` without a scrollbar gutter. A custom style handler that replaces a built-in one works differently: see 3.24.0 and 3.25.0 in [Tasty's changelog](https://github.com/tenphi/tasty/blob/main/CHANGELOG.md).

- [#1857](https://github.com/cube-js/cube-ui-kit/pull/1857) [`f1f7c0c7e`](https://github.com/cube-js/cube-ui-kit/commit/f1f7c0c7e1c9ea538a25a459e81f0812609dfffc) Thanks [@tenphi](https://github.com/tenphi)! - For coding agents: Tasty's and Glaze's harness tools now run each package's own command, so they need `@harnesspm/cli` 0.24.0 or later. An older one skips them with a warning. Tasty adds `tasty:config` and `tasty:config-sync`, and its rule now tells agents to use only the names `tasty:config` lists. UI Kit sets its tokens and typography presets in `<Root>`, not in `configure()`, so with UI Kit's `--setup`, `tasty:config` lists only UI Kit's states and recipes, and `tasty:config-sync` reports UI Kit's tokens and presets as not defined at runtime. UI Kit's patch of Tasty's "Checking styles" says both tools take that `--setup` and that those names stay. An app that replaces "Checking styles" with a patch of its own, as Cube Cloud does, should carry that bullet (the last one in `harness/dev.harnesspm/patches/tasty-usage.patch.md`) into it.

## 0.237.0

### Minor Changes

- [#1848](https://github.com/cube-js/cube-ui-kit/pull/1848) [`dc5904ab6`](https://github.com/cube-js/cube-ui-kit/commit/dc5904ab67f44718680b7df7e3d2b5f8d70ceb5b) Thanks [@tenphi](https://github.com/tenphi)! - `Tabs` with many tabs are easier to navigate. The tab picker's button shows a list icon instead of `⋮`, which read as "more actions", and is named "All tabs" in a tooltip and for screen readers. Its accessible name was "Select tab": update tests that find the button by that name, and replace a `tabs.selectTab` translation override with `tabs.allTabs`. The scroll arrows show their names in tooltips, and their labels are now translated, as is the tab list's default name, "Tabs". A vertical mouse wheel over a horizontal strip that overflows scrolls the tabs sideways; the wheel goes on to the page when the strip can't move further that way.

### Patch Changes

- [#1844](https://github.com/cube-js/cube-ui-kit/pull/1844) [`602248d1c`](https://github.com/cube-js/cube-ui-kit/commit/602248d1c01239f037741b0c92b8e3d937f6b553) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable`: a card table whose columns end short of its frame, after a resize narrows a column or when fixed or `maxWidth`-capped widths add up to less than the frame, now draws the column rule after its last column, so the grid's right edge stays closed. Its last cell no longer takes the frame's rounded bottom-right corner there, in `ItemTable` too.

  `DataTable` and `ItemTable`: resizing a table that fills its frame no longer leaves it a pixel or two short of the frame or scrolling a pixel sideways, and a resize that comes back to where it started gives the table back its width. The flexible columns the first resize fixes in place now keep their total width.

- [#1849](https://github.com/cube-js/cube-ui-kit/pull/1849) [`f8817d096`](https://github.com/cube-js/cube-ui-kit/commit/f8817d096693aa113f74e3f1e187c5d06479629c) Thanks [@tenphi](https://github.com/tenphi)! - `ColorPicker` no longer shows its trigger's tooltip while its color popover is open, where it covered the editor. It shows again once the popover closes.

- [#1847](https://github.com/cube-js/cube-ui-kit/pull/1847) [`e2aa3d8a0`](https://github.com/cube-js/cube-ui-kit/commit/e2aa3d8a0adc817594078eca06676049c2feab25) Thanks [@tenphi](https://github.com/tenphi)! - An open submenu of an inline `Menu` (one with no `MenuTrigger`) now closes on a press on a `Button` or `ItemButton` outside it, after the button's own press runs, and on a press inside a `useContextMenu` target, as a press on plain content already closed it. A submenu under a `MenuTrigger` or a context menu keeps its behavior.

- [#1848](https://github.com/cube-js/cube-ui-kit/pull/1848) [`dc5904ab6`](https://github.com/cube-js/cube-ui-kit/commit/dc5904ab67f44718680b7df7e3d2b5f8d70ceb5b) Thanks [@tenphi](https://github.com/tenphi)! - The `no-redundant-default-prop` lint rule no longer reports a translated default written out in English as redundant: `CommandMenu` `searchPlaceholder` and `emptyLabel`, `CopySnippet` `title`, `FilterPicker` `selectAllLabel` and `TextInputMapper` `actionLabel`. The autofix removed them, which changed the text in every other locale.

- [#1848](https://github.com/cube-js/cube-ui-kit/pull/1848) [`dc5904ab6`](https://github.com/cube-js/cube-ui-kit/commit/dc5904ab67f44718680b7df7e3d2b5f8d70ceb5b) Thanks [@tenphi](https://github.com/tenphi)! - `Select`, `Picker` and `FilterPicker` no longer show their trigger's tooltip while their list is open, where it covered the options. It shows again once the list closes.

- [#1846](https://github.com/cube-js/cube-ui-kit/pull/1846) [`e98c8b784`](https://github.com/cube-js/cube-ui-kit/commit/e98c8b784b7cd9a84c6fd50092faf8fd86edcf31) Thanks [@tenphi](https://github.com/tenphi)! - `Form.Submit`, `DialogForm`'s submit button included, keeps focus while it submits. It still shows its loading state and ignores presses, but no longer goes natively disabled, which dropped focus out of the dialog: Escape reaches a `DialogForm` again mid-submit, and dismissing it cancels the submission, while a screen reader's focus stays in the dialog. A caller's own `isLoading` now adds to the submission's loading state instead of replacing it. A test that expects a submitting `Form.Submit` to be `disabled` should check `aria-busy="true"` or `aria-disabled="true"` instead.

- [#1847](https://github.com/cube-js/cube-ui-kit/pull/1847) [`e2aa3d8a0`](https://github.com/cube-js/cube-ui-kit/commit/e2aa3d8a0adc817594078eca06676049c2feab25) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable` and `ItemTable`: a card table, or one with a footer, whose rows end above the bottom of its frame (a short last page, a short result in a fixed-height table) now draws the separator under its last row, so the grid's bottom edge stays closed, and its last row's outer cells no longer take the frame's rounded corners. A table whose rows reach the frame or scroll keeps leaving that edge to the frame or the footer.

## 0.236.1

### Patch Changes

- [#1842](https://github.com/cube-js/cube-ui-kit/pull/1842) [`4ac9731d9`](https://github.com/cube-js/cube-ui-kit/commit/4ac9731d9052a7a1baec8cb1ae3260a51d870bec) Thanks [@tenphi](https://github.com/tenphi)! - An open popover now closes on a press inside a `useContextMenu` target, such as a table with a menu per row, as an open menu already did: a popover `Dialog` and the pickers built on it (`Picker`, `FilterPicker`, the date, period and color pickers), the list of a `Select`, `ComboBox`, `TagInput`, `SearchComboBox` or `CommandTextArea`, and a `DateRangePicker`'s calendar. The press still reaches the target. A popover trigger inside the target still opens its own popover in place of the open one, and a `data-popover-keep` element inside it still keeps the popover open.

- [#1840](https://github.com/cube-js/cube-ui-kit/pull/1840) [`c7f669c4d`](https://github.com/cube-js/cube-ui-kit/commit/c7f669c4d6693b0cb4632602e0766f0d970f8946) Thanks [@tenphi](https://github.com/tenphi)! - Upgrade `react-aria` to 3.54.0, `react-stately` to 3.52.0 and `@react-types/shared` to 3.37.1. On macOS, React Aria now stops Enter's native activation itself, so Enter on a `Select` option still selects it once and closes the list without reopening it or pressing a button that focus moves to, while Control+Enter still opens a context menu. `Select` drops its own handling for this.

  Other changes that come with the upgrade: typing the same letter again in a list (`Select`, `ListBox`, `Menu` and the pickers) moves to the next item that starts with it, as native selects do. An `onKeyDown` or `onKeyUp` on `DateInput`, `TimeInput`, `DatePicker`, `DateRangePicker`, `DateRangeSeparatedPicker` or the period pickers now stops the key from bubbling unless it calls `e.continuePropagation()`, as on text fields. `Escape` and `Tab` still reach a surrounding dialog or popover unless the `onKeyDown` prevents them; a prevented `Tab` now stays at the field instead of moving focus. `Select` no longer accepts `excludeFromTabOrder`, which React Aria removed from its select props: it never took the trigger out of the tab order.

- [#1843](https://github.com/cube-js/cube-ui-kit/pull/1843) [`be0623aae`](https://github.com/cube-js/cube-ui-kit/commit/be0623aaee75854880e4e58a92b678b71f791f0d) Thanks [@tenphi](https://github.com/tenphi)! - An open submenu no longer closes when its parent menu's list, or another element around its trigger, scrolls, as React Aria's submenus don't. A menu can scroll its own list a few pixels as the submenu takes focus, so a click on a submenu trigger soon after its menu opened could open the submenu and close it at once.

## 0.236.0

### Minor Changes

- [#1835](https://github.com/cube-js/cube-ui-kit/pull/1835) [`0f27179dc`](https://github.com/cube-js/cube-ui-kit/commit/0f27179dc8bfe0ffd5e59b7cbd62b05049a71918) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** the form types drop the `Modern` prefix, now that there is one form engine, and an input's `form` prop takes only a controller.

  - Removed: `ModernFormProps` and `ModernDialogFormProps`. Use `CubeFormProps` and `CubeDialogFormProps`.
  - Renamed: `ModernValidationRule` → `FormValidationRule`, `ModernValidationContext` → `FormValidationContext`, `ModernValidationResult` → `FormValidationResult`, `ModernFieldValidationResult` → `FormFieldValidationResult`, `ModernFieldState` → `FormFieldState`, `ModernFormState` → `FormState`, `ModernSubmitContext` → `FormSubmitContext`, `ModernSubmitFailure` → `FormSubmitFailure` and `ModernSubmitResult` → `FormSubmitResult`.
  - The `form` prop of inputs is typed `FormController` instead of `any`. Passing anything else, such as a native form id or `null`, is now a type error. To detach an input from its form, pass `form={undefined}`. At runtime an input still ignores a value that is not a controller.
  - The Form guide in Storybook moved from "Forms/ModernForm" to "Forms/Form Guide".

- [#1832](https://github.com/cube-js/cube-ui-kit/pull/1832) [`a10b444ab`](https://github.com/cube-js/cube-ui-kit/commit/a10b444abc60e6c88e67f548e67aa052a778a052) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** the original form engine, created with `Form.useForm()`, is removed. Every form now runs on the controller from `Form.useController()`.

  - `<Form>` and `DialogForm` require a `form` controller, and throw without one. Seed values with `Form.useController({ defaultValues })`: `<Form>` no longer takes `defaultValues`.
  - `Field` is now presentational: a label, a description and messages around content that is not an input, such as a read-only value or a code snippet. It no longer takes `name`, `rules`, `defaultValue` or `form`, and binds nothing. Around a built-in input, put those props on the input itself: `<Select name="kind" label="Kind" />` instead of `<Field name="kind" label="Kind"><Select /></Field>`. A custom control binds with `useFieldProps` and `wrapWithField`.
  - A form with no inputs, such as a confirmation `DialogForm`, now submits. The controller used to refuse it as invalid without calling `onSubmit`.
  - `Form.Submit` and `Form.Reset` outside a form render a plain submit or reset button; `Form.SubmitError` renders nothing there.
  - Removed: `Form.useForm` and `useForm`, `Form.Item` (put `name`, `rules` and the rest on the input; `Field` only wraps non-input content), `useField` (use `useFieldProps`), `FormContext` (use `Form.useControllerContext` for the controller, `useFormProps` for the form's layout props, and `useProviderProps` for its `isDisabled`, `isReadOnly`, `isInvalid` and `isValid`), the `CubeFormInstance`, `Fields`, `UseFieldParams` and `FieldReturnValue` types, and the `cubeInputType` statics on inputs.
  - Types: `CubeFieldProps` is no longer generic and holds only the presentational props, `Field` takes no function as its child, and `FormScopeMask`'s `value` is a `FormScopeValue` (`isRequired`, `isInvalid`, `isValid`, `isDisabled`).
  - `CubeFormProps` and `CubeDialogFormProps` are the prop types of `Form` and `DialogForm`.

  The [upgrade guide](https://github.com/cube-js/cube-ui-kit/blob/main/src/components/Form/form-migration.md) maps each removed method to the controller and lists the behavior that changes, such as a cleared `NumberInput` holding `null` instead of `NaN`.

### Patch Changes

- [#1836](https://github.com/cube-js/cube-ui-kit/pull/1836) [`62c7cc19a`](https://github.com/cube-js/cube-ui-kit/commit/62c7cc19a5e960cb0b3429915922324506272dc1) Thanks [@tenphi](https://github.com/tenphi)! - `DialogForm` in a retained dialog (`hideOnClose`) now reopens clean after a submit or dismissal from a focused field: the field's late blur no longer marks it touched and shows a validation error in the next session.

- [#1837](https://github.com/cube-js/cube-ui-kit/pull/1837) [`d326c7bc6`](https://github.com/cube-js/cube-ui-kit/commit/d326c7bc6492fb3dbf00da7072df0fd63f1b237b) Thanks [@tenphi](https://github.com/tenphi)! - In Safari and other WebKit browsers, ⌘+Enter or Ctrl+Enter on a link item in `CommandMenu`, `Menu` or `SearchComboBox` now opens the link in a new tab, as do Shift+Enter and Option+Enter. Before, Safari opened nothing and other WebKit browsers loaded the link in the same tab. In Safari on Mac, choosing a `SearchComboBox` suggestion that opens natively (another site, a new tab or a download, an `@` route, or any link when `Root` has no navigation adapter) with Enter or a click now opens it.

## 0.235.0

### Minor Changes

- [#1831](https://github.com/cube-js/cube-ui-kit/pull/1831) [`1d5a8de02`](https://github.com/cube-js/cube-ui-kit/commit/1d5a8de02ec20851642ab480cfbe931fa2788736) Thanks [@tenphi](https://github.com/tenphi)! - `Menu`, `CommandMenu` and `SubMenuTrigger` pass a second argument to `onAction`: `{ opensElsewhere }`, `true` when the browser opened a link item in another tab or window, or downloaded it (a Cmd/Ctrl-, Shift- or Alt-click, a modified `Enter` or `Space`, or the item's own `target`, `!` prefix on `to` or `download`), and `false` for every other activation. A surface that closes after an action can check it and stay open, as the user is still on the page. The `MenuActionDetails` type is exported. A test that asserts the exact arguments of an `onAction` mock, such as `toHaveBeenCalledWith('copy')`, now needs the second one: `toHaveBeenCalledWith('copy', { opensElsewhere: false })`.

- [#1831](https://github.com/cube-js/cube-ui-kit/pull/1831) [`1d5a8de02`](https://github.com/cube-js/cube-ui-kit/commit/1d5a8de02ec20851642ab480cfbe931fa2788736) Thanks [@tenphi](https://github.com/tenphi)! - `SearchComboBox.Item` takes `to` or `href` (with `navigationOptions`, `target`, `rel`, `download`, `ping`, `referrerPolicy` and `hrefLang`), as `Menu.Item` does, so a search field can open what it finds. Picking such a suggestion with a click or `Enter` routes it through the app's navigation adapter, then fires `onSelect` and clears the input. Its row is a real link: Cmd/Ctrl-, Shift- or Alt-click, a middle click and Cmd/Ctrl/Shift/Alt+`Enter` open it natively (a new tab, a new window or a download) without `onSelect`, leaving the text and the list, and a right click shows the link's context menu. Controls that hold a value (ListBox, ComboBox, Select, Picker and their filtering variants) still drop destinations, including those of a `SearchComboBox.Item` placed in them. `CubeSearchComboBoxItemProps` is exported.

### Patch Changes

- [#1833](https://github.com/cube-js/cube-ui-kit/pull/1833) [`8db18b989`](https://github.com/cube-js/cube-ui-kit/commit/8db18b9892e4ad3f7eec391ef528cde1165b82df) Thanks [@tenphi](https://github.com/tenphi)! - A `ListBox` option whose measured height changes on every read no longer takes the page down. A list re-measured its options after each of its own re-renders, so such an option re-rendered it again and again until React threw "Maximum update depth exceeded". The re-render a measure causes now measures only the options it adds. New options and options that grow are still placed before the first paint, as before, and the list's resize observer picks up any later change. This covers `ListBox` and the components built on it, such as `FilterListBox`, `Picker`, `FilterPicker` and `ComboBox`.

- [#1831](https://github.com/cube-js/cube-ui-kit/pull/1831) [`1d5a8de02`](https://github.com/cube-js/cube-ui-kit/commit/1d5a8de02ec20851642ab480cfbe931fa2788736) Thanks [@tenphi](https://github.com/tenphi)! - `Menu` and `CommandMenu` no longer treat Ctrl as a new-tab key on macOS, where it isn't one: Ctrl+Enter on a link item there followed the link with a full page load in the current tab, skipping the app's router and its prompts. It now routes the link in place, as `Enter` does, and `onAction` reports `opensElsewhere: false`. `SearchComboBox` link suggestions follow the same rule. Ctrl+click on a Mac still opens the link's context menu without activating the item.

- [#1822](https://github.com/cube-js/cube-ui-kit/pull/1822) [`4facf049f`](https://github.com/cube-js/cube-ui-kit/commit/4facf049fcd28908fbb14d5cdbe255cd6a77168f) Thanks [@tenphi](https://github.com/tenphi)! - Disabled controls are now neutral grey in every theme and type, instead of a faded copy of the brand or status color. A disabled primary `Button` shows a light grey chip with a grey label instead of a lavender chip with a white label; disabled danger, success, warning and note buttons and menu items lose their tints, and so does the `FileInput` button; outline, clear and link labels lose their lilac tint. A selected disabled control keeps its selected chip and shows its selection with a grey label a step stronger than its siblings'. Disabled labels keep their contrast against the page in light and dark, and high contrast now strengthens disabled labels and the solid controls' disabled chip. Token names are unchanged: `#disabled`, `#disabled-surface-text` and the `#accent-disabled-*` tokens of the default, primary, purple and status themes now resolve to neutral greys; the `special` theme keeps its own disabled pair.

- [#1828](https://github.com/cube-js/cube-ui-kit/pull/1828) [`e077e4aab`](https://github.com/cube-js/cube-ui-kit/commit/e077e4aab80c8803006e47097775f723472f7267) Thanks [@tenphi](https://github.com/tenphi)! - A submenu opened by a click no longer reopens by itself when it is closed right away, such as with `Escape` within 200 ms of the pointer entering its item: opening it now ends the hover delay, as React Aria's submenus do.

## 0.234.0

### Minor Changes

- [#1813](https://github.com/cube-js/cube-ui-kit/pull/1813) [`7f3bd56fe`](https://github.com/cube-js/cube-ui-kit/commit/7f3bd56fee5b93bed272e162552467d51a632dd7) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable`: the new `autoHideRowActions` prop hides each row's `⋮` trigger until the row is hovered or holds focus, or the menu it opened is open. A device without hover always shows it, and a hidden trigger keeps its place, its tab stop and its accessible name.

- [#1816](https://github.com/cube-js/cube-ui-kit/pull/1816) [`509481c4e`](https://github.com/cube-js/cube-ui-kit/commit/509481c4e7779e186e56285f098e86632e8ebcb4) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable`: `ItemTable.RowAction` is an icon action for a row, in a column's `render` or in the new `primaryRowAction` prop, which puts one just before the row's `⋮`: the actions column grows by one action, and a row without one keeps its `⋮` in place. Under `autoHideRowActions` every `RowAction` hides and shows with the `⋮`, unless it sets `autoHide={false}`. In a row the arrow keys stop on, a `RowAction` is in the tab order only while that row holds the table's tab stop, as the `⋮` is; elsewhere it keeps the natural tab order. A disabled row disables it. The actions column is now always pinned to the end. In `ItemTable` and `DataTable` a pinned column's edge shows only while the table scrolls sideways, and Tab to a header or a control under a pinned column scrolls it clear.

- [#1814](https://github.com/cube-js/cube-ui-kit/pull/1814) [`ceb73d4f7`](https://github.com/cube-js/cube-ui-kit/commit/ceb73d4f7be904ecbe72d3ec2b7d38dc638b8bf2) Thanks [@tenphi](https://github.com/tenphi)! - `NavTabs` now wears the `chip` tab look in place of the `default` one: no sliding accent underline, and the current item is a chip with `Item`'s neutral selected fill and a full-contrast label, as a selected `Tabs type="chip"` tab is. Items sit `.5x` apart in a horizontal strip, and the `type` mod on the strip and its items reads `chip`. A theme that re-declared `#primary-accent-text` or `#primary-accent-surface` for the current item now re-declares `#surface-text`; `#primary-accent-text` still colors the focus ring.

- [#1810](https://github.com/cube-js/cube-ui-kit/pull/1810) [`21190efb9`](https://github.com/cube-js/cube-ui-kit/commit/21190efb90ee3387302bbc2bc2ed14721b45b7d1) Thanks [@tenphi](https://github.com/tenphi)! - `Tabs` takes a new `type="chip"`: the `default` look without the accent highlight. A chip strip draws no selection indicator, and the selected tab is a chip with `Item`'s neutral selected fill and a full-contrast title, as a selected menu item is. Sizes, actions and placements match `default`; in a horizontal strip the chips sit `.5x` apart. The other types don't change.

### Patch Changes

- [#1818](https://github.com/cube-js/cube-ui-kit/pull/1818) [`ea4eeb1c2`](https://github.com/cube-js/cube-ui-kit/commit/ea4eeb1c2d0df926b7468421076bd3f36973efa9) Thanks [@tenphi](https://github.com/tenphi)! - `Layout.Panel` reports a keyboard resize and a clamp to its host's bounds through `onSizeChange` and `sizeStorageKey` from the key press or the clamp, not during render, so a consumer that sets state in `onSizeChange` no longer gets React's "Cannot update a component while rendering a different component" error.

- [#1815](https://github.com/cube-js/cube-ui-kit/pull/1815) [`dcf506784`](https://github.com/cube-js/cube-ui-kit/commit/dcf506784ee8b3b361c8f2d971cd1ebf57579904) Thanks [@tenphi](https://github.com/tenphi)! - Popovers now fade and scale in both directions out of their trigger: popover dialogs, menus and submenus, `Picker`, `FilterPicker` and the date pickers' calendars, and the lists of `Select`, `ComboBox`, `SearchComboBox`, `TagInput` and `CommandTextArea`. One placed below a trigger's start grows down and toward the end, one centered below a trigger grows down and to both sides, and a flipped or shifted one still grows from its trigger. The lists no longer slide in. Opening and closing use a decelerating curve, so a popover looks open early and is mostly gone early on close; the durations don't change. `Tooltip` is unchanged. An `autoSize` `TextArea` or `CommandTextArea`, the room a `TagInput` with `tagPlacement="inside"` keeps for its buttons, and a `width: 'content'` table column, or one fitted to its content from its resizer, now measure their width in layout pixels, so they size correctly inside a scaled ancestor such as a zoomed canvas.

- [#1817](https://github.com/cube-js/cube-ui-kit/pull/1817) [`d7bf459a0`](https://github.com/cube-js/cube-ui-kit/commit/d7bf459a06491f58aa669d8762409e526cb590cb) Thanks [@tenphi](https://github.com/tenphi)! - Trays now slide up out of the bottom edge as they open and back down as they close, while they fade: a `DialogTrigger` or `DialogContainer` with `type="tray"`, a `DialogTrigger` or `MenuTrigger` with `mobileType="tray"` on a phone, and a `Layout.Panel` shown as a tray. They use the decelerating curve popovers use, so a tray is mostly in place early and mostly gone early on close; the duration doesn't change. With reduced motion a tray only fades, as before. A popover, menu or list opened from inside a tray, a modal or a popover while that one is still moving in now moves to its trigger once the motion ends, instead of staying where the trigger was, which for a tray was off screen.

## 0.233.0

### Minor Changes

- [#1802](https://github.com/cube-js/cube-ui-kit/pull/1802) [`6fbbac048`](https://github.com/cube-js/cube-ui-kit/commit/6fbbac048d931b3e3f74b1f57e60f22ed5a9852c) Thanks [@tenphi](https://github.com/tenphi)! - `useContextMenu` takes a `closeOnTargetPress` option for a list, grid or table that is one target with a menu per item: a primary press inside the target closes the open menu, as a press outside does, and the element pressed still gets the press. A press inside the menu never closes it, a right-click, Ctrl+click on a Mac, a long press and the menu keys still move it as without the option, and a control marked `data-popover-keep`, such as a `⋯` that opens the menu itself, keeps it open.

### Patch Changes

- [#1805](https://github.com/cube-js/cube-ui-kit/pull/1805) [`caeee20aa`](https://github.com/cube-js/cube-ui-kit/commit/caeee20aa891d436804c9d990add56a37b57339b) Thanks [@tenphi](https://github.com/tenphi)! - The automatic overflow tooltip of `Button`, `Item` and the other components that show one no longer sets `aria-describedby` on its trigger, so a screen reader reads a cut-off label once instead of twice. A tooltip with a title you set still describes its trigger.

- [#1806](https://github.com/cube-js/cube-ui-kit/pull/1806) [`5eefea4da`](https://github.com/cube-js/cube-ui-kit/commit/5eefea4da5cb22d41e6970d802fe39b6298fd795) Thanks [@tenphi](https://github.com/tenphi)! - Focus rings drawn with `#focus` (table cells, column resizers and color swatches) now reach 3:1 contrast in every scheme against the table's row fills (`#surface`, `#surface-2`, `#surface-3`) and a selected cell on each, and the focus rings of `ListBox`, `FilterListBox`, `CopySnippet`, `CopyPasteBlock` and `DateRangeSeparatedPicker` use the Items' ring color, `#primary-accent-text`, instead of `#purple-03`, which fell below 3:1 in dark mode.

- [#1805](https://github.com/cube-js/cube-ui-kit/pull/1805) [`caeee20aa`](https://github.com/cube-js/cube-ui-kit/commit/caeee20aa891d436804c9d990add56a37b57339b) Thanks [@tenphi](https://github.com/tenphi)! - Modern `Form`: errors set with `form.setFieldErrors()` before a field mounts now show once it mounts, and a field that unmounts and mounts again keeps its errors, as it keeps its draft value. An edit or a validation of the field replaces them, as before.

- [#1805](https://github.com/cube-js/cube-ui-kit/pull/1805) [`caeee20aa`](https://github.com/cube-js/cube-ui-kit/commit/caeee20aa891d436804c9d990add56a37b57339b) Thanks [@tenphi](https://github.com/tenphi)! - `ItemButton` and the field triggers (`Select`, `Picker`, `FilterPicker`): `actions` and the caret now sit at the row's inline end in right-to-left text, the left, instead of over the start of the label.

- [#1805](https://github.com/cube-js/cube-ui-kit/pull/1805) [`caeee20aa`](https://github.com/cube-js/cube-ui-kit/commit/caeee20aa891d436804c9d990add56a37b57339b) Thanks [@tenphi](https://github.com/tenphi)! - `ItemButton`: a click on an `ItemButton.Badge` in `actions` now presses the row when the badge has no tooltip. A badge with a tooltip keeps the pointer so its tooltip opens on hover.

- [#1806](https://github.com/cube-js/cube-ui-kit/pull/1806) [`5eefea4da`](https://github.com/cube-js/cube-ui-kit/commit/5eefea4da5cb22d41e6970d802fe39b6298fd795) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable` and `ItemTable` column headers are named by their title, and tree and group cells by their value, so screen readers no longer read the resizer, the column menu or the expand toggle as part of them. Each resizer and column menu button now names its column ("Resize column Orders", "Column menu Orders").

- [#1806](https://github.com/cube-js/cube-ui-kit/pull/1806) [`5eefea4da`](https://github.com/cube-js/cube-ui-kit/commit/5eefea4da5cb22d41e6970d802fe39b6298fd795) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable` and `ItemTable`: in Safari on high-density (Retina) screens, the footer's top border is visible again. The table's rows had covered it. A table is now a stacking context of its own (`isolation: isolate`), so the z-indexes inside it no longer compete with elements outside it.

- [#1806](https://github.com/cube-js/cube-ui-kit/pull/1806) [`5eefea4da`](https://github.com/cube-js/cube-ui-kit/commit/5eefea4da5cb22d41e6970d802fe39b6298fd795) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable`: several pinned rows on one edge now stack in order instead of covering each other, pinned-top rows stick to the top edge when the header is hidden, and the row numbers stay pinned with start-pinned columns. Each edge's pinned rows are now a `Body` of their own, so `styles.Body` also matches them. `ItemTable`: the checkbox column stays pinned with start-pinned columns, and the `⋮` row menu column with end-pinned ones.

- [#1806](https://github.com/cube-js/cube-ui-kit/pull/1806) [`5eefea4da`](https://github.com/cube-js/cube-ui-kit/commit/5eefea4da5cb22d41e6970d802fe39b6298fd795) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable` and `ItemTable`: a keyboard-focused row now draws the same focus ring as a focused cell, inside the row and above its pinned cells, on top of the row's focus fill. In forced colors, which drop that fill, the ring still marks the row.

- [#1806](https://github.com/cube-js/cube-ui-kit/pull/1806) [`5eefea4da`](https://github.com/cube-js/cube-ui-kit/commit/5eefea4da5cb22d41e6970d802fe39b6298fd795) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable` and `ItemTable`: moving between rows with the arrow keys scrolls one row at a time instead of jumping, and keeps the row clear of the sticky header and pinned rows. In a table without a height, the page or panel around it scrolls to the focused row or cell. A table also no longer pulls focus back after the user clicks elsewhere on the page.

## 0.232.0

### Minor Changes

- [#1799](https://github.com/cube-js/cube-ui-kit/pull/1799) [`4a8ba546a`](https://github.com/cube-js/cube-ui-kit/commit/4a8ba546a20af5e3aac25d6cfe7c7ed4a4f60f08) Thanks [@tenphi](https://github.com/tenphi)! - DataTable: keyboard cell navigation and the keyboard cell menu now work in tree tables. With cell selection on, or a `cellMenu`, the tab stop starts on the first row and moves between rows and their cells: on a row, `→` expands it or, on an expanded row or a leaf, moves into its first cell, `←` collapses it or moves to its parent, and the arrows, `Home` / `End` and `Page Up` / `Page Down` move between rows, unmounted ones in a virtualized tree included; on a cell the keys work as in a flat table, `←` from the first cell returns to its row, and `Shift`+`F10` or the Menu key opens the cell menu. Rows keep their level, position and expanded state for screen readers. In flat and tree tables alike, keyboard focus now stops on a group row (`isFullWidthRow`), whose one cell a screen reader reads as its label, and leaving it returns to the column you came from; ranges, `Shift` moves, copy, `aria-selected` and the cell menu still leave group rows out, and `Page Up` / `Page Down` count them. Tree tables without cell selection or a cell menu keep their row keys. In DataTable and ItemTable trees alike, a row the keyboard moves focus to now stays clear of the sticky header, and in a right-to-left layout `←` and `→` on a row follow the reading direction, each doing what the other does left to right.

### Patch Changes

- [#1800](https://github.com/cube-js/cube-ui-kit/pull/1800) [`d88b55e8a`](https://github.com/cube-js/cube-ui-kit/commit/d88b55e8a359d731749974950f66c19b12d67ba3) Thanks [@tenphi](https://github.com/tenphi)! - A menu that takes its height cap from its popover or tray with `max-height: inherit` is capped again, as before 0.231.0: a tall menu in a tray, or a popover menu styled `height="initial max-content inherit"`, scrolls inside its overlay instead of running off the screen. The element 0.231.0 added between the overlay and the menu to close the menu on Tab now passes the overlay's `max-height` on.

## 0.231.0

### Minor Changes

- [#1796](https://github.com/cube-js/cube-ui-kit/pull/1796) [`9134dacba`](https://github.com/cube-js/cube-ui-kit/commit/9134dacbae7047b673eaa10ef574924628e5625c) Thanks [@tenphi](https://github.com/tenphi)! - DataTable: in a flat table with cell selection on, the grid is one stop in the tab order and the keyboard moves the active cell. The arrow keys, `Home` / `End`, `⌘/Ctrl+Home` / `End` and `Page Up` / `Page Down` move it across body and header cells, the selection follows, `Shift` grows the range, and moves past the rendered rows or columns scroll them in. The active cell keeps its place while it is scrolled out of view or a loading skeleton or an error stands in for the rows, and the cell now in its place takes over when its row is removed. Since `cellSelectionMode` defaults to `range`, sortable, menu and reorderable headers no longer take a tab stop each: `Tab` enters the grid once, at a body cell, and the arrow keys reach the headers. Selected cells carry `aria-selected`, so screen readers announce them. A new `cellMenu` prop gives every body cell a menu, with `onCellMenuAction(action, ctx)` reporting the pressed key: a click on the cell when it is the only one selected, a right-click, a long press on any cell, `Shift`+`F10` or the Menu key opens it, and `ctx.range` carries the selected range when the cell is one of several selected. With `cellSelectionMode="none"`, a `cellMenu` still makes the cells keyboard-focusable so `Shift`+`F10` reaches it; tree tables keep row focus, so their cell menu opens by pointer only. In every table (DataTable and ItemTable), cells and headers now show an inset focus ring. The `CubeTableCellMenuContext` and `CubeTableCellRange` types are exported.

- [#1794](https://github.com/cube-js/cube-ui-kit/pull/1794) [`829af9780`](https://github.com/cube-js/cube-ui-kit/commit/829af97805cc032ac366b8c57fa94a4d00c0aec2) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable` takes `isFullWidthRow` to render a body row as one cell across every column, holding the tree column's toggle, indent and label: a group label is no longer cut at its column and stays at the start of the scrollport under horizontal scroll, while the row keeps its treegrid semantics and keyboard expand and collapse, and cell ranges, copy and keyboard cell navigation step over it. The row spans the row-number column too and shows no number: row numbers count data rows only, continuous across pages. A column's new `isMergedWithPrevious` option draws its cell across consecutive rows of one group, compared in display order after sorting: a continuing cell hides its value on screen (screen readers still read it), drops the separator above it and takes its run's band, while selection, copy and sorting keep using each row's own value. In cell ranges, a copied value that reads the row index now matches what the cell shows, pinned rows included.

- [#1792](https://github.com/cube-js/cube-ui-kit/pull/1792) [`4278bf2f5`](https://github.com/cube-js/cube-ui-kit/commit/4278bf2f5e7d2daa985866d7161d8d2f03ad035e) Thanks [@tenphi](https://github.com/tenphi)! - `PrismCode` and `CopySnippet` take `language="text"` for plain values such as errors, IDs, tokens, URLs and logs. It renders the code as written: no keyword, number or markup highlighting, and a line that starts with `-` or `+` is not coloured as a diff. Before, the closest option was a code grammar such as `bash` or `html`, which coloured words like `for` as keywords and split an IP address into numbers.

- [#1795](https://github.com/cube-js/cube-ui-kit/pull/1795) [`879d66982`](https://github.com/cube-js/cube-ui-kit/commit/879d66982b95073127c8988e94806c7e2fd4920c) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` and `DataTable` columns take `width: 'content'`: the column is as wide as its header and its widest rendered cell, within `minWidth` and `maxWidth`. It is measured from the rows rendered at the time, when `data` or the columns change, and once more if web fonts were still loading then; scrolling, expanding rows, client-side paging, sorting and search, and rows appended to the end of `data` (infinite loading, a load-more) keep the width, and a longer value that comes into view later is cut, with its tooltip. Any other change to `data`, such as a new server page, sort or search, is measured again from the rows rendered then. With `isVirtualized={false}` every row is measured. A double-click on a column's resize handle, or Enter on it, fits that column to its content and reports the width through `onColumnResize`, as a drag does.

  Resizing has one floor: a drag, the arrow keys, Home and a fit all stop at a column's declared `minWidth`, else 40px or a narrower px `width` the column declares, and the handle reports that floor as its minimum. Its maximum is the column's `maxWidth`, else 1000px (where End goes) or its width when wider, instead of ARIA's default of 100, which a screen reader announced. Auto layout still keeps a column without a width at 150px. A column resized wider can now always be made narrower again; before, its floor followed the width it was last resized to.

  `DataTable` gets `isHeaderWrapped`: header labels wrap at word boundaries, each header row (group rows included) grows to its tallest label with `headerHeight` as the minimum, and the sticky header and pinned-top rows follow the grown height. A label that is still cut keeps its tooltip. Pinned-top rows also stick under the whole header of a grouped table now, instead of under its first row, and at the top edge when the header is not sticky.

### Patch Changes

- [#1797](https://github.com/cube-js/cube-ui-kit/pull/1797) [`5487c071a`](https://github.com/cube-js/cube-ui-kit/commit/5487c071a61993a8ec7f34a6c7ced80f24a5f4ca) Thanks [@tenphi](https://github.com/tenphi)! - A disabled `ItemButton`, or another control built on `Item` such as a `Select` trigger, is no longer a Tab stop just because its label is cut off. Only a tooltip you set keeps a disabled item focusable, as in `Button`; the automatic overflow tooltip no longer opens on a disabled item.

- [#1797](https://github.com/cube-js/cube-ui-kit/pull/1797) [`5487c071a`](https://github.com/cube-js/cube-ui-kit/commit/5487c071a61993a8ec7f34a6c7ced80f24a5f4ca) Thanks [@tenphi](https://github.com/tenphi)! - A virtualized `ListBox` keeps its focused option rendered when the user scrolls it out of view. Before, the option unmounted: in a `ListBox` keyboard focus fell to the page, and in `FilterListBox`, `ComboBox` and the other pickers with a search input, `aria-activedescendant` named an option that no longer existed, so a screen reader lost its place.

- [#1798](https://github.com/cube-js/cube-ui-kit/pull/1798) [`2ff25e41b`](https://github.com/cube-js/cube-ui-kit/commit/2ff25e41b6f0c3ab63e4f5645533ede7576afa15) Thanks [@tenphi](https://github.com/tenphi)! - A menu that `MenuTrigger`, `useContextMenu` or `useAnchoredMenu` opens in a popover closes on Tab and Shift+Tab, with its submenus. Before, they moved focus past the trigger and left the menu open over the page, where Escape no longer closed it. Tab from a submenu, or from the item that opened it, now also moves past the trigger, as from the menu. A control in the menu's header or footer is still a Tab stop inside the menu, and a click outside closes the menu as before.

- [#1797](https://github.com/cube-js/cube-ui-kit/pull/1797) [`5487c071a`](https://github.com/cube-js/cube-ui-kit/commit/5487c071a61993a8ec7f34a6c7ced80f24a5f4ca) Thanks [@tenphi](https://github.com/tenphi)! - A `Menu.SubMenuTrigger` submenu is now named after the item that opens it, so a screen reader announces which submenu opened, and that item carries `aria-controls` while the submenu is open. A submenu given its own `aria-label` keeps it.

- [#1798](https://github.com/cube-js/cube-ui-kit/pull/1798) [`2ff25e41b`](https://github.com/cube-js/cube-ui-kit/commit/2ff25e41b6f0c3ab63e4f5645533ede7576afa15) Thanks [@tenphi](https://github.com/tenphi)! - `Menu.SubMenuTrigger` applies `containerPadding`, the gap it keeps from the viewport's edges (12 px by default, as before). It used to ignore the prop. The same gap counts when the submenu decides whether it fits beside its item or opens over the menu. The Menu docs now list the trigger's `isDisabled` prop, not `disabled`.

- [#1797](https://github.com/cube-js/cube-ui-kit/pull/1797) [`5487c071a`](https://github.com/cube-js/cube-ui-kit/commit/5487c071a61993a8ec7f34a6c7ced80f24a5f4ca) Thanks [@tenphi](https://github.com/tenphi)! - Resting the pointer on a `Menu.SubMenuTrigger` opens its submenu without moving focus into it, so a screen reader doesn't start reading the submenu and typed keys stay in the parent menu. The arrow key toward the submenu, Enter or Space on the trigger moves focus into the open submenu, and a key that moves focus to another item closes it. A keyboard or click open still focuses the submenu as `autoFocus` says.

- [#1797](https://github.com/cube-js/cube-ui-kit/pull/1797) [`5487c071a`](https://github.com/cube-js/cube-ui-kit/commit/5487c071a61993a8ec7f34a6c7ced80f24a5f4ca) Thanks [@tenphi](https://github.com/tenphi)! - In right-to-left text, a `Menu.SubMenuTrigger` submenu now opens on the left of its item, ArrowLeft opens it and ArrowRight closes it, as the Menu docs already said and as inline actions in the same menu already worked. The direction is read from the page (`dir`), like the inline actions. A `placement` you set is kept.

## 0.230.0

### Minor Changes

- [#1789](https://github.com/cube-js/cube-ui-kit/pull/1789) [`2dd34ab28`](https://github.com/cube-js/cube-ui-kit/commit/2dd34ab283f587d95b021855cebb77e0dee6bbee) Thanks [@tenphi](https://github.com/tenphi)! - `DatePicker`, `DateRangePicker`, `DateRangeSeparatedPicker`, `PeriodPicker`: the days of the previous and next month that fill the calendar's first and last weeks can now be picked, with a hover like any other day, when they are within `minValue` / `maxValue` and available. Picking one selects it, or starts or ends a range, and shows its month. They show the selection like any other day, including a range being picked up to the one under the pointer. Pickable ones are a shade darker than before, and darker still on hover, so their text meets WCAG AA contrast, and so are the adjacent decade's years in the year list; days that can't be picked keep their faint look. In a `DateRangePicker` with `isDateUnavailable`, the previous month's days stay disabled.

- [#1786](https://github.com/cube-js/cube-ui-kit/pull/1786) [`c528ab8f1`](https://github.com/cube-js/cube-ui-kit/commit/c528ab8f1daf353f669b04b5deea08f89866067c) Thanks [@tenphi](https://github.com/tenphi)! - `useContextMenu` takes an `elementPlacement` option: where the menu opens when it anchors to an element (Shift+F10, the Menu key, or `open()` with an element), while a right-click keeps opening at the pointer and a long press above the finger. `ItemButton` uses it, so `menuPlacement` now places only the `⋮` and keyboard menus, as documented: a right-click on a `contextMenu` row opens the menu with its corner at the pointer, and a long press opens it above the finger instead of beside it.

- [#1786](https://github.com/cube-js/cube-ui-kit/pull/1786) [`c528ab8f1`](https://github.com/cube-js/cube-ui-kit/commit/c528ab8f1daf353f669b04b5deea08f89866067c) Thanks [@tenphi](https://github.com/tenphi)! - `useContextMenu` takes a `longPress: false` option that leaves a touch long press inside the target to the browser: a text selection can start, iOS shows its callout, and no menu opens, on Android too, even inside an outer target that has its own long press. A right-click, Ctrl+click on a Mac, Shift+F10 and the Menu key still open the menu.

### Patch Changes

- [#1787](https://github.com/cube-js/cube-ui-kit/pull/1787) [`3e70ea01b`](https://github.com/cube-js/cube-ui-kit/commit/3e70ea01b6dab67aea60e25aff6691a7873df761) Thanks [@tenphi](https://github.com/tenphi)! - Takes Tasty 3.19.4 and Glaze 3.4.1, whose agent tools now declare their usage: `npx -y @harnesspm/cli help <tool>` shows the arguments and options of `tasty:styles` and every `glaze:*` tool without running it. The `uikit:colors` usage now matches its `--help`, so its help card lists `--format` too.

- [#1790](https://github.com/cube-js/cube-ui-kit/pull/1790) [`81bc24c1f`](https://github.com/cube-js/cube-ui-kit/commit/81bc24c1f62546cdf65a4bb5ca26334f12447f74) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` fits a phone: below 600px of its own inner width, its search shares the toolbar row with the buttons while they fit and drops under them when they don't, two or more bulk actions fold into one Actions menu that opens upward, and the footer pages with the compact "‹ 3 of 14 ›" and no page size picker (a single page then hides the page control). At any width, the toolbar wraps instead of cutting button labels, and the floating bulk bar keeps its labels whole and sits over the rows instead of covering the footer. The toolbar's `narrow` state lets `toolbarStyles` restyle the narrow layout.

- [#1784](https://github.com/cube-js/cube-ui-kit/pull/1784) [`07de0ae63`](https://github.com/cube-js/cube-ui-kit/commit/07de0ae631b1e48b1b9883d15d39d4fcbecbe1da) Thanks [@tenphi](https://github.com/tenphi)! - `Menu.SubMenuTrigger`: on a touch screen, a tap on a submenu trigger now highlights that item in the parent menu while its submenu is open, instead of leaving the highlight on the menu's first item.

- [#1786](https://github.com/cube-js/cube-ui-kit/pull/1786) [`c528ab8f1`](https://github.com/cube-js/cube-ui-kit/commit/c528ab8f1daf353f669b04b5deea08f89866067c) Thanks [@tenphi](https://github.com/tenphi)! - `Menu.SubMenuTrigger`: when a submenu fits on neither side of its item, as on a phone, it opens over the parent menu, flush below the item (or above it when there is no room below), instead of past the edge of the screen, where Chromium could close the whole menu. With room beside the menu nothing changes, and a `placement` or `offset` you set is kept. A menu in a popover is now never wider than the viewport.

- [#1786](https://github.com/cube-js/cube-ui-kit/pull/1786) [`c528ab8f1`](https://github.com/cube-js/cube-ui-kit/commit/c528ab8f1daf353f669b04b5deea08f89866067c) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` and `DataTable` follow the table menu rules: a right-click on text the user selected in a row keeps the browser's menu, as a link or a text field already did. The Menu key opens a row's or a column header's menu as Shift+F10 does. A row or `'context-only'` column menu opened from the keyboard now sits against the row or header cell (a column one opened at the viewport's corner), and a row one closes when the table scrolls. In `DataTable`, a touch selects a cell on the tap, so a scroll that starts on a cell selects nothing, and Ctrl+click on a Mac keeps the selected range, as a right-click does.

- [#1791](https://github.com/cube-js/cube-ui-kit/pull/1791) [`2df98e019`](https://github.com/cube-js/cube-ui-kit/commit/2df98e01954dae437739f548065b64339124fa28) Thanks [@tenphi](https://github.com/tenphi)! - UI Kit now pins Tasty 3.19.5, which writes `-webkit-user-select` next to every `userSelect` style. Safari before 27.3 and iOS Safari read only the prefixed property, so the kit's existing selection rules now take effect there too: field messages and descriptions, the `Pagination` ellipsis, `CopyPasteBlock`, table header cells and a range drag in a table. A `userSelect` in your own styles gets the prefix as well once your app resolves this Tasty. Write `userSelect` alone: a hand-written `-webkit-user-select` is no longer needed.

- [#1791](https://github.com/cube-js/cube-ui-kit/pull/1791) [`2df98e019`](https://github.com/cube-js/cube-ui-kit/commit/2df98e01954dae437739f548065b64339124fa28) Thanks [@tenphi](https://github.com/tenphi)! - A double-click next to a control no longer highlights its label. `Button`, pressable items (`ItemButton`, tabs, `Radio.Button`, `ListBox`, `Select` and `ComboBox` options, `Menu` items, `ToggleGroup` items) and the track of `Tabs type="radio"` and `Radio.Tabs` are now `user-select: none`: a double-click on the padding of `Radio.Tabs` or between its segments used to select the nearest label, and now selects nothing. Copying a sentence now leaves a button's label out. `Button type="link"`, static `Item`s and the text in an `InlineInput` stay selectable. To make a control's label selectable again, pass `userSelect` in its `styles`, such as `styles={{ userSelect: 'text' }}`.

## 0.229.0

### Minor Changes

- [#1781](https://github.com/cube-js/cube-ui-kit/pull/1781) [`0eb526543`](https://github.com/cube-js/cube-ui-kit/commit/0eb5265434d33632e2de01bd289716cf260e07f2) Thanks [@tenphi](https://github.com/tenphi)! - `useContextMenu` can give each element inside its target its own menu: pass `{ getMenuProps }` as a fourth argument, and it gets the element pressed or focused on a right-click, a long press or a menu key, and returns that element's menu props, or `null` for none there: the browser's own menu, or the menu of a target around it. Shift+F10 and the Menu key now open the menu of every target, anchored to the focused element, unless a handler on the page calls `preventDefault()` on the key; the `contextmenu` some browsers also send for the key opens nothing more, whichever opened a menu. That includes a target whose `contextmenu` you stop yourself to keep the browser's menu on a right-click: it now opens its default menu on those keys, so call `preventDefault()` on the key there, or return `null` from `getMenuProps`. `Tabs` and `Tree` open their `⋮` menu on the Menu key too, as on Shift+F10. `open()` takes an element as its third argument and anchors the menu to it, closing it when an ancestor scrolls. A link inside a target, a field you type into and selected text now keep the browser's own menu on a right-click, a long press and a menu key, and a link gets iOS's long-press callout back; in an `ItemTable` row, a right-click and a long press on a link a cell renders do the same. A link that is the item itself keeps opening the menu when it carries `data-context-menu`, as `ItemTable`'s row links do. `rendered` can go anywhere in the tree, and `open()` no longer sets `position: relative` on the target.

- [#1781](https://github.com/cube-js/cube-ui-kit/pull/1781) [`0eb526543`](https://github.com/cube-js/cube-ui-kit/commit/0eb5265434d33632e2de01bd289716cf260e07f2) Thanks [@tenphi](https://github.com/tenphi)! - `ItemButton` takes `menu`, `menuProps`, `menuTriggerProps` and `contextMenu`, as `Tabs` does, so a row's `⋮` menu and its right-click menu are one list. `menu` adds a `⋮` action after the row's other `actions`; `contextMenu` opens the same items on a right-click, a touch long press and Shift+F10 on the row too, and `contextMenu="context-only"` drops the `⋮`. Shift+F10 and the Menu key open the `⋮` menu when the row has one. `menuPlacement` (default `"right top"`) opens the menu beside the row, so it doesn't cover the rows under it. A disabled row opens no menu.

- [#1778](https://github.com/cube-js/cube-ui-kit/pull/1778) [`c96b779ac`](https://github.com/cube-js/cube-ui-kit/commit/c96b779aca76123af2e22cf7e886367e67d95fb5) Thanks [@tenphi](https://github.com/tenphi)! - Shadows are deeper in light and unchanged in dark. Glaze 3.4 measures a shadow's step in lighting tone, on which one step reads alike on the white and the dark surface, so UI Kit's shadow colors were re-fit to keep each dark shadow and give light the same step: `#shadow-sm` (the raised button's `$button-shadow` and `$item-shadow`) goes from α 0.066 to 0.124 on white, `#shadow-md` from 0.132 to 0.189, `#shadow-lg` from 0.196 to 0.212, and the primary button's `#shadow-accent` from 0.099 to 0.179. `#accent-surface-shadow` (`$banner-action-shadow`) follows the primary button's shadow onto the accent fill, which keeps its tone in every scheme, so it deepens in dark too: α 0.071 to 0.146 in light, 0.075 to 0.151 in dark. UI Kit now pins Glaze 3.4 and re-exports its `LIGHTING_EPS`. A shadow or glow you build with the re-exported `glaze` changes the same way: more opacity on light surfaces, less on dark ones; Glaze's 3.4 migration notes say how to keep its old look.

### Patch Changes

- [#1780](https://github.com/cube-js/cube-ui-kit/pull/1780) [`03d407c68`](https://github.com/cube-js/cube-ui-kit/commit/03d407c6850d99ce96faf96b14c07987f97a5aa8) Thanks [@tenphi](https://github.com/tenphi)! - `useContextMenu` closes its menu when the target, an element inside it or any of its ancestors scrolls. The menu used to stay at the point where it opened while its target scrolled away under it. A menu opened with `open()` and no attached target, such as an `ItemTable` row or column menu, takes the element the event landed on as its target, or the focused element when it was opened from the keyboard. A scroll inside the menu leaves it open. Closing an `ItemTable` row menu no longer scrolls the table back to the row, except for a keyboard user, whose focused row the table still reveals.

- [#1782](https://github.com/cube-js/cube-ui-kit/pull/1782) [`55cd4e63d`](https://github.com/cube-js/cube-ui-kit/commit/55cd4e63dac7fc3f2043edca3b446919660b0b2a) Thanks [@tenphi](https://github.com/tenphi)! - A menu opened by a touch long press now opens clear of the finger: centred above the touch point, 24 px away, and below it when there is no room above. Before, its corner sat at the touch point, under the finger. This covers `useContextMenu`, `Tree` rows, `ItemTable` row and column menus and `DataTable` column menus; a tab's menu keeps opening toward its panel, now 24 px from the finger. A right-click still opens the menu at the pointer. A `placement` or `offset` passed to `useContextMenu` still wins on a long press too, and a `placement` passed alone keeps the 24 px gap, so drop a `placement: 'bottom start'` that only restates the default.

- [#1772](https://github.com/cube-js/cube-ui-kit/pull/1772) [`13fad2549`](https://github.com/cube-js/cube-ui-kit/commit/13fad254940f12e485f331d8d2191d91567654bc) Thanks [@tenphi](https://github.com/tenphi)! - `hidden` and `isHidden` hide the element again, even when its styles set `display` (for example `Block` or `Flow`). `Root` adds a global `[hidden] { display: none !important }` rule, restoring the behavior UI Kit had before v0.75.0. The rule applies to every element on a page that renders `Root`, not only UI Kit components, so author CSS can no longer show an element that has `hidden`. `hidden="until-found"` stays with the browser, so find-in-page can still reveal it.

- [#1777](https://github.com/cube-js/cube-ui-kit/pull/1777) [`0ee53e0f6`](https://github.com/cube-js/cube-ui-kit/commit/0ee53e0f649058333e029f76fc42609bda233331) Thanks [@tenphi](https://github.com/tenphi)! - `HotKeys` speaks a key written as a glyph by its name. `↵` and `↩` read "Return" on macOS and "Enter" elsewhere, as `enter` does; `⌫`, `⌦`, `↑`, `↓`, `←`, `→` and `␣` read "Backspace", "Delete", the arrow keys and "Space"; and `⌘`, `⇧`, `⌥` and `⌃` read "Command", "Shift", "Option" and "Control". The cap still draws the glyph as written, so its width doesn't change, and glyphs side by side stay one cap: `↑↓` reads "Up Arrow, Down Arrow", `⌘K` reads "Command K". Before, a screen reader read the glyph itself ("↵"). Each cap's drawing is now hidden from screen readers and its keys' names are visually hidden text inside the `<kbd>`, in place of `role="text"` and `aria-label`, so a test that read a cap's `aria-label` finds the name as its text instead. A cap's text is now its drawing followed by its name (`Ctrl+KControl K`), which changes an exact text match on a cap or on anything that holds one.

- [#1781](https://github.com/cube-js/cube-ui-kit/pull/1781) [`0eb526543`](https://github.com/cube-js/cube-ui-kit/commit/0eb5265434d33632e2de01bd289716cf260e07f2) Thanks [@tenphi](https://github.com/tenphi)! - Actions (`ItemAction`) in items, list, tree, tab and table rows, and fields are 24×24px from the medium size up (22px before), and 20px at the small size (18px before), so they meet WCAG 2.2's minimum target size. Their padding inside the row shrinks by 1px to make room, and the actions stay centred.

- [#1775](https://github.com/cube-js/cube-ui-kit/pull/1775) [`f970b4080`](https://github.com/cube-js/cube-ui-kit/commit/f970b408001585d12f0945ccf258b14d592e27c7) Thanks [@tenphi](https://github.com/tenphi)! - An open menu now closes when you press or tap another `useContextMenu` target, such as the next row of a list, and that press still reaches the row. A press inside the menu's own target keeps it open, and a right-click or long press on another target still moves the menu there.

- [#1783](https://github.com/cube-js/cube-ui-kit/pull/1783) [`ed8b2a517`](https://github.com/cube-js/cube-ui-kit/commit/ed8b2a517099aa2116e37550bb16b392e897f9b3) Thanks [@tenphi](https://github.com/tenphi)! - `Slider` and `RangeSlider` stay controlled when their value or form model is `null`, as every other field does: the thumbs sit at `minValue`, both of them for a range. They used to switch to uncontrolled on `null`, so a form reset flipped them back and React warned, and a `RangeSlider`'s second thumb had no value. A `Slider` or `HueSlider` bound to a form now passes its `onChange` a number instead of `undefined`, and `HueSlider`'s thumb color follows the value.

- [#1783](https://github.com/cube-js/cube-ui-kit/pull/1783) [`ed8b2a517`](https://github.com/cube-js/cube-ui-kit/commit/ed8b2a517099aa2116e37550bb16b392e897f9b3) Thanks [@tenphi](https://github.com/tenphi)! - A `Tree` whose rows can't expand no longer keeps an empty chevron slot before each row: its checkboxes sit where a checkable `ListBox` puts them. So a tree-mode `FilterPicker` with no nested options lines up with a list-mode one next to it. Trees with an expandable row are unchanged.

## 0.228.0

### Minor Changes

- [#1767](https://github.com/cube-js/cube-ui-kit/pull/1767) [`b01b3af7a`](https://github.com/cube-js/cube-ui-kit/commit/b01b3af7ae1fc4d7b81e2bfed7368637b833c467) Thanks [@tenphi](https://github.com/tenphi)! - UI Kit now pins Glaze 3.3.0 (was 3.2.1) and re-exports its new APIs: the `'hex'` format, `keepAlpha` and `backdrop` on `glaze.color()`, `glaze.contrast()`, `glaze.composite()`, `glaze.isColor()`, `GlazeError`, and partial tone windows such as `{ darkTone: { hi: 100 } }`. Through UI Kit's harness, agents get Glaze's new "Colors at runtime" rule and the `glaze:audit` tool, which finds color math written by hand. No palette color changes.

### Patch Changes

- [#1770](https://github.com/cube-js/cube-ui-kit/pull/1770) [`626856b6f`](https://github.com/cube-js/cube-ui-kit/commit/626856b6fe9a3af1153d2ed2450561ac5809ff71) Thanks [@tenphi](https://github.com/tenphi)! - A press inside an `<iframe>` on the page now closes an open menu, submenu, `Select` list, `DatePicker` calendar, popover dialog, panel or tapped `InfoBadge` tooltip, as a press anywhere else on the page does. Before, the press landed in the frame's own document and the overlay stayed open. An overlay stays open for a frame inside it, inside an overlay opened from it, inside a `data-popover-keep` area, or when it doesn't close on an outside press. Focus stays in the frame. Tab from a `DateRangePicker` field with `hideTrigger` into a frame now closes its calendar too, as Tab to any other element does.

## 0.227.0

### Minor Changes

- [#1765](https://github.com/cube-js/cube-ui-kit/pull/1765) [`3a73a0a13`](https://github.com/cube-js/cube-ui-kit/commit/3a73a0a13e2e52888a90688421ffa9d61e2dd753) Thanks [@tenphi](https://github.com/tenphi)! - `HotKeys` draws each key combination as one cap in the platform's own notation, so it reads as keys pressed together: `⇧⌘Z` and `⌘↩` on macOS (modifiers in Apple's order ⌃ ⌥ ⇧ ⌘), `Ctrl+Shift+Z` and `Ctrl+Enter` on Windows and Linux (Win, Ctrl, Alt, Shift). Modifiers can be written in any order. Screen readers hear each combination in words, such as "Shift Command Z", from new translated `hotKeys.keys.*` strings, and the "or" between alternatives is now read out. Every `hotkeys` hint in `Item`, `Menu.Item` and buttons picks this up. The group around the caps no longer has a default name ("Keyboard shortcuts"), so a tooltip or a menu item described by the hint now says the keys ("Redo, Shift Command Z"), and a button with a hint inside keeps its own label as its name ("Search", not "Search Keyboard shortcuts"). Pass `aria-label` to name a hint that stands alone. Each combination is a single `<kbd>`: the per-combination `Key combination N` group and the `hotKeys.ariaLabel`, `hotKeys.combination` and `hotKeys.key` strings are gone.

- [#1763](https://github.com/cube-js/cube-ui-kit/pull/1763) [`1a4580153`](https://github.com/cube-js/cube-ui-kit/commit/1a458015380a37b3c24629b49a0b5f9636384f0d) Thanks [@tenphi](https://github.com/tenphi)! - `Picker` and `ComboBox` load more options as their list scrolls, with `onLoadMore`, `hasMore`, `isLoadingMore` and `loadMoreMargin`, as `ListBox` and `FilterPicker` do. `onLoadMore` fires once the end of the list comes within `loadMoreMargin` of view, when the options are too few to fill the list, and when the keyboard reaches the last options loaded. A loading row follows the last option while `isLoadingMore` is true, and a page that arrives keeps the list where it was scrolled. In `ComboBox`, the input's spinner stays for `isLoading`, a load of new options.

- [#1766](https://github.com/cube-js/cube-ui-kit/pull/1766) [`bff767846`](https://github.com/cube-js/cube-ui-kit/commit/bff7678466f615dad8bc25fa9fa7def605f512d3) Thanks [@tenphi](https://github.com/tenphi)! - `Picker` and `ListBox` take `defaultFocusedKey`, as `FilterPicker` and `FilterListBox` do: the option focused first instead of the first selected one, such as an action row so that Enter right after opening runs it rather than unchecking a selected option. `Picker` focuses it each time its popover opens; `ListBox` when it autofocuses and when `Tab` or `Shift+Tab` enters it before any option has had focus. While the named option is disabled or missing, the list focuses what it did before.

- [#1758](https://github.com/cube-js/cube-ui-kit/pull/1758) [`94c7e11d0`](https://github.com/cube-js/cube-ui-kit/commit/94c7e11d0fc27369425743480d2735c0d8436415) Thanks [@tenphi](https://github.com/tenphi)! - Outline and primary buttons are raised: an `outline` or `outline-2` `Button` or `ItemButton` casts a small drop shadow, the new `$button-shadow` token (`0 1px 2px -.5px #shadow-sm`), and a `primary` one `$button-primary-shadow` in the new `#shadow-accent` color, which the accent fill casts: deeper than the outline shadow in light, where a solid fill's edge would drown that one out, and about as light in dark. Both hold in every state. That includes the default `Button` type, the `Select`, `Picker`, `FilterPicker` and `ColorPicker` triggers, and `Pagination`'s bordered buttons. `Banner.Action` is raised too, with the new `$banner-action-shadow` token in the new `#accent-surface-shadow` color: it falls on the banner's fill, so it looks the same in light and dark, as the banner does. A joined group casts one shadow under the whole row instead of one per button: `Button.Split`, `Radio.Group type="button"` and `ToggleGroup`, when they hold outline or primary buttons. Clear and link buttons, and groups of them, stay flat. A `shadow` in your own `styles` (or the `triggerStyles` of a `Select`, `Picker` or `FilterPicker`) still replaces it: a trigger you made borderless inside a frame of your own needs `shadow: false` there. `Button.Split` is now as large as its buttons even where a flex or grid parent would stretch it; to make one wider, give it a `width` and grow a button with `flexGrow={1}`.

### Patch Changes

- [#1763](https://github.com/cube-js/cube-ui-kit/pull/1763) [`1a4580153`](https://github.com/cube-js/cube-ui-kit/commit/1a458015380a37b3c24629b49a0b5f9636384f0d) Thanks [@tenphi](https://github.com/tenphi)! - `Home`, `End`, `PageUp` and `PageDown` now scroll the option they focus into view even when it already had focus. After the list was scrolled with the mouse wheel, such a key left the focused option out of view. This applies to `ListBox`, `Picker`, `FilterListBox` and `FilterPicker`, and to `Home` and `End` in `ComboBox`, `SearchComboBox`, `TagInput` and `CommandTextArea`. In `ListBox` and `Picker`, an arrow key at the first or last option now also scrolls it into view.

## 0.226.0

### Minor Changes

- [#1754](https://github.com/cube-js/cube-ui-kit/pull/1754) [`59ace2bdb`](https://github.com/cube-js/cube-ui-kit/commit/59ace2bdbcaab38e1b770c1ffa3880ef6895f276) Thanks [@tenphi](https://github.com/tenphi)! - `Item` and the components built on it take `hiddenActionsSpace` to choose how auto-hidden actions (`autoHideActions`) get their space: `collapse` (the default: no width while hidden), `preserve` (keep their width while hidden) or the new `suffix`, where shown actions take the suffix's place and the suffix fades out, so the label keeps the room it has at rest instead of moving under the pointer. The `hotkeys` hint, which renders in the suffix slot, fades the same way; with the slot empty, `suffix` works as `collapse`. `ItemButton` takes `collapse` and `preserve`. `preserveActionsSpace` is deprecated: use `hiddenActionsSpace="preserve"`, which wins when both are set.

- [#1752](https://github.com/cube-js/cube-ui-kit/pull/1752) [`7876e892c`](https://github.com/cube-js/cube-ui-kit/commit/7876e892c91b20e58774b7ea42e94c4f276f5107) Thanks [@tenphi](https://github.com/tenphi)! - `Item` can put its `actions` in a row of their own below the label and description: `actionsPlacement="below"` does it at every width, and `actionsBelowState` does it under a CSS condition (`true` for `@mobile`, or any state, media or container condition), without a re-render. The new `pinnedActions` slot keeps controls such as a close button at the end of the first row when the actions move, and `Item.CloseAction` is a ready-made close button for it. `Menu.Item` and `CommandMenu.Item` reject `pinnedActions` in their type, since a control pinned inside a menu row is one no key reaches, so spreading a whole `CubeItemProps` object into one no longer type-checks.

- [#1759](https://github.com/cube-js/cube-ui-kit/pull/1759) [`ab4d87d1f`](https://github.com/cube-js/cube-ui-kit/commit/ab4d87d1fd101b854999f73d54cf4a4de5c0e8f7) Thanks [@tenphi](https://github.com/tenphi)! - `Layout.Panel` takes `isCollapsible`: with `isResizable`, the user collapses the panel from its resize handle. A click on the handle collapses it, and a second click within 300ms resets its size instead. A drag toward the Layout's edge holds the panel at `minSize`, then collapses it once the pointer comes within 24px of the edge. A mouse resting on the handle shows a hint with these gestures. The panel closes through `onOpenChange(false)`. A click keeps its size; a drag reports the size it was dragged to through `onSizeChange`, and the panel opens again at its `defaultSize`, or without one at that size. Use it on a controlled panel (`isOpen` with `onOpenChange`) with a control that opens it again: nothing opens an uncontrolled panel once it closes.

- [#1761](https://github.com/cube-js/cube-ui-kit/pull/1761) [`b4c40cf1d`](https://github.com/cube-js/cube-ui-kit/commit/b4c40cf1d44cb3025b6eb735df06c67b29f69eb6) Thanks [@tenphi](https://github.com/tenphi)! - New `PanelToggle`: a button that opens and closes a panel on any of the four sides (`side`), controlled with `isOpen` and `onOpenChange` like `Layout.Panel`. Its icon, also exported as `SidebarIcon`, is a frame with a bar on the panel's side that grows from a line into a block as the panel opens, with the panel's own slide transition. It sets `aria-expanded`, and without children it names itself after its side ("Toggle left panel"), in all 12 locales, and shows that name as its tooltip.

- [#1754](https://github.com/cube-js/cube-ui-kit/pull/1754) [`59ace2bdb`](https://github.com/cube-js/cube-ui-kit/commit/59ace2bdbcaab38e1b770c1ffa3880ef6895f276) Thanks [@tenphi](https://github.com/tenphi)! - `Item`, `ItemButton` and the components that take `Item`'s props, such as `Tag`, `Badge`, `Banner` and `ItemCard`, take `suffixPlacement="after-label"` to put the suffix right after the label, with the row's free space after it, instead of at the end of the row (`end`, the default). When space runs short the label still truncates first, and auto-hidden actions shown in the free space move neither the label nor the suffix. `$suffix-gap` defaults to `1x` there, so the suffix stays off the label's text.

### Patch Changes

- [#1760](https://github.com/cube-js/cube-ui-kit/pull/1760) [`5a37df4fa`](https://github.com/cube-js/cube-ui-kit/commit/5a37df4faf52fdc3d3a88fbeae32d4c82390d1d7) Thanks [@tenphi](https://github.com/tenphi)! - `Banner.Action` labels now meet WCAG AA contrast (4.5:1) on every banner theme, in light and dark, at rest, on hover or focus, and when pressed. The action chip now darkens the banner instead of lightening it.

- [#1752](https://github.com/cube-js/cube-ui-kit/pull/1752) [`7876e892c`](https://github.com/cube-js/cube-ui-kit/commit/7876e892c91b20e58774b7ea42e94c4f276f5107) Thanks [@tenphi](https://github.com/tenphi)! - `Banner` no longer squeezes its label and description to a few characters on a phone: on `@mobile` its actions move to a row of their own below the message, and the dismiss button keeps the top-right corner. Pass `actionsBelowState={false}` to keep the actions at the end. The dismiss button now sits in the new `PinnedActions` sub-element rather than `Actions`, so `styles={{ Actions: … }}` no longer reaches it, and a banner with only a dismiss button no longer gets the `has-actions` mods.

- [#1760](https://github.com/cube-js/cube-ui-kit/pull/1760) [`5a37df4fa`](https://github.com/cube-js/cube-ui-kit/commit/5a37df4faf52fdc3d3a88fbeae32d4c82390d1d7) Thanks [@tenphi](https://github.com/tenphi)! - `FilterIcon` now draws Tabler's `filter-2` (three stacked lines) instead of the funnel, matching the filter icon Cube Cloud uses. The `@tabler/icons-react` dependency range moves to `^3.33.0`, the first version with that icon. For the funnel, import `IconFilter` from `@tabler/icons-react`.

- [#1759](https://github.com/cube-js/cube-ui-kit/pull/1759) [`ab4d87d1f`](https://github.com/cube-js/cube-ui-kit/commit/ab4d87d1fd101b854999f73d54cf4a4de5c0e8f7) Thanks [@tenphi](https://github.com/tenphi)! - A resizable `Layout.Panel` keeps its edge under the pointer when a drag goes past `minSize` or `maxSize` and comes back: the edge waits at the limit until the pointer returns to it, instead of starting to move as soon as the pointer turns. A drag that ends right after its last move reports its size through `onSizeChange` once, not twice.

- [#1751](https://github.com/cube-js/cube-ui-kit/pull/1751) [`bf969a81e`](https://github.com/cube-js/cube-ui-kit/commit/bf969a81e5cf36ebd9dbb6185bcc885aae71b8a5) Thanks [@tenphi](https://github.com/tenphi)! - `Menu`'s `headerStyles` and `footerStyles` now pass `tasty/no-protected-restyle` with a container's layout props (`display`, `padding`, `gap`, `flow`, …), the sizing props and `fill`, the same terms as a field's header and footer. A field's header and footer (`ListBox`, `FilterListBox`, `Picker`, `FilterPicker` and `CommandMenu`) also take `fill` now, since they are the same element and draw no fill of their own. A menu title or a card in `header` can take its spacing and fill without a disable comment; the border, radius, text color and preset stay the menu's. `Menu`'s `header` is no longer marked deprecated: it is where a menu's title goes. The header neither names nor describes the menu for assistive technology, so the Menu docs now say how to do both.

  A filled header or footer now meets the corners of the box it closes. It used to round to a fixed `1cr`, so the box's background showed at the corners of a `ListBox` (barely in a card or a popover, as in `Picker`, and fully in a `plain` one) and of a `FilterListBox` (also in `FilterPicker`). It now rounds to the box's inner radius. In `FilterListBox`, `FilterPicker` and `CommandMenu`, the search row under a filled header also takes the header's fill, so the title and the search read as one area instead of leaving a bare strip between the header and the list. Without a fill nothing changes.

- [#1755](https://github.com/cube-js/cube-ui-kit/pull/1755) [`080469442`](https://github.com/cube-js/cube-ui-kit/commit/080469442ff432f09c0b75279d62c6b26c8e3c42) Thanks [@tenphi](https://github.com/tenphi)! - Modern forms: a press on a button no longer gets lost when the field it blurs turns invalid. The blur's validation now waits until the press ends, so a new error can't move the button before the click and the form submits on the first click, as the legacy engine did. A field with `validationDelay` now also hides its old error while the delayed re-validation waits, instead of showing it for a value the user already replaced.

## 0.225.0

### Minor Changes

- [#1747](https://github.com/cube-js/cube-ui-kit/pull/1747) [`6d229a2df`](https://github.com/cube-js/cube-ui-kit/commit/6d229a2df940e189fcc32c04d611b1511a6ceecf) Thanks [@tenphi](https://github.com/tenphi)! - The packaged docs for coding agents drop the category folder: a component's page is now `docs/components/<Name>.md`, such as `docs/components/Button.md`, and `docs/llms.txt` now groups the pages by their Storybook section (Getting Started, Actions, Forms, …) rather than by folder. The harness now loads UI Kit's Tasty setup from `dist/components/Root/Root.js`. Imports from `@cube-dev/ui-kit` are unchanged.

### Patch Changes

- [#1744](https://github.com/cube-js/cube-ui-kit/pull/1744) [`b646a5428`](https://github.com/cube-js/cube-ui-kit/commit/b646a5428e2a5cc9dace12552f4ab6e20edc41e9) Thanks [@tenphi](https://github.com/tenphi)! - Auto tooltips (`Item`, `ItemButton`, `Button` and other components with `tooltip` set to auto) now open when the text gets cut off while the user's pointer already rests on the element, such as when a container narrows under the pointer, and close when the pointer leaves. Before, the tooltip stayed closed until the pointer left and came back. As with any hover tooltip, a pointer left resting while the user works with the keyboard opens none, and neither does a press that cuts the text off, such as a button switching to its loading state. Touch screens are unchanged, and a tooltip that is not auto still opens on the pointer's next arrival.

- [#1750](https://github.com/cube-js/cube-ui-kit/pull/1750) [`41278c728`](https://github.com/cube-js/cube-ui-kit/commit/41278c7287cbaa5d8912ab7f00806894ea58006b) Thanks [@tenphi](https://github.com/tenphi)! - Importing `@cube-dev/ui-kit` no longer throws in a browser that blocks `localStorage` (a sandboxed iframe, blocked site data). The `UIKIT_DEBUG` check read the storage getter outside its guard, and a field module runs that check at import, so the `SecurityError` aborted loading the package. Blocked storage now means no debug override, and diagnostics fall back to `NODE_ENV`.

- [#1742](https://github.com/cube-js/cube-ui-kit/pull/1742) [`5eba836fb`](https://github.com/cube-js/cube-ui-kit/commit/5eba836fb66edd4de4d9f45e01cdb8c1e00dabe7) Thanks [@tenphi](https://github.com/tenphi)! - `CopySnippet` and `CopyPasteBlock` show a "Couldn't copy to clipboard" danger toast when the browser refuses the clipboard write. Before, the copy failed silently and left an unhandled promise rejection.

- [#1742](https://github.com/cube-js/cube-ui-kit/pull/1742) [`5eba836fb`](https://github.com/cube-js/cube-ui-kit/commit/5eba836fb66edd4de4d9f45e01cdb8c1e00dabe7) Thanks [@tenphi](https://github.com/tenphi)! - `CopyPasteBlock` calls `onCopy` after its copy button copies the value, as it does after a keyboard copy. Before, the button never called it. `onCopy` is no longer passed on to the root element, and it receives no arguments, as its `() => void` type says.

- [#1744](https://github.com/cube-js/cube-ui-kit/pull/1744) [`b646a5428`](https://github.com/cube-js/cube-ui-kit/commit/b646a5428e2a5cc9dace12552f4ab6e20edc41e9) Thanks [@tenphi](https://github.com/tenphi)! - `DialogForm` with a modern form controller: a closing dialog keeps showing its final values while it fades out. Before, the form reset for the next opening as soon as closing began, so the fading dialog flashed its defaults. The reset now waits until the dialog has finished closing, or runs as it reopens if it reopens first, so the new session still starts clean and nothing resets it later. A pending submission is still cancelled at once, and `preserve` still keeps the edits. Until the dialog has closed, the controller still holds the discarded edits, `onDismiss` included: code that prepares the next session's values should call `reset({ values })`, which the deferred reset keeps. In a browser-mode test that types into such a dialog's field with `@testing-library/user-event` and then lets it close, React can now fail with "Should not already be working": the field blurs inside React's commit, and user-event sends its blur-time `change` through `act`. Let that one dispatch skip `act`, as [UI Kit's own browser test setup](https://github.com/cube-js/cube-ui-kit/blob/main/src/test/setup.browser.ts) does: a capture `blur` listener on `document`, registered before user-event's first use, sets the flag your `eventWrapper` checks.

- [#1749](https://github.com/cube-js/cube-ui-kit/pull/1749) [`2a6b7d4a6`](https://github.com/cube-js/cube-ui-kit/commit/2a6b7d4a6f987a1ce01dd2dbe27161e058787c3e) Thanks [@tenphi](https://github.com/tenphi)! - Text fields leave the keys typed during an IME composition (Chinese, Japanese, Korean) to the input method: `FilterListBox`, `FilterPicker` with a list or a tree of options, `SearchComboBox`, `InlineInput`, `CommandTextArea` and `TagInput`, and `CommandMenu` for the key Safari sends as a composition ends. Before, the `Enter` that confirmed a composition picked, inserted or committed the half-composed text (with `allowsCustomValue`, `FilterPicker` added it as a value), the arrow keys moved the list's focus instead of the candidate, and `Escape` cleared the search, closed the list or cancelled the edit. Dialogs, popovers, trays and overlay `Layout.Panel`s no longer close on the `Escape` that cancels a composition, and keep it from the page behind them: an overlay panel closed on it in every browser, and the others on the one Safari sends once the composition has ended.

- [#1746](https://github.com/cube-js/cube-ui-kit/pull/1746) [`fae7083a7`](https://github.com/cube-js/cube-ui-kit/commit/fae7083a745c2891c6275be0c93ead17c7009365) Thanks [@tenphi](https://github.com/tenphi)! - FilterListBox names its list by its `label` when the label is not plain text, and `Layout.Panel` in `mode="dialog"` names its dialog with the panel's `aria-label` or `aria-labelledby`, so a screen reader no longer announces an unnamed listbox or dialog.

- [#1748](https://github.com/cube-js/cube-ui-kit/pull/1748) [`200c52799`](https://github.com/cube-js/cube-ui-kit/commit/200c52799cf0ae040be236f3f292e0b2df232d17) Thanks [@tenphi](https://github.com/tenphi)! - Screen readers announce overlay notifications: a notification's live region now shows its content one frame after it appears, as toasts do. Before, the region arrived together with its content, so NVDA stayed silent although the role said otherwise. A shown notification is `aria-hidden` for its first frame, so a test that queries its content or actions by role right after raising it waits for that frame (`findByRole`). A `NotificationItem` rendered on its own is announced the same way; render `NotificationCard` for a static preview that announces nothing.

- [#1746](https://github.com/cube-js/cube-ui-kit/pull/1746) [`fae7083a7`](https://github.com/cube-js/cube-ui-kit/commit/fae7083a745c2891c6275be0c93ead17c7009365) Thanks [@tenphi](https://github.com/tenphi)! - FilterPicker no longer passes `onClear` to its wrapper element, which made React warn about an unknown event handler. The `isCheckable` warning of ListBox, Picker and FilterPicker and the missing-key warning of `ToggleGroup.Item` no longer print the `CubeUIKit:` prefix twice.

- [#1745](https://github.com/cube-js/cube-ui-kit/pull/1745) [`63bb7eab0`](https://github.com/cube-js/cube-ui-kit/commit/63bb7eab0e08200b53331c2bb8e9b2a683fab437) Thanks [@tenphi](https://github.com/tenphi)! - Screen readers announce toasts: each toast is a live region, assertive for `danger` and `warning` and polite for the other themes, as notifications are. Before, a toast rendered with no live-region role, so it was never announced, although the docs said it was. A shown toast is `aria-hidden` for its first frame, so a test that queries its content or actions by role right after raising it waits for that frame (`findByRole`).

## 0.224.1

### Patch Changes

- [#1740](https://github.com/cube-js/cube-ui-kit/pull/1740) [`094d3049c`](https://github.com/cube-js/cube-ui-kit/commit/094d3049c7f9f77a7454fed1c7009aeb1a22880a) Thanks [@tenphi](https://github.com/tenphi)! - `ListBox`, `FilterListBox` and `FilterPicker`: a list that loads more options as it is scrolled (`onLoadMore`) now stays where the viewer scrolled when a page is appended to its options. Before, when the focused option was still rendered, each new page scrolled the list back to it: a list keeps its longest options rendered for its width (the first ones, when every label is the same length), and a list with sections, such as a search with `allowsCustomValue`, renders them all. Moving focus with the keyboard, or a narrower search, still scrolls to the focused option, and a list that loads no pages scrolls as before.

## 0.224.0

### Minor Changes

- [#1734](https://github.com/cube-js/cube-ui-kit/pull/1734) [`0def7123b`](https://github.com/cube-js/cube-ui-kit/commit/0def7123b3ea8214db16876b0ebc66cbd87e7c78) Thanks [@tenphi](https://github.com/tenphi)! - `ComboBox` takes an `emptyLabel` for a status that isn't an option, such as "No matches" or "Searching…". With it set, a list with no options stays open and shows the label instead of closing: typed text that matches nothing, no items, or a load with none yet. The label is not an option, so the arrow keys skip it and `Enter` never picks it. It describes the empty listbox, and a polite status announces a text label to screen readers once the list settles on it, not while loading; an element label is shown but not announced. A text label is therefore on the page twice: find it in tests through the listbox's description rather than by text. While `isLoading`, a list that opens empty shows the label after a second, and a list already on screen stays through the load. Switch the label's text on `isLoading` to say the list is loading. Without `emptyLabel`, `ComboBox` behaves as before. Use it instead of a disabled option that stands in for a status, which the arrow keys now reach and screen readers announce as an unavailable choice.

### Patch Changes

- [#1734](https://github.com/cube-js/cube-ui-kit/pull/1734) [`0def7123b`](https://github.com/cube-js/cube-ui-kit/commit/0def7123b3ea8214db16876b0ebc66cbd87e7c78) Thanks [@tenphi](https://github.com/tenphi)! - `ComboBox` highlights the first option when options land in a list that is already open, as a search's results do, the way it does when the list opens. Before, nothing was highlighted, yet `Enter` still picked the first option.

- [#1736](https://github.com/cube-js/cube-ui-kit/pull/1736) [`0dd893ef9`](https://github.com/cube-js/cube-ui-kit/commit/0dd893ef9afaa3b9086ffe5f22076a6446bfa865) Thanks [@tenphi](https://github.com/tenphi)! - The agent harness names harnesspm by its new package, `@harnesspm/cli`: the `uikit:colors` usage line now prints `npx -y @harnesspm/cli run uikit:colors`, which also works outside the project folder.

- [#1737](https://github.com/cube-js/cube-ui-kit/pull/1737) [`935eec7ff`](https://github.com/cube-js/cube-ui-kit/commit/935eec7ff44645e06159649d7fbe9e688f7f2bec) Thanks [@tenphi](https://github.com/tenphi)! - `SearchComboBox`: `Escape` on a list that a load still holds back (open, but waiting for `loadingDelay` before it shows) now cancels it and acts as on a closed list: it clears the text when clearable, or goes on to a surrounding dialog when the input is empty. Before, it only cancelled the hidden list and kept the key, so the first `Escape` in a dialog did nothing visible.

- [#1734](https://github.com/cube-js/cube-ui-kit/pull/1734) [`0def7123b`](https://github.com/cube-js/cube-ui-kit/commit/0def7123b3ea8214db16876b0ebc66cbd87e7c78) Thanks [@tenphi](https://github.com/tenphi)! - `SearchComboBox` no longer hides its list when a new load empties it: a list already on screen stays and shows `Loading…` (or your `emptyLabel`) until the results land, so a server search doesn't make it blink out between keystrokes. A list that opens with no results while loading still waits `loadingDelay` before it shows. Screen readers now hear the empty state ("No results found" or your text `emptyLabel`) through a polite status once the list settles on it, not while loading; an element label is shown but not announced. A text label is therefore on the page twice: a test that finds it with `getByText` should check the listbox's description instead.

## 0.223.0

### Minor Changes

- [#1732](https://github.com/cube-js/cube-ui-kit/pull/1732) [`6006eb27e`](https://github.com/cube-js/cube-ui-kit/commit/6006eb27e5679040f229cba45ab02c5e1c6e8c40) Thanks [@tenphi](https://github.com/tenphi)! - Keyboard navigation now stops on a disabled item instead of skipping it, as `Menu` and `CommandMenu` already do and as WAI-ARIA recommends, so a keyboard or screen reader user hears it, its description and that it is disabled. This covers `ListBox` and the fields built on it (`Picker`, `Select`, `ComboBox`, `FilterListBox`, `FilterPicker` in list and tree mode, `SearchComboBox`, `CommandTextArea`, `TagInput`'s options), `Tree`, `Tabs`, `ToggleGroup` (with or without a tooltip), `TagInput`'s locked chips, and `ItemTable` rows. The item stays disabled: `aria-disabled`, never selected, toggled, removed, expanded, activated, dragged or reordered, and Enter, Space and a click do nothing. A disabled `ItemTable` row can no longer be dragged with the pointer either, and a disabled `Tree` row no longer opens its menu with a right-click, a long press or `Shift+F10`, as a disabled `ItemTable` row doesn't. A list that highlights an option on its own as you type still picks the first one you can choose, a `TagInput` search that matches only disabled options now lists them, and a `TagInput` option disabled with its own `isDisabled` is refused like one in `disabledKeys`. A fully disabled field or group stays out of the keyboard, and so does a disabled option in a `ListBox` where focus selects (`selectionBehavior="replace"`). Two bugs are fixed along the way: the `Tabs` overflow picker listed a disabled tab as an option you could choose, which activated it, and in an `ItemTable` with tree rows the arrow keys moved focus onto the table itself when the next row was disabled. Tests that expected the arrow keys to skip a disabled item need updating.

### Patch Changes

- [#1733](https://github.com/cube-js/cube-ui-kit/pull/1733) [`b289fbef3`](https://github.com/cube-js/cube-ui-kit/commit/b289fbef3d688b10709f430e3f5023c50f4c101e) Thanks [@tenphi](https://github.com/tenphi)! - `useContextMenu` now follows the element its `targetRef` is attached to when a later render of the component that calls the hook changes it: a target attached later opens the menu on a right-click or long press, and one detached no longer does. It used to bind only to the element present on the first render, so a `Tabs` tab whose context menu was turned on after mount never opened it.

- [#1730](https://github.com/cube-js/cube-ui-kit/pull/1730) [`7f64c5dcc`](https://github.com/cube-js/cube-ui-kit/commit/7f64c5dcc893ba312e7f3c2566f604ed395c49b9) Thanks [@tenphi](https://github.com/tenphi)! - `Menu`, `CommandMenu`: keyboard navigation now stops on a disabled item instead of skipping it, as in the WAI-ARIA menu pattern, so a keyboard or screen reader user hears its label, its `description` (put the reason there) and that it is disabled. In `Menu` that holds for the arrow keys, Home/End and typeahead, in every menu built on it, and for a disabled `Menu.Item.Action` that keeps focus (an icon-only one named by its tooltip, or a loading one); a `Menu` opened with `autoFocus="first"` can now land on a disabled first item. In `CommandMenu` the arrow keys reach it, and typing still highlights the first match that can run. The item stays disabled: dimmed, `aria-disabled`, and Enter, Space and a click do nothing and leave the menu open. While it has focus it keeps the row's focus highlight, so a sighted keyboard user sees where focus is. That holds for any `Item` row that stays focusable while disabled, so an `ItemButton` with a tooltip now shows its focus too. Tests that expected the skip need updating.

## 0.222.0

### Minor Changes

- [#1726](https://github.com/cube-js/cube-ui-kit/pull/1726) [`a0c770b09`](https://github.com/cube-js/cube-ui-kit/commit/a0c770b099fd9ca40032dd4605326f5d39dfad1e) Thanks [@tenphi](https://github.com/tenphi)! - `Layout.Panel` and `Layout.Pane` share a new resize handle. At rest the resizable edge is a border-width line (a panel's own border, or a line the pane now draws), with no gray track and no dots; on hover, while dragging and on keyboard focus it turns into an accent line one pixel wider (2px, or 1.5px over a .5px hairline), centred on a panel's border. At the minimum or maximum size the cursor shows the one direction left. On touch screens a grip shows on the edge and a coarse pointer gets a 20px target. The handle now exposes `aria-valuenow`, `aria-valuemin` and `aria-valuemax` (a pane without a `maxSize` uses the room its container has) and `aria-controls`; `Home` / `End` resize to the minimum / maximum. Panel and pane sizes stay as they were. The content beside a resizable panel loses the 2px gap the old track filled and sits against the panel's border, as beside a fixed panel, so it is 2px wider. Breaking for custom styles: `Layout.Pane` no longer renders the `Drag` and `DragPart` sub-elements; its `ResizeHandler` now holds `Line`, `Grip` and `TouchArea`, which the pane's `styles` reach. A pane that drew its own border on the resizable edge to show it can drop that border.

### Patch Changes

- [#1725](https://github.com/cube-js/cube-ui-kit/pull/1725) [`6a0db5093`](https://github.com/cube-js/cube-ui-kit/commit/6a0db50931d22328146fbe59c252f2171b7f8f58) Thanks [@tenphi](https://github.com/tenphi)! - `Item`: while `autoHideActions` hides the actions, their column now collapses to zero width, as documented, instead of keeping 8px, and the hidden actions can no longer be tapped through the end of the label on a touch screen. Hover, focus and keyboard still reveal them; `preserveActionsSpace` and `ItemButton` are unchanged.

## 0.221.1

### Patch Changes

- [#1720](https://github.com/cube-js/cube-ui-kit/pull/1720) [`1347df53d`](https://github.com/cube-js/cube-ui-kit/commit/1347df53d55c2d00fca7e3171a82d0e046673b48) Thanks [@tenphi](https://github.com/tenphi)! - Update React Aria to 3.53.1, React Stately to 3.51.0 and @react-types/shared to 3.37.0. Remove the unused react-focus-lock dependency.

- [#1718](https://github.com/cube-js/cube-ui-kit/pull/1718) [`134464233`](https://github.com/cube-js/cube-ui-kit/commit/1344642334787093e6d61f08cea6d1fc4cc61cd6) Thanks [@tenphi](https://github.com/tenphi)! - The `uikit:colors` harness tool now runs without the project's install, such as from a package that `harnesspm fetch` downloaded: it loads one bundled file instead of `@tenphi/glaze` and React.

## 0.221.0

### Minor Changes

- [#1716](https://github.com/cube-js/cube-ui-kit/pull/1716) [`a3e2fb382`](https://github.com/cube-js/cube-ui-kit/commit/a3e2fb382fe7cec3ee2579977800d66942657b6d) Thanks [@tenphi](https://github.com/tenphi)! - Borders are a `.5px` hairline on screens of 2dppx and up: `$border-width` (the `bw` unit) is `.5px` there and stays `1px` on lower-density screens and in high contrast. Where the hairline is drawn, `#border`, `#<theme>-border` and `#<theme>-alert-border` step a quarter further from their surface so the thinner line keeps its contrast. Size anything that sits against a border with `bw` (`-1bw`, `(1x - 1bw)`), not a literal `1px`.

### Patch Changes

- [#1716](https://github.com/cube-js/cube-ui-kit/pull/1716) [`a3e2fb382`](https://github.com/cube-js/cube-ui-kit/commit/a3e2fb382fe7cec3ee2579977800d66942657b6d) Thanks [@tenphi](https://github.com/tenphi)! - `Switch` keeps its thumb centred at any border width, and the checked thumb in the medium and large sizes now sits as far from the right edge as the unchecked one does from the left (it was 1px further).

## 0.220.0

### Minor Changes

- [#1714](https://github.com/cube-js/cube-ui-kit/pull/1714) [`32a2feb35`](https://github.com/cube-js/cube-ui-kit/commit/32a2feb350c4435a0b62fd16f355b7ec535d80e9) Thanks [@tenphi](https://github.com/tenphi)! - `ComboBox` takes the `isIdentifier` flag `TextInput`, `TextArea` and `TagInput` already have, for a combobox whose text is a name, key or other identifier. It sets `autocapitalize="none"`, `autocorrect="off"` and `spellcheck="false"` on the input (its `autocomplete` is already `off`), so a phone keyboard no longer capitalizes or autocorrects the typed text; an explicit `autoComplete` still wins. `TextInputMapper` now passes `isIdentifier` from `keyProps` and `valueProps` to its `combobox` input type too, which used to ignore it.

### Patch Changes

- [#1712](https://github.com/cube-js/cube-ui-kit/pull/1712) [`97c18b6d8`](https://github.com/cube-js/cube-ui-kit/commit/97c18b6d86c0c49f2d52dee471767fb59f91bb22) Thanks [@tenphi](https://github.com/tenphi)! - `Radio.Group`: a classic radio's label now wraps within the room the group gets, as documented, instead of running past a narrow container such as a dialog on a phone. A classic group with room keeps its width, and button and tabs groups are unchanged. The overrides that used to make a label wrap (group `width="100%"`, Radio `width="auto"` and `labelStyles={{ whiteSpace: 'normal' }}`) are no longer needed.

- [#1715](https://github.com/cube-js/cube-ui-kit/pull/1715) [`73d0a64a1`](https://github.com/cube-js/cube-ui-kit/commit/73d0a64a1d8cf41816b7d9f9795da383c4aa6320) Thanks [@tenphi](https://github.com/tenphi)! - Picker popovers now size to their options: `Picker`, `FilterPicker` (list and tree mode), `ComboBox`, `SearchComboBox`, `TagInput` and `CommandTextArea` show long option labels and descriptions in full, however long the list. A popover is never narrower than its trigger (a picker's, at least `30x`) or its field, and never wider than half the viewport or `60x`, whichever is larger, nor than the viewport less a margin, so a phone's popover is no longer held at `30x`. It no longer narrows while open, as the list scrolls or a search filters it. A popover with an explicit `width` in `popoverStyles` or `overlayStyles` is unchanged. Outside a popover too, a `ListBox` or `FilterListBox` sized to its content is now as wide as its longest options and never narrows while mounted, and a `Tree` is as wide as its longest rows; one with a set width keeps it.

## 0.219.1

### Patch Changes

- [#1710](https://github.com/cube-js/cube-ui-kit/pull/1710) [`b92e51a90`](https://github.com/cube-js/cube-ui-kit/commit/b92e51a904c5ae97f0d646b201562f8b5903d1d3) Thanks [@tenphi](https://github.com/tenphi)! - **FilterPicker:** in a tree with `selectionMode="single"`, a search now starts on its first matching leaf, or on the picked leaf when it matches, so Enter, such as a phone keyboard's Search key, picks a match. It used to start on the first row, a folder, and Enter closed that folder.

## 0.219.0

### Minor Changes

- [#1707](https://github.com/cube-js/cube-ui-kit/pull/1707) [`ae9832386`](https://github.com/cube-js/cube-ui-kit/commit/ae9832386c59e3d7c37477c3aa125be58a030752) Thanks [@tenphi](https://github.com/tenphi)! - **FilterPicker:** `treeData` now takes `selectionMode="single"` to pick one leaf from a tree, such as a file in its folders. The tree has no checkboxes; a press, Enter or Space on a leaf picks it (`selectedKey`, `onSelectionChange(key)`) and closes the popover, and on a parent opens or closes it. The popover opens on the picked leaf, with its ancestors open, and the default summary is the leaf's text. Without `selectionMode="single"`, tree mode stays multiple selection with checkboxes. A new `treeItemProps` sets each tree row's `Item` props, such as a `prefix` icon or `suffix` marks, as `Tree`'s `itemProps` does, without `actions`, `autoHideActions` and `preserveActionsSpace`: its type, `CubeFilterPickerTreeItemProps`, is exported. In either tree mode, a press on a row after a touch open, or with `autoFocus={false}`, no longer focuses the search, so a phone's keyboard stays shut.

- [#1709](https://github.com/cube-js/cube-ui-kit/pull/1709) [`392a410d4`](https://github.com/cube-js/cube-ui-kit/commit/392a410d495634cad214aee4b4e367ba9123dd32) Thanks [@tenphi](https://github.com/tenphi)! - **FilterPicker:** in tree mode, a `filter` function now gets the node as its third argument, so a search can match on what the node's text doesn't hold, such as a file's path in its `key`. A filter that returns `false` for a parent keeps it only as the opened ancestor of matching children. Two-argument filters work as before, and list mode is unchanged.

## 0.218.0

### Minor Changes

- [#1697](https://github.com/cube-js/cube-ui-kit/pull/1697) [`bd28c897b`](https://github.com/cube-js/cube-ui-kit/commit/bd28c897ba6d1bf89172d2bc2c4315f9b2fe8aee) Thanks [@tenphi](https://github.com/tenphi)! - The docs ship as plain Markdown in `docs/` again, at short paths such as `docs/components/actions/Button.md` and `docs/Usage.md`, with links that lead to the other pages in the package. `docs/llms.txt` lists every page with a one-line description, and in projects that use [harnesspm](https://www.npmjs.com/package/@tenphi/harnesspm) agents get it as the UI Kit docs index. The Storybook sources (`src/**/*.docs.mdx`) and the Modern Form guides under `src/` no longer ship: read `docs/` instead, where `components/form/ModernForm.md` is the Modern Form guide and the migration guide sits next to it. Links that led nowhere, in Storybook too, now lead to the right page, and the Toast page shows the sections that an unclosed code block hid. UI Kit now pins Glaze 3.2.0 (was 3.1.0), which changes no colors and ships its docs as plain Markdown too, so agents get readable Glaze pages through UI Kit's harness as well.

- [#1699](https://github.com/cube-js/cube-ui-kit/pull/1699) [`a4b7a3923`](https://github.com/cube-js/cube-ui-kit/commit/a4b7a39233d97b5a04fb44bfa02f87642b91cede) Thanks [@tenphi](https://github.com/tenphi)! - `FilterPicker` and `FilterListBox` take `defaultFocusedKey`, the option highlighted when the list opens instead of the first selected option. A list that leads with an action row, such as "Create chart" above the charts, names that row so that Enter right after opening runs the action instead of unchecking a selected option. The list also returns to it whenever the highlighted option leaves the list, as when a search hides it. While it is hidden, disabled or missing, the list highlights the first selected option, else the first, as before. In `FilterPicker` it applies each time the popover opens, and in list mode only.

- [#1700](https://github.com/cube-js/cube-ui-kit/pull/1700) [`a89c7f8d5`](https://github.com/cube-js/cube-ui-kit/commit/a89c7f8d522c007bbf211ba334432d2d6d6fced9) Thanks [@tenphi](https://github.com/tenphi)! - The search inputs of `SearchInput`, `SearchComboBox`, `FilterListBox`, `FilterPicker` (list and tree) and `CommandMenu` set `enterkeyhint="search"`, `autocapitalize="none"`, `autocorrect="off"` and `spellcheck="false"`, so a phone keyboard shows a Search key and neither capitalizes nor corrects a query. To change any of them, `SearchInput` takes the prop or `inputProps` as before, `SearchComboBox` takes a new `inputProps`, and `FilterListBox`, `FilterPicker` and `CommandMenu` take a new `searchInputProps`.

- [#1704](https://github.com/cube-js/cube-ui-kit/pull/1704) [`8c3c31f8a`](https://github.com/cube-js/cube-ui-kit/commit/8c3c31f8a972f815ebdc42ad3d3ed393e34c01e0) Thanks [@tenphi](https://github.com/tenphi)! - Context menus open on a touch long press. Every menu that opens on right-click — `useContextMenu` targets, `Tree` and `Tabs` context menus, `ItemTable` row and column menus and `DataTable` column menus — now also opens at the touch point when a finger is held still for 500 ms, on iOS too, which fires no `contextmenu` event. The menu takes over the gesture: lifting the finger doesn't also press the row, another long-press handler inside the element (such as React Aria's `useLongPress`) no longer fires, a text selection doesn't start, and iOS's link and image callout is off on those elements. A tap, a scroll, a finger that moves, a long press in a text field or on a drag handle such as a column resizer, and a mouse long press behave as before.

### Patch Changes

- [#1700](https://github.com/cube-js/cube-ui-kit/pull/1700) [`a89c7f8d5`](https://github.com/cube-js/cube-ui-kit/commit/a89c7f8d522c007bbf211ba334432d2d6d6fced9) Thanks [@tenphi](https://github.com/tenphi)! - `ColorInput` sets `autocapitalize="none"` and `autocorrect="off"` on its input, so a phone keyboard no longer capitalizes or corrects a color as it is typed.

- [#1701](https://github.com/cube-js/cube-ui-kit/pull/1701) [`84d0ed481`](https://github.com/cube-js/cube-ui-kit/commit/84d0ed481a150532063628deac30f62517657f30) Thanks [@tenphi](https://github.com/tenphi)! - A word longer than the line, such as a long name a user typed, now breaks onto the next line in a dialog's title, when the title is alone in the header, and in block text in its content, such as a paragraph, instead of running past the dialog's edge, where it was cut off. This covers `Dialog`, `AlertDialog` and the content of `DialogForm`, whose title still stays on one line and ends in an ellipsis. Ordinary text wraps as before. The docs now say to keep a dialog title short and put a value the user typed in the content.

- [#1702](https://github.com/cube-js/cube-ui-kit/pull/1702) [`9565dfe4c`](https://github.com/cube-js/cube-ui-kit/commit/9565dfe4c9babd5161497cfab44cb66c064facbf) Thanks [@tenphi](https://github.com/tenphi)! - **Button, ItemButton, ItemAction, Action, Item, Select, ToggleGroup, Disclosure:** a control clicked while disabled now acts on the first click after it is enabled. Before, that click did nothing and only a second click worked: Chrome still sends pointer events to a disabled `<button>`, and React Aria kept the press that started there. A disabled control now gets no press handlers, so a click on it still does nothing; `useAction` returns none for a disabled action. A caller's `onPointerDown`, `onPointerUp`, `onTouchStart` or `onTouchEnd` on a disabled `ItemButton`, or an `Item` rendered as a button, no longer runs, as it already did not when the control showed a tooltip.

- [#1700](https://github.com/cube-js/cube-ui-kit/pull/1700) [`a89c7f8d5`](https://github.com/cube-js/cube-ui-kit/commit/a89c7f8d522c007bbf211ba334432d2d6d6fced9) Thanks [@tenphi](https://github.com/tenphi)! - An action in an `Item`'s `actions` now works on a touch screen: a tap runs its `onPress`, follows its link or opens its menu. A mouse release on an action still never runs the menu item it sits in.

- [#1700](https://github.com/cube-js/cube-ui-kit/pull/1700) [`a89c7f8d5`](https://github.com/cube-js/cube-ui-kit/commit/a89c7f8d522c007bbf211ba334432d2d6d6fced9) Thanks [@tenphi](https://github.com/tenphi)! - `ItemButton` with `autoHideActions`: the suffix keeps its end padding while the actions are hidden, instead of touching the row's edge, and `preserveActionsSpace` now reserves the actions' width at rest, so the suffix no longer moves when the row is hovered.

- [#1705](https://github.com/cube-js/cube-ui-kit/pull/1705) [`71e7efda5`](https://github.com/cube-js/cube-ui-kit/commit/71e7efda5a527dcd018ebf77c9ad97e2e6f5d7c7) Thanks [@tenphi](https://github.com/tenphi)! - **Menu, Select, CommandMenu:** a menu or a `Select` list reopened while it still plays its close animation (for example `Escape`, then `Enter` on its button within about a third of a second) now puts focus inside it, on the item a normal opening focuses, and `Escape` closes it. Before, focus stayed on the button and `Escape` did nothing until the user clicked elsewhere.

  **DialogTrigger:** a popover dialog, such as the list of a `Picker` or `FilterPicker` or the calendar of a `DatePicker`, now returns focus to its trigger as soon as it closes rather than once its close animation ends. A key pressed after `Escape` no longer lands in the closing popover for the rest of that animation: before, `Enter` there could clear or change a picker's selection instead of reopening it. A dialog reopened during its close animation now takes focus as on any opening, so a `DatePicker` focuses the selected date again, and a popover reopened then from another control returns focus to that control when it closes. A popover whose action opens a surface that takes focus a frame or more later now needs `shouldRestoreFocus={false}`, as a menu or a modal dialog already does, or its trigger shows focus first.

  Reopened during its close animation, a menu, list or dialog now shows its contents afresh, as an opening after the animation always did, so state kept inside it, such as text typed in it or an uncontrolled `Menu` selection, starts over then too. A dialog with `hideOnClose` keeps its contents, as before.

- [#1706](https://github.com/cube-js/cube-ui-kit/pull/1706) [`5dbeef35e`](https://github.com/cube-js/cube-ui-kit/commit/5dbeef35e9e7402068923f82caf302dd62ce59a1) Thanks [@tenphi](https://github.com/tenphi)! - UI Kit now pins Tasty 3.19.2 (was 3.19.1), which changes no styles. Its `tasty:styles` agent tool now warns about a `#color` or `$token` reference missing from the loaded config, but only when a `--setup` module's `configure()` sets `tokens` or `presets`. UI Kit's palette and component tokens are not part of that config, so with such a setup the tool also warns about UI Kit names like `#surface` or `$dialog-size`. Those warnings are expected, and `uikit:colors` confirms a color name.

## 0.217.0

### Minor Changes

- [#1698](https://github.com/cube-js/cube-ui-kit/pull/1698) [`a4ba9de74`](https://github.com/cube-js/cube-ui-kit/commit/a4ba9de749170ae05787727b1bf06a510c4d1d10) Thanks [@tenphi](https://github.com/tenphi)! - `Alert` takes `theme="neutral"`, the gray card of `disabled` with the regular text color, for a note that carries no status, and `size="small"`, which sets `t4` text and `1x` padding for an alert in a dense panel. They replace a `color` set on a disabled alert and a `preset` and `padding` set by hand.

- [#1686](https://github.com/cube-js/cube-ui-kit/pull/1686) [`ddd015beb`](https://github.com/cube-js/cube-ui-kit/commit/ddd015beb4271a340f23f7a60a23e3d566ecb758) Thanks [@solarrust](https://github.com/solarrust)! - `TextInput`, `TextArea` and `TagInput` take an `isIdentifier` flag for a field that holds a name, key, token or attribute name. It sets `autocapitalize="none"`, `autocorrect="off"`, `spellcheck="false"` and `autocomplete="off"` on the input, so a phone keyboard no longer capitalizes or autocorrects the value and the browser offers no past entries; on `TextInput` and `TextArea` an explicit `autoComplete`, `autoCorrect` or `spellCheck` prop, or any of the four attributes in `inputProps`, still wins, and on `TagInput` an explicit `autoComplete`. `TextInputMapper` takes it in `keyProps` and `valueProps` for its `input` and `textarea` input types. iOS still offers contact AutoFill on such a field: no attribute turns that off.

- [#1687](https://github.com/cube-js/cube-ui-kit/pull/1687) [`01a67e151`](https://github.com/cube-js/cube-ui-kit/commit/01a67e151775b5ce4db8d5d89bf36b6894e8b7b1) Thanks [@solarrust](https://github.com/solarrust)! - `NumberInput` takes `isInteger` for whole-number fields. A phone shows its digit keyboard (an iPhone with a `minValue` of 0 or more), and a typed or pasted fraction stays as typed and marks the field invalid with a translated "Enter a whole number.", which also stops a Form from submitting it. A field's own `{ type: 'integer', message }` rule replaces that text with its message. Use it instead of `formatOptions={{ maximumFractionDigits: 0 }}`, which drops a typed decimal separator, so `1000.50` became `100050`. `useFieldProps` takes a `controlRules` param for a custom control's own form rules, which run ahead of the caller's.

- [#1689](https://github.com/cube-js/cube-ui-kit/pull/1689) [`b0fff31bb`](https://github.com/cube-js/cube-ui-kit/commit/b0fff31bb38d3f503fc61c267d360c364cbe5edc) Thanks [@solarrust](https://github.com/solarrust)! - `PasswordInput`, `TextInput` and `TextArea` take `ignorePasswordManagers`, for a secret that is not the user's own login (an API key, an OAuth client secret, a private key) and the text field paired with it. It sets `data-1p-ignore`, `data-lpignore`, `data-form-type="other"` and `data-protonpass-ignore`, the attributes 1Password, LastPass, Dashlane and Proton Pass read as an opt-out where they ignore `autocomplete="off"` (each documents its own effect: no save or fill, no icon, no autofill, skipped). It also sets `data-bwignore`, which Bitwarden's release builds don't honour today, so Bitwarden may still offer. A browser's built-in password manager documents no such opt-out. The same attribute in `inputProps` wins over the flag, and `null` there drops it.

- [#1698](https://github.com/cube-js/cube-ui-kit/pull/1698) [`a4ba9de74`](https://github.com/cube-js/cube-ui-kit/commit/a4ba9de749170ae05787727b1bf06a510c4d1d10) Thanks [@tenphi](https://github.com/tenphi)! - `Result` takes `layout="tight"` for a result in a box that clips, such as a dashboard tile. The icon, title, content and actions are spaced by `gap` alone (`1x` unless you set it), with no padding and no room around the icon, so the actions stay inside the box. It replaces styles that zeroed the `Icon` padding and the `Content` and `Actions` margins.

### Patch Changes

- [#1698](https://github.com/cube-js/cube-ui-kit/pull/1698) [`a4ba9de74`](https://github.com/cube-js/cube-ui-kit/commit/a4ba9de749170ae05787727b1bf06a510c4d1d10) Thanks [@tenphi](https://github.com/tenphi)! - A `Banner` with `shape="sharp"` drops its border along with the radius, as a sharp `Alert` does, so a banner run across the page or stacked with others has no 1px edge.

- [#1688](https://github.com/cube-js/cube-ui-kit/pull/1688) [`090c708a7`](https://github.com/cube-js/cube-ui-kit/commit/090c708a71e0646976478a1b93bc18ed541a933e) Thanks [@solarrust](https://github.com/solarrust)! - **Form:** a form built with `Form.useController` now stores a `NumberInput` the user clears as `null` instead of `NaN`. The field reads as empty: `type`, `min`, `max` and other format rules skip it and `required` (or `isRequired`) reports it, so an optional number field can be cleared and submitted, and a number typed and cleared back to a `null` default no longer counts as an edit (`isDirty`, the dialog's "Discard changes?"). Form values, `onSubmit`, `onValuesChange` and custom validators now get `null` for a cleared number, so a `Number.isNaN` check there no longer matches it; `Number.isFinite` keeps working, and `?? fallback` now catches it. Type a number field `number | null`, and use `null`, not `NaN`, as an empty number default. The input's own `onChange` and `validate` still receive `NaN`, a `NaN` set from code is still validated, and the legacy form is unchanged.

- [#1698](https://github.com/cube-js/cube-ui-kit/pull/1698) [`a4ba9de74`](https://github.com/cube-js/cube-ui-kit/commit/a4ba9de749170ae05787727b1bf06a510c4d1d10) Thanks [@tenphi](https://github.com/tenphi)! - `Result` is never wider than its container. Content that cannot wrap, such as a long path, used to push it past a container narrower than `80ch`; its width is now `max min(80ch, 100%)`, and its `Content` stays within it.

## 0.216.3

### Patch Changes

- [#1694](https://github.com/cube-js/cube-ui-kit/pull/1694) [`0a5c8e0f2`](https://github.com/cube-js/cube-ui-kit/commit/0a5c8e0f253498302bb619eb3f10cfe15fdb3c99) Thanks [@tenphi](https://github.com/tenphi)! - **Tabs:** a tab's actions (the menu trigger, the close button and custom actions) respond to a tap on a touch screen. Before, only a mouse click worked.

## 0.216.2

### Patch Changes

- [#1692](https://github.com/cube-js/cube-ui-kit/pull/1692) [`90b9299ec`](https://github.com/cube-js/cube-ui-kit/commit/90b9299ec9169b9610ec533eb4f6a18004355bdc) Thanks [@tenphi](https://github.com/tenphi)! - `npx -y @tenphi/harnesspm help uikit:colors` now shows the arguments and options of UI Kit's color lookup tool: `[<part of a token name>...] [--on <surface>] [--format hex|okhsl|okhst|rgb|hsl|oklch] [--json]`. This needs harnesspm 0.8.0 or later; older versions ignore it.

## 0.216.1

### Patch Changes

- [#1690](https://github.com/cube-js/cube-ui-kit/pull/1690) [`9efb152d9`](https://github.com/cube-js/cube-ui-kit/commit/9efb152d987cdc26a524e9c2dc10c2e4bddd00b3) Thanks [@tenphi](https://github.com/tenphi)! - An open popover placed above or below its trigger now keeps its horizontal place while the trigger changes width in place, so a picker whose trigger shows its value (Picker or FilterPicker with multiple selection, a DialogTrigger around a range control) no longer slides sideways under the pointer as the user picks. The popover still follows a trigger that moves, or that resizes and moves at once as a reflow does, still moves back on screen when it grows, and anchors afresh on every opening. Popovers placed beside their trigger are unchanged.

## 0.216.0

### Minor Changes

- [#1684](https://github.com/cube-js/cube-ui-kit/pull/1684) [`087917a8b`](https://github.com/cube-js/cube-ui-kit/commit/087917a8b7825aa31283ba3e7773ba1b41aad267) Thanks [@tenphi](https://github.com/tenphi)! - `ListBox`, `FilterListBox` and `FilterPicker` can load more options as the list scrolls near its end, with the props `ItemTable` uses for infinite scroll: `onLoadMore`, `hasMore`, `isLoadingMore` and `loadMoreMargin`, which defaults as there to the list's height, at least 200 px. `onLoadMore` fires once the end of the list comes within `loadMoreMargin` of view, when the options are too few to fill the list, and when keyboard navigation reaches the last loaded option; it waits while `isLoadingMore` is true. While a page loads, a "Loading more…" row follows the last option, and screen readers hear that more options are loading. While more can load, focus doesn't wrap from the last loaded option to the first.

### Patch Changes

- [#1684](https://github.com/cube-js/cube-ui-kit/pull/1684) [`087917a8b`](https://github.com/cube-js/cube-ui-kit/commit/087917a8b7825aa31283ba3e7773ba1b41aad267) Thanks [@tenphi](https://github.com/tenphi)! - A standalone `FilterListBox` with `items`, a render function and `allowsCustomValue` no longer throws "Maximum update depth exceeded" when a selected key isn't among the items: the selected value is listed at the top as a custom value. `FilterPicker` wasn't affected.

- [#1684](https://github.com/cube-js/cube-ui-kit/pull/1684) [`087917a8b`](https://github.com/cube-js/cube-ui-kit/commit/087917a8b7825aa31283ba3e7773ba1b41aad267) Thanks [@tenphi](https://github.com/tenphi)! - `FilterPicker` shows options that arrive while its popover is open, such as a server search's results with `filter={false}`. With `sortSelectedToTop`, which is on when `items` is set, it kept showing the options it opened with until the next change. With `allowsCustomValue`, a selected value shown as a custom value is listed once when it arrives among the options, in place of the custom value, instead of twice.

- [#1684](https://github.com/cube-js/cube-ui-kit/pull/1684) [`087917a8b`](https://github.com/cube-js/cube-ui-kit/commit/087917a8b7825aa31283ba3e7773ba1b41aad267) Thanks [@tenphi](https://github.com/tenphi)! - `ItemTable` in `paginationMode="infinite"` no longer throws where there is no `IntersectionObserver`, as in jsdom tests: it loads nothing more there, as `ListBox` does.

- [#1684](https://github.com/cube-js/cube-ui-kit/pull/1684) [`087917a8b`](https://github.com/cube-js/cube-ui-kit/commit/087917a8b7825aa31283ba3e7773ba1b41aad267) Thanks [@tenphi](https://github.com/tenphi)! - A virtualized `ListBox` scrolls an option it hasn't rendered yet wholly into view. Moving to it from a search input, as End does in `FilterPicker` and `FilterListBox`, stopped short by the list's top margin and left the last option clipped.

- [#1684](https://github.com/cube-js/cube-ui-kit/pull/1684) [`087917a8b`](https://github.com/cube-js/cube-ui-kit/commit/087917a8b7825aa31283ba3e7773ba1b41aad267) Thanks [@tenphi](https://github.com/tenphi)! - `Picker` shows options that arrive while its popover is open, such as a server search's results. With `sortSelectedToTop`, which is on when `items` is set, it kept showing the options it opened with until the next change. The order still holds while the popover is open: it follows the selection the popover opened with, so selecting an option moves nothing, even when the parent passes new `items` on every render.

## 0.215.2

### Patch Changes

- [#1682](https://github.com/cube-js/cube-ui-kit/pull/1682) [`dcebbe571`](https://github.com/cube-js/cube-ui-kit/commit/dcebbe57179b0e284781f354e5452a36e2dc1e31) Thanks [@tenphi](https://github.com/tenphi)! - `PasswordInput` keeps its value out of the browser's spellchecker, autocorrect and autocapitalization by default (`spellCheck="false"`, `autoCorrect="off"`, `autoCapitalize="none"`), so a shown password or a `multiLine` secret such as a private key is no longer underlined or sent to an enhanced spellchecker. Pass `spellCheck` or `autoCorrect`, or any of the three in `inputProps`, to override one. A `multiLine` `PasswordInput` no longer puts a `type` attribute on its textarea.

## 0.215.1

### Patch Changes

- [#1679](https://github.com/cube-js/cube-ui-kit/pull/1679) [`7e76d4a5f`](https://github.com/cube-js/cube-ui-kit/commit/7e76d4a5f961e1ec95d457832bbe29f7d4850c3b) Thanks [@tenphi](https://github.com/tenphi)! - The published `tasty.config.ts` lets a `Skeleton` take a `fill` style prop without a `tasty/no-protected-restyle` report, as `Layout`'s sections do. A skeleton lays its placeholders out in a plain flow or grid that draws no surface of its own, so a fill behind them is the backdrop of the region it stands in for, the consumer's choice. Its `border` stays protected: the line under the `topbar` layout is UI Kit's.

## 0.215.0

### Minor Changes

- [#1676](https://github.com/cube-js/cube-ui-kit/pull/1676) [`a5e91d5e5`](https://github.com/cube-js/cube-ui-kit/commit/a5e91d5e5eab2b5598e535f327b741897ff0a622) Thanks [@tenphi](https://github.com/tenphi)! - `Item` takes `wrapDescription`: a long description wraps onto more lines instead of ending in an ellipsis. It works on every item that spreads `Item` props, such as `ListBox.Item`, `Select.Item`, `ComboBox.Item`, `FilterPicker.Item` and `Menu.Item`, so a list can show a sentence-long description or a disabled option's reason in full. It defaults to `true` for `type="card"` and `type="header"`, which wrapped before and still do, and `false` otherwise; a card can now pass `false` to keep its description on one line. It replaces a `Description: { whiteSpace: 'normal' }` override, which `tasty/no-protected-restyle` reports.

### Patch Changes

- [#1676](https://github.com/cube-js/cube-ui-kit/pull/1676) [`a5e91d5e5`](https://github.com/cube-js/cube-ui-kit/commit/a5e91d5e5eab2b5598e535f327b741897ff0a622) Thanks [@tenphi](https://github.com/tenphi)! - A `ListBox` option takes its item's own `size` over the list's, for that row only: `<ListBox.Item size="6x">` gives a row tall enough for an avatar beside a name. This covers `ComboBox`, `FilterPicker` and `FilterListBox`, which render their options through `ListBox`; `Select` already did it. The list used to override every item's `size`, so a `size` an item passed without effect now applies: check rows that set one. A named size also keeps the virtualized list's height estimate right.

## 0.214.4

### Patch Changes

- [#1675](https://github.com/cube-js/cube-ui-kit/pull/1675) [`3dfe5b15d`](https://github.com/cube-js/cube-ui-kit/commit/3dfe5b15d388a447a1d7d8a85eb87451114b0f82) Thanks [@tenphi](https://github.com/tenphi)! - The UI Kit agent rule now also covers raw colors in SVG `fill` and `stroke` attributes, and says how to theme them: `currentColor` in the attribute, with a palette token set through Tasty `color` on the SVG or a parent.

- [#1673](https://github.com/cube-js/cube-ui-kit/pull/1673) [`fff6a45d8`](https://github.com/cube-js/cube-ui-kit/commit/fff6a45d8c2c11afa579a06df55e740bf8d627d5) Thanks [@tenphi](https://github.com/tenphi)! - The agent rule `uikit:rules/usage` gets a Typography section that points to the "Typography Presets" section of the Usage Guide, and that section now lists all 30 presets, `c3` and `text` included, each with its size, line height, weight, bold weight and letter spacing.

## 0.214.3

### Patch Changes

- [#1669](https://github.com/cube-js/cube-ui-kit/pull/1669) [`d394cc4b7`](https://github.com/cube-js/cube-ui-kit/commit/d394cc4b7d51caef8fa4ae6c869797ed94bffa42) Thanks [@tenphi](https://github.com/tenphi)! - The published `tasty.config.ts` lets a field (`Select`, `ComboBox`, `Picker`, `FilterPicker`, `ListBox` and the rest) be sized from outside: with `@tenphi/eslint-plugin-tasty` 1.20.0 or newer, `tasty/no-protected-restyle` accepts `popoverStyles`, `overlayStyles`, `listBoxStyles` and `labelStyles` that set only sizing props (`width`, `height`, …), `listStyles` that also sets `margin` and the other placing props, and `headerStyles` and `footerStyles` that set only a container's layout props (`padding`, `gap`, `flow`, …). A look on any of them (`fill`, `border`, `preset`, …), and `triggerStyles`, `inputStyles` and `optionStyles`, are still reported. The optional `@tenphi/eslint-plugin-tasty` peer range rises to `^1.20.0`; an older plugin ignores the new allowances and keeps reporting these props as before.

## 0.214.2

### Patch Changes

- [#1666](https://github.com/cube-js/cube-ui-kit/pull/1666) [`684488ef2`](https://github.com/cube-js/cube-ui-kit/commit/684488ef2491603204323f035bf50da7a05adb70) Thanks [@tenphi](https://github.com/tenphi)! - `FilterPicker` no longer focuses its search input when a touch or pen opens the popover, so a phone no longer raises the on-screen keyboard until the user taps the search. A mouse or keyboard open still focuses it. The `autoFocus` prop now works: `true` always focuses the search on open, `false` never does.

## 0.214.1

### Patch Changes

- [`ca7619783`](https://github.com/cube-js/cube-ui-kit/commit/ca7619783aacf915491474820188826b26b4bcfb) Thanks [@claude](https://github.com/claude)! - `Root` docs: the `font` prop example uses a neutral font name instead of Inter. UI Kit uses the system font stack and loads no webfont, so the example no longer suggests a font that ships with the kit.

## 0.214.0

### Minor Changes

- [#1643](https://github.com/cube-js/cube-ui-kit/pull/1643) [`32a8b5c8a`](https://github.com/cube-js/cube-ui-kit/commit/32a8b5c8a92551ab35797b009d292784a1b009dc) Thanks [@tenphi](https://github.com/tenphi)! - Ship a harness for coding agents. In projects that use [harnesspm](https://www.npmjs.com/package/@tenphi/harnesspm), agents get a short UI Kit rule, an index of the UI Kit docs, and the harnesses of Tasty 3.19.1 and Glaze 3.1.0, which UI Kit now pins: Tasty's styles rule and docs, with `tasty:styles` set up to load UI Kit's config, and Glaze's colors rule adapted to UI Kit's palette, its docs and its theme skill. `@tenphi/eslint-plugin-tasty` 1.19 is now an optional peer: in a project that installs it, agents also get its `tasty-lint` harness, with a rule to lint the styles they change, a page for every `tasty/*` rule, `tasty-lint:check`, and a hook that lints each file they edit. Once a project trusts `@cube-dev/ui-kit`, agents can run `uikit:colors`, which looks up palette tokens and their aliases by name, with their values in light, dark and high contrast and their contrast against their base, or on another surface with `--on <token>`. `tasty:styles`, Glaze's tools and the lint tool and hook also need `@tenphi/tasty`, `@tenphi/glaze` and `@tenphi/eslint-plugin-tasty` trusted. The docs now ship as their sources: the Storybook pages in `src/**/*.docs.mdx` and the Modern Form guides next to `ModernForm.docs.mdx`, which harnesspm indexes as they are. The generated `docs/components`, `docs/*.md` and `docs/llms.txt`, and the copies of Tasty's and Glaze's docs in `docs/tasty` and `docs/glaze`, are gone: read Tasty's and Glaze's docs in those packages or on GitHub.

- [#1661](https://github.com/cube-js/cube-ui-kit/pull/1661) [`d65e078af`](https://github.com/cube-js/cube-ui-kit/commit/d65e078afde849e701da293265b9a618a31fd441) Thanks [@tenphi](https://github.com/tenphi)! - Add `NavTabs`: navigation between routes that looks like `Tabs`. It renders a navigation landmark with a list of real links, marks the one `activeKey` names with `aria-current="page"`, and routes each click through `Root`'s `navigation` adapter, while a modified or middle click, "Copy link" and the hover URL keep the browser's link behavior. It takes `Tabs`' `placement`, `tabListPadding`, `barStyles` and `tabListStyles`. Use it instead of panel-less `Tabs` that navigate in `onChange`.

- [#1656](https://github.com/cube-js/cube-ui-kit/pull/1656) [`637854ac4`](https://github.com/cube-js/cube-ui-kit/commit/637854ac494b02971a8e327796663120d7309247) Thanks [@tenphi](https://github.com/tenphi)! - **TagInput:** the `isClearable` button now clears the whole field: the typed text and every chip but the locked ones (`tagProps` with `isDisabled`). It calls `onChange` once with what is left and announces the removed values. It shows while there is text or a chip to clear, not only while there is text, and is named "Clear all" instead of "Clear text"; the `tagInput.clearText` and `tagInput.clearTextFor` locale keys are now `tagInput.clearAll` and `tagInput.clearAllFor`. `Escape` still clears only the typed text.

- [#1656](https://github.com/cube-js/cube-ui-kit/pull/1656) [`637854ac4`](https://github.com/cube-js/cube-ui-kit/commit/637854ac494b02971a8e327796663120d7309247) Thanks [@tenphi](https://github.com/tenphi)! - **TagInput:** the suggestions popover now opens and closes like `ComboBox`'s. A press in the input opens it, also when the input already has focus, as after `Escape` closed it. A press on the box around the input counts too, with `tagPlacement="inside"` as well, but a press on a chip or a button does not, and a click on the label only focuses the input. Typed text that matches no option keeps the popover closed on a press, and `popoverTrigger="manual"` still opens it only from the chevron and the arrow keys. When no option matches the typed text, the popover stays open and says "No results found" instead of disappearing; the new `emptyLabel` prop replaces the words. With `isLoading`, the popover says "Loading…" while there is no option to show, and the chevron takes the `loading` modifier. With `popoverTrigger="focus"`, the chevron now closes the popover: handing focus back to the input used to open it again.

- [#1656](https://github.com/cube-js/cube-ui-kit/pull/1656) [`637854ac4`](https://github.com/cube-js/cube-ui-kit/commit/637854ac494b02971a8e327796663120d7309247) Thanks [@tenphi](https://github.com/tenphi)! - **TagInput:** `tagPlacement="inside"` puts the chips in the input box, in one wrapping row with the text, for a field with no room below it; `below` stays the default and the preferred layout. One row is exactly the input's height at every size, and the box grows a row at a time. The text is as wide as what is typed, never under 48px: text that does not fit after the chips moves to a row of its own, and is cut only past the full width. The validation icon, clear button and popover trigger ride on the end of the text, so they always wrap together, and a long value or placeholder ends in an ellipsis. Inside, `ArrowLeft` at the start of the text moves to the last chip, `ArrowRight` on the last chip returns to the text, and the arrows stop at the first chip instead of wrapping round. The new `hidePlaceholderWithTags` hides the placeholder once there is a value, in either placement.

### Patch Changes

- [#1661](https://github.com/cube-js/cube-ui-kit/pull/1661) [`d65e078af`](https://github.com/cube-js/cube-ui-kit/commit/d65e078afde849e701da293265b9a618a31fd441) Thanks [@tenphi](https://github.com/tenphi)! - A link that `Button`, `ItemButton`, `ItemAction` or `Link` renders for `to` no longer carries `type="button"`, which is invalid on an `<a>`: only a button gets a `type`.

- [#1660](https://github.com/cube-js/cube-ui-kit/pull/1660) [`6fdc8b40e`](https://github.com/cube-js/cube-ui-kit/commit/6fdc8b40e391ecb8c6617a074f5b17a4e6b52752) Thanks [@tenphi](https://github.com/tenphi)! - `InfoBadge`: a tap on a touch screen now opens the tooltip of a non-interactive badge, including every field's `labelTooltip`. A second tap, a tap on the tooltip or anywhere else, or `Escape` closes it, and the tap that closes it never reaches what the tooltip covers. Mouse hover works as before.

  `Tooltip`: a material tooltip (`isMaterial`) is now a top layer. A press on it no longer closes a Dialog, Popover or Tray, and an open modal leaves it reachable by focus and by screen readers.

- [#1659](https://github.com/cube-js/cube-ui-kit/pull/1659) [`e4a009f63`](https://github.com/cube-js/cube-ui-kit/commit/e4a009f63c4506fa2598b3c1c24d3d58c8ac8b74) Thanks [@tenphi](https://github.com/tenphi)! - `Tabs` no longer scrolls the page to bring the active tab into view. When a tab becomes active, on mount or on a selection change, only the tab strip scrolls so that tab is fully visible: a page with a tab strip below the fold now opens at its top instead of scrolled down to the strip.

- [#1656](https://github.com/cube-js/cube-ui-kit/pull/1656) [`637854ac4`](https://github.com/cube-js/cube-ui-kit/commit/637854ac494b02971a8e327796663120d7309247) Thanks [@tenphi](https://github.com/tenphi)! - **Tag:** a default-theme tag now takes the standard `#border` instead of the text color at 20%, which read darker than any field's; themed tags keep their own borders and `special` stays borderless. The close mark on a closable `Tag` and on a `TagInput` chip is quieter: a 12px glyph at 60% of the label color, full color on hover or press, with the button's target unchanged. `closeButtonStyles` still overrides it.

## 0.213.0

### Minor Changes

- [#1654](https://github.com/cube-js/cube-ui-kit/pull/1654) [`db345c310`](https://github.com/cube-js/cube-ui-kit/commit/db345c310829c073c6ad7386526c57650649de3c) Thanks [@tenphi](https://github.com/tenphi)! - Affected fields, layout components, overlays, tabs, trees and tables forward supported QA, class, inline style, token and modifier props to their control or root. Radio, checkbox, color swatch and toggle groups follow the same contract, and `ToggleGroup.Item` accepts integration styles and classes on its button. These component APIs own their slot names and expose `theme` or `title` only where they control appearance or content. `Slider`, `RangeSlider`, `HueSlider` and `Label` honor a caller-provided `qa`.

- [#1651](https://github.com/cube-js/cube-ui-kit/pull/1651) [`6788c5357`](https://github.com/cube-js/cube-ui-kit/commit/6788c53576b18b0591822e31cf9a75c385029d85) Thanks [@tenphi](https://github.com/tenphi)! - **ToggleGroup:** a new form field, a joined row of toggle buttons that holds a value. In `selectionMode="single"` (the default) at most one item is on, and pressing it again clears the selection; in `selectionMode="multiple"` each item toggles on its own. It takes `Picker`'s selection API (`selectedKey` / `defaultSelectedKey`, `selectedKeys` / `defaultSelectedKeys`, `onSelectionChange`), binds to a `Form` as a key or `null` in single mode and an array of keys in multiple mode, and takes `size`, `type` (`outline`, `outline-2`, `clear`) and the field props. Items are `ToggleGroup.Item` with `icon`, `children`, `tooltip`, `aria-label` and `isDisabled`, keyed by their React `key` or an explicit `id`. A single group is a `radiogroup` and a multiple one a `toolbar`: the arrow keys move between the items, Space and Enter toggle them, and the group is one tab stop. A disabled item with a tooltip stays focusable so the keyboard can reach the reason. It looks like `Radio.Group type="button"`, and the two share one style definition. Use `Radio.Group type="button"` when exactly one option must always be selected.

### Patch Changes

- [#1652](https://github.com/cube-js/cube-ui-kit/pull/1652) [`c4a92bc0b`](https://github.com/cube-js/cube-ui-kit/commit/c4a92bc0b4361ca89cb8213c09230fe373f35272) Thanks [@tenphi](https://github.com/tenphi)! - `RadioGroup` (with `Radio.ButtonGroup` and `Radio.Tabs`), `CheckboxGroup` and `ColorSwatchGroup` now put the caller's `qaVal`, `className`, `style`, `tokens` and `mods` on the group element, as `ToggleGroup` and `Picker` do. A caller's `mods` go over the group's own, and its `tokens` merge with them. `CheckboxGroup` also takes the caller's `qa`.

- [#1649](https://github.com/cube-js/cube-ui-kit/pull/1649) [`95f5cea72`](https://github.com/cube-js/cube-ui-kit/commit/95f5cea72c40e76f41a31708ed04efe9613c0abd) Thanks [@tenphi](https://github.com/tenphi)! - An open overlay that changes size now moves to stay on screen, as it does when it opens. Before, it kept the place it opened in: a menu that gained a longer item while open ran past the screen edge, a submenu or popover whose content grew ran past the bottom, a `Select` list squeezed against the edge cut its new option short, and a `DateRangePicker` with `hideTrigger` paged to a six-week month ran off the screen. This covers `MenuTrigger` and its submenus, `DialogTrigger` popovers (and so `Picker`, `FilterPicker`, the date and period pickers, `ColorPicker` and `ColorInput`), `Select` and `DateRangePicker` with `hideTrigger`, on every opening. The lists of `ComboBox`, `SearchComboBox`, `TagInput` and `CommandTextArea` re-place too: a list that opened above its field because it was long moves back below once filtering shortens it. A `Select` list wider than the screen now keeps its `containerPadding` margin (8px by default) on the right too, instead of touching the edge.

- [#1651](https://github.com/cube-js/cube-ui-kit/pull/1651) [`6788c5357`](https://github.com/cube-js/cube-ui-kit/commit/6788c53576b18b0591822e31cf9a75c385029d85) Thanks [@tenphi](https://github.com/tenphi)! - **Radio.Group `type="button"`:** the group isolates its stacking (`isolation: isolate`), so the selected button, which is raised above its neighbours to show its border, can no longer paint over a sticky header or another positioned element outside the group. And an `xsmall` button is at least 26px wide instead of 24px: its neighbours cover one border width of each side, so it keeps a 24px target (WCAG 2.5.8). The other sizes look the same.

- [#1651](https://github.com/cube-js/cube-ui-kit/pull/1651) [`6788c5357`](https://github.com/cube-js/cube-ui-kit/commit/6788c53576b18b0591822e31cf9a75c385029d85) Thanks [@tenphi](https://github.com/tenphi)! - **Palette:** the label of a selected `outline` or `outline-2` item (a selected `Radio.Group type="button"` button, an `ItemButton type="outline" isSelected`, a `ToggleGroup` item) now meets WCAG AA (4.5:1) in light mode: it measured 4.47:1 on `outline` and 4.20:1 on `outline-2`, and now 4.89:1 and 4.59:1. The `accent-text-soft` tokens behind it, which links and selected `clear` items use too, are a little darker in light mode and a little lighter in dark mode; their high-contrast values and a palette seeded with your own `accent` color are unchanged. And a selected `outline`, `outline-2` or `clear` label now takes the stronger `accent-text` while keyboard focused, as it already did on hover, in every scheme: its fill darkens then too, and the soft label measured 4.46:1 on a focused `outline-2` item.

- [#1653](https://github.com/cube-js/cube-ui-kit/pull/1653) [`6648b89b5`](https://github.com/cube-js/cube-ui-kit/commit/6648b89b5b3f029c2ccc6a4feac1dfc091a083a2) Thanks [@tenphi](https://github.com/tenphi)! - **Tabs:** the selection indicator of `default` and `narrow` tabs now follows the selected tab when it changes size or moves while the selection stays the same: a title that loads after the tab is selected, a renamed tab, a tab before it that grows or shrinks, a tab added or closed before it, a reorder through `keyOrder`, or a change of `tabListPadding`. Before, it kept the width and place it measured when the tab was selected, so a tab opened with a short placeholder title kept a short indicator once its real title loaded, and the published (compiled) build did not re-measure when tabs were added, closed or reordered either.

- [#1647](https://github.com/cube-js/cube-ui-kit/pull/1647) [`828af921d`](https://github.com/cube-js/cube-ui-kit/commit/828af921da3a601d6722a6744b8b2a64e6dd1f9b) Thanks [@tenphi](https://github.com/tenphi)! - **Tabs:** inside an element with `transform: scale(…)`, such as a zoomable canvas, the selection indicator of `default` and `narrow` tabs now sits under the selected tab and stays there when the scale changes, and a strip with more tabs than fit scrolls the active tab fully into view. Before, both were off by the scale: the indicator was placed at the scale's share of the tab's offset and width, and the strip scrolled only that share of the way.

## 0.212.0

### Minor Changes

- [#1644](https://github.com/cube-js/cube-ui-kit/pull/1644) [`b86a6634e`](https://github.com/cube-js/cube-ui-kit/commit/b86a6634e9de869fb8d88236466fb7bf7a856e0c) Thanks [@tenphi](https://github.com/tenphi)! - **Query containers:** more regions are named `inline-size` query containers, so a `Button`'s `collapseState` (`'@(dialog, w < 400px)'`) and any `@(name, …)` style condition can respond to them. `Layout.Container` and `Layout.Center` are the `content` container on their column, as `Layout.Content` is; `Panel` and `ResizablePanel` are `panel`, as `Layout.Panel` is; and `Dialog` is `dialog`. `Card`, `Alert` and `Result` become `card`, `alert` and `result` with the new `isQueryContainer` prop. They are containers only on request because they can be as wide as their content, and a query container ignores its content's width, so a card in a horizontal `Space` or a centered one would shrink to its padding.

  **Breaking — a dialog's width no longer comes from its content.** A container ignores its content's width, so a `Dialog` sized by its content (`width="max-content"`, or a `styles.width` that sets no width of its own, such as `'max 70vw'`) now shrinks to its padding: give it a size or a length. A popover is the exception: it still sizes to what it holds, as the pickers' popovers do, also when `mobileType` shows it as a tray or modal on a phone, and is no container unless you set `isQueryContainer`. A `type="panel"` dialog with no width now takes its width from `size`, as the other types do.

### Patch Changes

- [#1640](https://github.com/cube-js/cube-ui-kit/pull/1640) [`233681c28`](https://github.com/cube-js/cube-ui-kit/commit/233681c2864c619cb8921fdc9f2b6aa0a041cbe9) Thanks [@tenphi](https://github.com/tenphi)! - Scrollbar thumbs are fainter, and `Panel`'s now matches the rest. The default `#scrollbar-thumb` is 20% of `#text` instead of 50%, and `Panel` reads it instead of its own color. To keep the previous default, set `'#scrollbar-thumb': '#text.5'` in your tokens. To keep `Panel`'s previous thumb, pass `tokens={{ '#scrollbar-thumb': '#dark.2' }}` to it.

- [#1642](https://github.com/cube-js/cube-ui-kit/pull/1642) [`10b353822`](https://github.com/cube-js/cube-ui-kit/commit/10b35382238adcbb9130f1a6c65df8adfb4cbf43) Thanks [@tenphi](https://github.com/tenphi)! - `ResizablePanel`'s `innerStyles` now merges with the panel's own inner styles instead of replacing them. The fix is in `mergeProps`, which now merges `styles` and every `*Styles` key (`innerStyles`, `inputStyles`, …) whenever both objects hold a styles object for that key, whether or not they also pass `styles`.

## 0.211.0

### Minor Changes

- [#1629](https://github.com/cube-js/cube-ui-kit/pull/1629) [`7280e30ac`](https://github.com/cube-js/cube-ui-kit/commit/7280e30ac9bd49ab2983712efd106d4d486584e6) Thanks [@tenphi](https://github.com/tenphi)! - **Form (modern controller):** an empty field (`''`, `undefined` or `null`) is left to `required`. `pattern`, `type` and `whitespace` no longer reject it (`min`, `max`, `len` and `enum` already passed it), so an optional field that was typed into and cleared can be submitted, and an untouched optional `type: 'email'` field no longer fails. Custom `validator` functions still run on empty values. If a rule relied on `pattern`, `type` or `whitespace` to reject an empty value, add `required: true` to it. A `transform` can't turn an empty value into a checked one: a cleared field passed through `Number` is still empty.

  The dismiss prompt ("Discard changes?") no longer asks after a field is typed into and cleared back to an empty default, so dialogs don't need to seed `''` defaults for it. `isDirty` and `dirtyFields` are unchanged and still report `''` over an `undefined` default. The legacy `Form.useForm()` engine is unchanged.

### Patch Changes

- [#1629](https://github.com/cube-js/cube-ui-kit/pull/1629) [`7280e30ac`](https://github.com/cube-js/cube-ui-kit/commit/7280e30ac9bd49ab2983712efd106d4d486584e6) Thanks [@tenphi](https://github.com/tenphi)! - **DatePicker, DateRangePicker, PeriodPicker:** the calendar button sits at the right edge of a field wider than its date, like any other input's suffix, instead of right after the date segments. The field is still never narrower than its segments.

- [#1629](https://github.com/cube-js/cube-ui-kit/pull/1629) [`7280e30ac`](https://github.com/cube-js/cube-ui-kit/commit/7280e30ac9bd49ab2983712efd106d4d486584e6) Thanks [@tenphi](https://github.com/tenphi)! - **ListBox and the components built on it (FilterListBox, FilterPicker, ComboBox, Picker, SearchComboBox):** a long `emptyLabel` wraps to the list's width, in FilterPicker's list and tree mode too, instead of being cut to one line. A whole message is readable, and an action in it, such as a Retry button, stays inside the popover. Short labels look the same.

## 0.210.0

### Minor Changes

- [#1633](https://github.com/cube-js/cube-ui-kit/pull/1633) [`ccdf7a83e`](https://github.com/cube-js/cube-ui-kit/commit/ccdf7a83e0f92f1bd87fd76b62f55c80c9da38e7) Thanks [@tenphi](https://github.com/tenphi)! - `Layout.Header` takes a `titlePreset` prop (`h1`–`h6`) that sets the title's typography preset apart from its `level`, so a page title can be an `h1` in the document outline and look like an `h3`: `<Layout.Header title="Billing" level={1} titlePreset="h3" />`. It replaces a `styles={{ Title: { preset } }}` override, which `tasty/no-protected-restyle` reports.

### Patch Changes

- [#1633](https://github.com/cube-js/cube-ui-kit/pull/1633) [`ccdf7a83e`](https://github.com/cube-js/cube-ui-kit/commit/ccdf7a83e0f92f1bd87fd76b62f55c80c9da38e7) Thanks [@tenphi](https://github.com/tenphi)! - The published `tasty.config.ts` lets a container that draws no fill and no border of its own (`Layout`, `GridLayout`, `Panel`, `ResizablePanel`, `Content`, `Header` and `Footer`) keep `fill` and `border`, so `tasty/no-protected-restyle` accepts a page backdrop such as `<Layout fill="#surface-2">` or a divider such as `<Panel border="top">`. `Layout`'s sections (`Layout.Content`, `Layout.Header`, `Layout.Toolbar` and the rest) keep `fill` only: the border that separates stacked sections is UI Kit's. `Card`, `Layout.Panel` and the other containers with a surface of their own stay as they were. Every container also keeps `textAlign`, which aligns the content it holds, and `container`, which names it for its content's container queries.

## 0.209.0

### Minor Changes

- [#1632](https://github.com/cube-js/cube-ui-kit/pull/1632) [`0191fdd15`](https://github.com/cube-js/cube-ui-kit/commit/0191fdd15921ce26e1e8ddd689bde5a1a919b4fd) Thanks [@tenphi](https://github.com/tenphi)! - `Button` can collapse to fit a narrow window or container. `collapseState` says when: `true` for `@mobile`, a viewport narrower than 920px, or any state or condition, such as `'@(page, w < 864px)'`; it works in CSS, so crossing it re-renders only the button. `isCollapsed` collapses it from JavaScript, and `autoCollapse` collapses it while the row it sits in can't fit every child at full width, which follows the real width of the labels in any language. The button collapses when any of them says so. Collapsed, a button with an icon shows only the icon, its label kept as the accessible name and shown as the tooltip, and a button with a `shortLabel` shows that label instead. A button with neither warns that it has nothing to collapse to. UI Kit now registers the `@mobile` state (`@media(w < 920px)`) for every component's styles.

- [#1630](https://github.com/cube-js/cube-ui-kit/pull/1630) [`8e4f68651`](https://github.com/cube-js/cube-ui-kit/commit/8e4f6865122dd51e4c0578fc054874955754b130) Thanks [@tenphi](https://github.com/tenphi)! - `FileInput` is easier to read and lines up with the inputs around it. The "Choose file" chip's label uses the accent text color instead of the accent fill, so it meets WCAG AA in light, dark and both high-contrast schemes (it was as low as 2.8:1 in dark), and it is medium weight with hover, pressed and drag-over feedback. "No file selected" (or the `placeholder`) is a softer gray than a chosen file name, still AA. The box is drawn like a text input's box: the same height at each `size` (28, 32 and 40px; `size` used to have no effect), the same border, focus and validation colors, and it now fills the width of its field as other inputs do. Pass `controlWidth` (or `width`) to make it narrower; a file name that does not fit ends in an ellipsis. Disabled uses the disabled colors. The pointer cursor now also shows over the "Choose file" chip. Space now opens the file dialog, as Enter does.

### Patch Changes

- [#1632](https://github.com/cube-js/cube-ui-kit/pull/1632) [`0191fdd15`](https://github.com/cube-js/cube-ui-kit/commit/0191fdd15921ce26e1e8ddd689bde5a1a919b4fd) Thanks [@tenphi](https://github.com/tenphi)! - UI Kit runs on Tasty 3.18.0 (`@tenphi/tasty`). A state alias, global or local to a component's styles, can now use other aliases in its expression, such as `'@compact': '@mobile & !expanded'`; before, Tasty dropped such an alias with a warning. A circular alias never matches and warns with `CIRCULAR_STATE_ALIAS`.

- [#1632](https://github.com/cube-js/cube-ui-kit/pull/1632) [`0191fdd15`](https://github.com/cube-js/cube-ui-kit/commit/0191fdd15921ce26e1e8ddd689bde5a1a919b4fd) Thanks [@tenphi](https://github.com/tenphi)! - A `Button` whose label starts or stops truncating, for example when its container is resized, keeps its DOM node and its keyboard focus. The automatic tooltip used to wrap the button only while the label was cut off, so React replaced the `<button>` element each time and focus dropped to the page. The tooltip is now mounted beside the element instead of around it, and only while there is one. The same applies to every component with an automatic or toggled tooltip: `Item`, `ItemButton` and `Menu` items, `TextItem`, the `Layout.Header` title, `InlineInput`, `Checkbox`, `Switch`, `Radio` and text inputs. A component whose tooltip never turns on runs none of the tooltip's logic. `Item`'s private `isDynamicLabel` prop is removed: it kept the tooltip mounted only to avoid that remount.

## 0.208.0

### Minor Changes

- [#1616](https://github.com/cube-js/cube-ui-kit/pull/1616) [`17e92e5ea`](https://github.com/cube-js/cube-ui-kit/commit/17e92e5ea5d4de7a4c5ef1211b46547a6c2577fd) Thanks [@tenphi](https://github.com/tenphi)! - The palette runs on Glaze 3 (`@tenphi/glaze` 3.0.1). `shadow-sm` / `shadow-md` / `shadow-lg` are tuned for Glaze 3's shadow model so they keep the depth they had in light and dark mode on the default surface (with tinted surfaces the dark shadows come out up to about 1.4 tones lighter). In high-contrast dark mode, where the surface is black, they are now transparent instead of opaque black. In the light scheme at normal contrast no color moves by more than 1 tone. Elsewhere colors move by up to about 3 tones (code syntax colors in light high contrast), most by under 1.5, and every text color keeps its WCAG level.

  UI Kit re-exports Glaze, so code that imports Glaze functions or types from `@cube-dev/ui-kit` now gets Glaze 3: it throws on invalid input that 2.x resolved to wrong colors, and some output options are gone. See "Upgrading Glaze" in Glaze's migration guide (`docs/glaze/migration.md` in this package).

### Patch Changes

- [#1623](https://github.com/cube-js/cube-ui-kit/pull/1623) [`d29a8bf73`](https://github.com/cube-js/cube-ui-kit/commit/d29a8bf73bf3789a13542cf2a79764494d3204a0) Thanks [@tenphi](https://github.com/tenphi)! - `type="primary"` buttons (also `Item` and `ItemAction`) no longer draw a visible border. The old border was a lighter, more saturated shade of the fill that glowed in dark mode, so filled buttons looked larger than outline buttons of the same size. The fill now covers the whole button. Inside `Button.Split`, primary halves are divided by a 1px gap that shows the background behind the split, instead of a shared border. The `current` theme keeps its rim on disabled buttons. The `*-accent-surface-border` tokens are still published.

## 0.207.0

### Minor Changes

- [#1625](https://github.com/cube-js/cube-ui-kit/pull/1625) [`e555c3add`](https://github.com/cube-js/cube-ui-kit/commit/e555c3addac1f3e9f05824ba716588bc53a4b70c) Thanks [@tenphi](https://github.com/tenphi)! - `Button` takes a `shape` prop (`button`, `card`, `sharp` or `pill`) with the same names as `Item`'s, so a round, square-cornered or card-radius button no longer needs a `radius` override. A `link` button and the joined edges inside a `Button.Split` keep their own radius.

## 0.206.3

### Patch Changes

- [#1622](https://github.com/cube-js/cube-ui-kit/pull/1622) [`1bef6a8a3`](https://github.com/cube-js/cube-ui-kit/commit/1bef6a8a32e8a695041f3f9432b209f003d0bb3d) Thanks [@tenphi](https://github.com/tenphi)! - The published `tasty.config.ts` lets containers (`Card`, `Panel`, `Layout`, `Alert`, `Result`, `Skeleton` and the rest) keep `display`, so `tasty/no-protected-restyle` accepts a `display: 'flex'` or `'grid'` that their other layout props need on a block container such as `Card`.

## 0.206.2

### Patch Changes

- [#1620](https://github.com/cube-js/cube-ui-kit/pull/1620) [`71d0ba43e`](https://github.com/cube-js/cube-ui-kit/commit/71d0ba43e406de359e54cf9a79d29867633af7dc) Thanks [@tenphi](https://github.com/tenphi)! - The published `tasty.config.ts` treats `Alert`, `Result` and `Skeleton` as containers, so `tasty/no-protected-restyle` accepts the props that lay out their content (`padding`, `gap`, `flow`, `place*`, `align*`, `justify*`, `grid*`, `overflow`, `scrollbar`), and a `styles` that sets only those. `Placeholder` also keeps `radius`, the shape of what it stands in for. Their appearance props (`fill`, `border`, `color`, `preset`) are still reported.

## 0.206.1

### Patch Changes

- [#1617](https://github.com/cube-js/cube-ui-kit/pull/1617) [`98a3dc0ea`](https://github.com/cube-js/cube-ui-kit/commit/98a3dc0ea7298bbe925018e6a103bfe9ab52ec66) Thanks [@tenphi](https://github.com/tenphi)! - The published `tasty.config.ts` lists the component tokens the docs offer you, so `tasty/valid-custom-property` and `tasty/valid-color-token` accept them in your code: Dialog's `$dialog-size`, `$dialog-padding-h`, `$dialog-title-padding-v`, `$dialog-content-padding-v` and `$dialog-footer-v`; the `$size` that `Item`, `Button` and the text inputs publish, and Item's `$prefix-gap` and `$suffix-gap`; ItemButton's `$action-size`; ItemTable's row and cell tokens; Layout's `$content-padding`; `$full-label-width`; GridProvider's `$grid-width`, `$columns-amount`, `$column-gap` and `$column-width`; `#slider-thumb`; `$overlay-inset-top`; and the app-wide `$font-sans` and `$font-mono`. Internal component tokens such as `#color-picker`, `$tab-indicator-size` and `$scrollbar-h-left` leave the published list, so the rules report a read of one as a name that isn't yours.

## 0.206.0

### Minor Changes

- [#1610](https://github.com/cube-js/cube-ui-kit/pull/1610) [`7e4dd4d21`](https://github.com/cube-js/cube-ui-kit/commit/7e4dd4d2104914bf4184c3a76e7807719eb04f5c) Thanks [@tenphi](https://github.com/tenphi)! - Add the `@reduced-motion` global state, which `<Root>` registers beside `@dark` and `@hc`. It matches `@media (prefers-reduced-motion: reduce)`, so a style can write `animationPlayState: { '': 'running', '@reduced-motion': 'paused' }`. UI Kit's published `tasty.config.ts` lists it, so `tasty/valid-state-key` and `tasty/no-unknown-state-alias` accept it in a project that extends it. The `Cube` spinner and the table's loading sweep now use it.

### Patch Changes

- [#1613](https://github.com/cube-js/cube-ui-kit/pull/1613) [`8f4872709`](https://github.com/cube-js/cube-ui-kit/commit/8f4872709ab175afc992c5913c2f10fc56caf2a2) Thanks [@tenphi](https://github.com/tenphi)! - A `Select`, `Picker`, `FilterPicker`, `ItemButton` or tab with actions that mounts inside a hidden container (a closed panel or tray) now reserves room for its actions once the container is shown. Before, the row kept a zero-width actions slot until its actions changed, so the caret or the actions drew over the label. Rows shown together, such as every row in a panel that opens, are measured in one pass and updated together, rather than one row at a time.

- [#1609](https://github.com/cube-js/cube-ui-kit/pull/1609) [`b98600b04`](https://github.com/cube-js/cube-ui-kit/commit/b98600b04a25c322d99755cb908b00822ef8775e) Thanks [@tenphi](https://github.com/tenphi)! - `tooltip={{ title, auto: true }}` now works when the label is an element, such as a hash coloured apart from its message: the title shows only while the label is cut off. Before, an element label got no tooltip at all with this setting. This applies wherever the overflow tooltip measures a label: `TextItem`, `Item` (an element `description` too), a classic `Radio`, and a `Button` with a string child directly beside its elements (not inside a fragment or another component). The check reruns when the label resizes or the `title` text changes, so derive a string `title` from the same text. The automatic tooltip without a `title` still measures only string labels.

- [#1610](https://github.com/cube-js/cube-ui-kit/pull/1610) [`7e4dd4d21`](https://github.com/cube-js/cube-ui-kit/commit/7e4dd4d2104914bf4184c3a76e7807719eb04f5c) Thanks [@tenphi](https://github.com/tenphi)! - The published `tasty.config.ts` now lists exactly the tokens, state aliases, presets and recipes UI Kit defines, generated from the runtime, so a project that extends it gets `@tenphi/eslint-plugin-tasty` reports only for names that really don't exist. It adds the typography tokens (`$t4-font-size`, `$h2-icon-size`, …), `$dialog-max-size`, `$tokens-applied`, `$shadow`, `$pointer` and the `text` preset. It drops names UI Kit no longer defines, some of them removed in earlier releases: `#draft`, `#light-grey`, `#pink-01`, `#pink-02`, `#disabled-opacity`, `#tabs-fade-left`, `#tabs-fade-right`, `$leaf-sharp-radius`, `$fade-width` and the `inline` preset, which all render nothing. It also drops the `@mobile` and `@compact` states, which belong to Cube Cloud. `tasty/valid-state-key` and `tasty/no-unknown-state-alias` report them until a project that defines them in its own `configure()` lists them in its own `tasty.config.ts` (`states: ['@mobile', '@compact']`), so add that line in the same change as this upgrade.

- [#1607](https://github.com/cube-js/cube-ui-kit/pull/1607) [`e9e1ff0fd`](https://github.com/cube-js/cube-ui-kit/commit/e9e1ff0fdce441cd09ac64081115660af4581d6e) Thanks [@Zhabrikoff](https://github.com/Zhabrikoff)! - `PrismCode` highlights `WEEK` and `QUARTER` in SQL as keywords, like the other date units, so `DATEDIFF(week, …)` no longer renders plain next to a highlighted `DATEDIFF(day, …)`. This applies to SQL inside YAML and SQL diffs too.

- [#1611](https://github.com/cube-js/cube-ui-kit/pull/1611) [`faf0bd854`](https://github.com/cube-js/cube-ui-kit/commit/faf0bd8546d9539309a1b44bf450f98d1769fa2e) Thanks [@tenphi](https://github.com/tenphi)! - `Radio.Tabs` (`RadioGroup type="tabs"`) now looks like `Tabs type="radio"`, and both take that look from one shared style definition; only the layout differs, as before (its options size to their labels, while tabs share the track equally). Its text is the size `Tabs` uses (12px at the default size, 14px at `large`), its track has the same rounder corners, the selected label stays soft rather than dark, an idle option lightens on hover instead of darkening, and hover moves at the tab speed. The keyboard focus ring sits inside the focused option, as on a tab, instead of around the whole group. A disabled group keeps its white selected chip and shadow and fades only the labels. Nothing changes for `Tabs`, `type="button"` radio groups or classic radios.

- [#1610](https://github.com/cube-js/cube-ui-kit/pull/1610) [`7e4dd4d21`](https://github.com/cube-js/cube-ui-kit/commit/7e4dd4d2104914bf4184c3a76e7807719eb04f5c) Thanks [@tenphi](https://github.com/tenphi)! - Update `@tenphi/tasty` to 3.17.1. It adds compound colors (`'#surface+#dark.04'`), which layer color tokens into one color that works in every color slot, and deprecates mixing two `fill` colors with a comma (`'#dark 4%, #surface'`), which now warns in development. UI Kit's own 74 comma mixes, in the item themes and the table cells, are rewritten as compound colors and compile to the same colors. The table's `$row-overlay-weight` is now a number from 0 to 1 (`0.04` rather than `4%`), because a compound color reads it as the overlay's opacity. Tasty's base config also lists `$icon-size`, which every `preset` sets.

## 0.205.0

### Minor Changes

- [#1605](https://github.com/cube-js/cube-ui-kit/pull/1605) [`e6aa81c4b`](https://github.com/cube-js/cube-ui-kit/commit/e6aa81c4b1fc73e335a7ef11618531580133517d) Thanks [@tenphi](https://github.com/tenphi)! - **DateRangePicker:** a new `hideTrigger` prop drops the calendar button, so the field fits a narrower row. The calendar opens from the field instead: a press in it or an edit of a date (typing, or Up and Down Arrow) opens it and leaves focus in the date being typed, and Alt+Down or Alt+Up opens it and moves focus into it. Tabbing into the field doesn't open it. Escape, a press outside, picking a range without times, or focus moving on to another element on the page closes it.

  **DatePicker, DateRangePicker, DateRangeSeparatedPicker:** `inputStyles` now reaches the date input. It was declared on all three and applied on none, so `inputStyles={{ preset: 't4n' }}` can now make the dates smaller.

- [#1606](https://github.com/cube-js/cube-ui-kit/pull/1606) [`7fb41cac2`](https://github.com/cube-js/cube-ui-kit/commit/7fb41cac20013401226f5c09a18f34868d272d00) Thanks [@tenphi](https://github.com/tenphi)! - A modern `Form` inside a `Dialog` you lay out yourself now asks "Discard changes?" before Escape, a click outside or the close button discards what the user typed, as `DialogForm` does: the form reports its edits to the dialog's `DialogTrigger` or `DialogContainer` with no wiring. A successful submit saves the edits it carried, so a dialog that stays open after saving closes at once until the user types again. The dialog asks while any of its forms has unsaved edits. Set `confirmDismiss={false}` on the trigger or container where backing out loses nothing.

- [#1603](https://github.com/cube-js/cube-ui-kit/pull/1603) [`206ac6c2d`](https://github.com/cube-js/cube-ui-kit/commit/206ac6c2dbbd8fd7fcda88849472087a2f136b47) Thanks [@tenphi](https://github.com/tenphi)! - Add the `$overlay-inset-top` custom property to keep the toast and notification stack below an app's own fixed top bar.

### Patch Changes

- [#1602](https://github.com/cube-js/cube-ui-kit/pull/1602) [`ea54cb1a3`](https://github.com/cube-js/cube-ui-kit/commit/ea54cb1a3ca1bb4f52395df842361e2cf1bd390a) Thanks [@tenphi](https://github.com/tenphi)! - `DateRangePicker` and `DateRangeSeparatedPicker` no longer overflow a container too narrow for one row: the end date wraps onto a second row under the start date. `DateRangeSeparatedPicker` moves its end box to the new row, keeping the dash after the start box. `DateRangePicker` grows its box by one row, with the dash and the calendar button on the first row. Neither field gets narrower than its widest row. With room for one row, nothing changes.

## 0.204.0

### Minor Changes

- [#1600](https://github.com/cube-js/cube-ui-kit/pull/1600) [`b74fae879`](https://github.com/cube-js/cube-ui-kit/commit/b74fae8798a454a8ae4ca8f954cdbaadf83c0fef) Thanks [@tenphi](https://github.com/tenphi)! - A dialog with unsaved edits now asks "Discard changes?" before Escape, a click outside or its close button closes it. `DialogForm` asks while a field the user edited differs from its default; a value set from code is not an edit, and `preserve` never asks. Submit, Cancel, a `close` you call and closing from code still close at once, and a popover never asks. Set `confirmDismiss={false}` on a `DialogForm` that has nothing to lose when the user backs out, such as a confirmation that asks to type a name, or on its `DialogTrigger` or `DialogContainer`, whose explicit value wins. Any other dialog can bind `confirmDismiss` on its `DialogTrigger` or `DialogContainer` to its own unsaved state. **Discard** closes the dialog; **Keep editing**, Escape or a click outside the question returns to the dialog with focus where it was.

## 0.203.0

### Minor Changes

- [#1598](https://github.com/cube-js/cube-ui-kit/pull/1598) [`baa133d04`](https://github.com/cube-js/cube-ui-kit/commit/baa133d04a0177970ec5e320c432cf3a70e6b7f2) Thanks [@tenphi](https://github.com/tenphi)! - Inputs take a `controlWidth` prop: the control's own width. It sizes the element `width` sizes when the input renders bare, in every label position, so beside a side label it sizes the control alone, fixed (`'100px'`), capped (`'max 30x'`) or following its value up to a cap (`'initial max-content 30x'`), however long the label is. `width` stays the space the whole field takes, label included. `controlWidth` wins over `width` on a bare input and over `styles.width`, `wrapperStyles.width` on the date and time pickers and `inputStyles.width` on `FileInput`, and a state map on it resolves against the control. Replace a `styles={{ width }}` that sizes a control beside its label with `controlWidth`. `Slider`'s `inputWidth` prop, which nothing read, is removed.

- [#1595](https://github.com/cube-js/cube-ui-kit/pull/1595) [`60e1d920f`](https://github.com/cube-js/cube-ui-kit/commit/60e1d920fb0613c2987a4df94dddbcdd46e9b7e4) Thanks [@tenphi](https://github.com/tenphi)! - Add ordered section headers to flat ItemTable lists, such as Favorites and Other items. Sections share the table's columns and scrolling, keep records sorted within each section, omit empty groups and preserve record-only pagination, selection and keyboard navigation, including virtualized tables.

- [#1598](https://github.com/cube-js/cube-ui-kit/pull/1598) [`baa133d04`](https://github.com/cube-js/cube-ui-kit/commit/baa133d04a0177970ec5e320c432cf3a70e6b7f2) Thanks [@tenphi](https://github.com/tenphi)! - `TextInput`, `SearchInput`, `PasswordInput`, `NumberInput`, `TextArea` and `CommandTextArea` take `shape="plain"`: a square field box with no border at rest, for a field set flush in a container that draws its edges, such as a toolbar or a panel header. Its border keeps its width, so nothing shifts, and shows in the default field's colours on focus, in a valid or invalid state and in high contrast. `NumberInput`'s step buttons square their corners with it. Use it in place of `styles={{ border: false, radius: false }}`, which also hid the focus border. The default, `shape="default"`, is unchanged.

### Patch Changes

- [#1599](https://github.com/cube-js/cube-ui-kit/pull/1599) [`c19dcb9bd`](https://github.com/cube-js/cube-ui-kit/commit/c19dcb9bda9a330d99db38d584c587f07a13ac6e) Thanks [@tenphi](https://github.com/tenphi)! - Fix `ComboBox` without `allowsCustomValue` ignoring the typed text on `Enter` while the list is closed, as after `Escape` or with `popoverTrigger="manual"`. `Enter` now settles the text the way leaving the input does before a surrounding form submits: it selects the option the text names exactly, or the only one it matches, unless that option is disabled, and otherwise shows the selection again (or clears it with `clearOnBlur`). Before, the form submitted the old value, or none, while the input still showed the typed text. `Enter` and leaving the input now match the text against every option, so after the arrow keys or the chevron open the list with every option on text that matches none, leaving the input no longer selects a lone option the text doesn't match, and `Enter` clears the selection as for any text that matches nothing.

- [#1597](https://github.com/cube-js/cube-ui-kit/pull/1597) [`127ad98c5`](https://github.com/cube-js/cube-ui-kit/commit/127ad98c5873cc726e6effa2ab3146d64262f33e) Thanks [@tenphi](https://github.com/tenphi)! - `ComboBox` and `NumberInput` with a `name` now submit their value in a native `<form>`, as `TextInput` and `Select` do. A hidden input carries ComboBox's selected key (its typed text with `allowsCustomValue`) and NumberInput's number, not the text either input shows. A disabled field submits nothing. In tests, user-event submits on Enter without a submit button only when the form holds a single `<input>`, and it counts the hidden one, so such a form whose only field is one of these needs a submit button; browsers still submit it.

- [#1598](https://github.com/cube-js/cube-ui-kit/pull/1598) [`baa133d04`](https://github.com/cube-js/cube-ui-kit/commit/baa133d04a0177970ec5e320c432cf3a70e6b7f2) Thanks [@tenphi](https://github.com/tenphi)! - `Tabs` can be themed with the caller's own tokens. It now forwards its `tokens` prop, which it dropped before, and its tabs read current tokens: `#surface-text-soft` for a title, `#primary-accent-text` for the active title of a `default` or `narrow` tab, and `#primary-accent-surface` for the selection indicator. Re-declare those through `tabListStyles`, `styles` or `tokens`, and `$font-sans` for the title font, as described under Theming in the `Tabs` docs. Overriding the legacy aliases `#dark-02`, `#primary-text` and `#primary` on a `Tabs` or its ancestors no longer recolors its tabs.

## 0.202.0

### Minor Changes

- [#1582](https://github.com/cube-js/cube-ui-kit/pull/1582) [`2e9ae4b86`](https://github.com/cube-js/cube-ui-kit/commit/2e9ae4b869695c231534f59a5946217f8b82f28e) Thanks [@tenphi](https://github.com/tenphi)! - `Divider` applies its style props (`margin`, `width` and the rest of its documented set), which it used to drop silently, and takes a new `orientation="vertical"` prop that renders a vertical separator stretching to the height of its row. It no longer claims the `divider` grid area: inside a grid it now takes the next cell, where it used to land in an extra implicit column with zero width. A divider with text is now a separator named by that text for screen readers, and every divider carries `data-qa="Divider"` unless you pass `qa`. A component built with `tasty(Divider, …)` now renders a real `<hr>` separator too, where it used to render a `div` with no role, so screen readers announce it; hide one that is only decoration with `aria-hidden`.

- [#1586](https://github.com/cube-js/cube-ui-kit/pull/1586) [`045328aee`](https://github.com/cube-js/cube-ui-kit/commit/045328aee0bb0cbca9c454026fc7ad412c10e487) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** an input's style props now place and size its outer element: the field wrapper when its chrome renders, the input itself when it is bare. Adding a label no longer moves `width`, `height`, `flex*`, `gridArea`, `margin`, `inset`, `position` or `zIndex` from the field to the control inside it. When style props size a wrapped field, the input stretches to fill it, unless it has a fixed or capped size of its own (`Checkbox` and `Switch` keep their content width, single-line inputs and a vertical `Slider` their height). `styles` still styles the input and `fieldStyles` the wrapper; a style prop wins over `fieldStyles` for the same key, and only style props make the input fill the field.

  This applies to every field-level input: the `TextInput` family, `SearchInput`, `ColorInput`, `ComboBox`, `SearchComboBox`, `Select`, `Picker`, `FilterPicker`, `ListBox`, `FilterListBox`, `TagInput`, `Checkbox`, `CheckboxGroup`, `RadioGroup`, `Switch`, the sliders, the date and time inputs and pickers, `FileInput`, `ColorPicker` and `ColorSwatchGroup`. They now take exactly the position and dimension style props (`FieldLayoutStyleProps`, exported). Every other style prop is removed from them: the base, block, color and flow groups, such as `fill`, `color`, `border`, `radius`, `shadow`, `outline`, `padding`, `preset`, `font`, `display`, `hide`, `opacity`, `transition`, `textAlign`, `overflow`, `flow`, `gap`, `place`, `placeItems`, `placeContent`, `align`, `alignItems`, `alignContent`, `justify`, `justifyItems` and `justifyContent` (`placeSelf`, `alignSelf` and `justifySelf` stay). Pass those through `styles`.

  Migrating: on a labelled field, check style props that used to size the control. A side-label field's `width` now includes the label column, and `height` includes the label and texts. To size the control alone, use `styles={{ width }}`. A state map on a style prop now resolves against the wrapper on a labelled field, so use media, container or root states there, not input states such as `focused`. `className`, `style`, `qa` and `ref` never move to the wrapper. A `fieldStyles` used only to place or size the field can become style props.

  Fixes: `DateInput`, `TimeInput` and `FileInput` now apply their `styles` and style props, which they dropped before. `RangeSlider` forwards `styles`. `fieldProps.mods` adds to the mods a field wrapper computes instead of replacing them, and a `null` in `fieldStyles` or `fieldProps.styles` now resets that key on the wrapper.

- [#1585](https://github.com/cube-js/cube-ui-kit/pull/1585) [`51727506a`](https://github.com/cube-js/cube-ui-kit/commit/51727506afe59a53c977b4ca931e18ab7ff0f844) Thanks [@tenphi](https://github.com/tenphi)! - `Escape` and `Tab` follow one rule in every field you type into: they go on to a surrounding dialog, which closes on `Escape` and moves focus on `Tab`, unless the field acts on the key or your `onKeyDown` calls `e.preventDefault()`. A prevented `Escape` or `Tab` stays at the input. Check your handlers: `TextInput`, `TextArea`, `PasswordInput` and `SearchInput` with an `onKeyDown` no longer hold `Escape` and `Tab`, so a handler that acts on `Escape` inside a dialog needs `e.preventDefault()` to keep the dialog open. `ColorInput` and an idle `SearchComboBox` no longer swallow them. In `NumberInput`, `TagInput` and `CommandTextArea` a prevented one no longer reaches the dialog, so a `Tab` that inserts a `CommandTextArea` option keeps focus in the field. `ComboBox` now lets the `Escape` or `Tab` that ends an IME composition in Safari reach the dialog too, like every other field.

- [#1587](https://github.com/cube-js/cube-ui-kit/pull/1587) [`cc25d5547`](https://github.com/cube-js/cube-ui-kit/commit/cc25d5547b6e0e76440c8d58340d0fc9728a6845) Thanks [@tenphi](https://github.com/tenphi)! - Add tree-shaped options to `FilterPicker`: pass `treeData` (with `expandedKeys`, `defaultExpandedKeys` and `onExpand`) and the popover shows a checkable `Tree` under the usual header, search and footer. Tree mode is always multiple selection. Its value is every fully checked key, parents included, in tree order: checking a parent checks its children, and a partly checked parent is half-checked. The cascade runs over the whole tree, so a search never unchecks the nodes it hides. A search keeps each match with its subtree and opens the ancestors of deeper matches, then restores the user's expansion when it clears. Focus stays in the search input, which drives the active row: arrows move it, Right and Left open and close it, Space toggles it while the search is empty, and Enter toggles it and closes the popover. The default summary lists the topmost checked nodes, and `renderSummary` receives every checked key in tree order. Nothing in the tree is a tab stop, so Tab moves from the search to the footer. `children` is now optional in `CubeFilterPickerProps`, since a tree-mode picker has none.

  `Tree` changes that come with it: a node's new `textValue` names its checkbox when `title` is not a string, and a `Tree` with an `id` gives each row an id derived from it. In `defaultCheckedKeys` and the array form of `checkedKeys`, a parent key now checks its whole subtree, as in AntD; before, a parent listed without its children rendered unchecked. That holds for a parent whose own checkbox is disabled too, and in an uncontrolled `Tree` a parent the user checked also checks the children `loadData` adds under it later. Checking, unchecking and conducting a parent key now pass through a node whose checkbox is disabled or hidden to the eligible nodes below it, matching how a parent's state already followed them; before, a click stopped at that node and could leave the parent stuck half-checked. The object form `{ checked, halfChecked }` is taken as given, as before. Rows no longer carry `aria-checked`, which `role="row"` does not support (axe `aria-allowed-attr`); each row's checkbox still reports checked and mixed, and the row keeps its `data-checked` and `data-indeterminate` attributes, so a test that read the row's `aria-checked` should read one of those.

- [#1586](https://github.com/cube-js/cube-ui-kit/pull/1586) [`045328aee`](https://github.com/cube-js/cube-ui-kit/commit/045328aee0bb0cbca9c454026fc7ad412c10e487) Thanks [@tenphi](https://github.com/tenphi)! - `Picker`, `FilterPicker` and `ColorPicker` take their trigger's tooltip as `tooltip`, as `Select`, `Button` and `Item` do. `triggerTooltip` still works, but it is deprecated and logs a one-time warning in development. The info badge next to a field's label stays `labelTooltip`.

- [#1591](https://github.com/cube-js/cube-ui-kit/pull/1591) [`363a6c8d7`](https://github.com/cube-js/cube-ui-kit/commit/363a6c8d74ed7ce686367747fc694573f029f8b7) Thanks [@tenphi](https://github.com/tenphi)! - Read-only fields no longer look editable. `isReadOnly`, on a field or from a read-only `Form`, `Checkbox.Group` or `Radio.Group`, now sets a `readonly` mod and a default look: a recessed fill, with the value and label at full contrast. A text box also takes a softer border, except in high contrast. A checked `Checkbox`, an on `Switch` and a selected classic `Radio` show the unchecked outline and a dark mark in place of the brand fill. A read-only field takes no hover state. This covers `TextInput`, `TextArea`, `PasswordInput`, `SearchInput`, `NumberInput`, `CommandTextArea`, `ColorInput`, `TagInput`, `ComboBox`, `SearchComboBox`, `DateInput`, `TimeInput`, `DatePicker`, `DateRangePicker`, `DateRangeSeparatedPicker`, `PeriodPicker`, `Checkbox`, `Switch` and `Radio`. Button and tabs radios get the mod and lose their hover state and pointer cursor, and keep their look. Style the `readonly` key in `styles` or `inputStyles` to change the look.

- [#1583](https://github.com/cube-js/cube-ui-kit/pull/1583) [`b727ba8c0`](https://github.com/cube-js/cube-ui-kit/commit/b727ba8c0a920a6749143699052d7f327a2c1466) Thanks [@tenphi](https://github.com/tenphi)! - Add a `tooltip` prop to `Switch`, as `Checkbox` has: a string or `TooltipProvider` props, shown on hover over the switch and its inline label and on keyboard focus, and describing the input to screen readers. A disabled switch with a tooltip stays focusable, marked `aria-disabled` and inert, so the keyboard reaches the reason it is disabled; not being natively disabled, a switch that is on is part of a plain `<form>`'s submitted data. Without a tooltip it is natively disabled, as before. Wrapping a disabled switch in `TooltipProvider` opens nothing, since it takes no trigger props while disabled; use `tooltip` instead. On a labelled switch, `tooltip` is now the switch's own tooltip rather than the old spelling of `labelTooltip`, so it no longer warns; the info badge is still `labelTooltip`.

- [#1592](https://github.com/cube-js/cube-ui-kit/pull/1592) [`23d29d04a`](https://github.com/cube-js/cube-ui-kit/commit/23d29d04a54a61d3de36dc5351bc1f7c67c5332c) Thanks [@tenphi](https://github.com/tenphi)! - `TextInput`, `NumberInput`, `PasswordInput`, `SearchInput`, `TextArea` and `CommandTextArea` take a `tooltip` of their own, as `Checkbox` and `Switch` do: a string, or `TooltipProvider` props. It is anchored to the field box, opens on hover over it and on keyboard focus, closes on any key, and describes the input. A first `Escape` only closes it, so it doesn't clear a `SearchInput` or close a dialog. A disabled input with a `tooltip` stays focusable so the keyboard reaches it too: it is `aria-disabled` and read-only instead of natively disabled, takes no text, doesn't step, and a click on it or on its label doesn't focus it. Not being natively disabled, its value is part of a plain `<form>`'s submitted data; ui-kit's `Form` is not affected. `tooltip` was the old name of `labelTooltip`, so a caller still passing it for the label badge now gets an input tooltip and no migration warning: rename it to `labelTooltip`.

### Patch Changes

- [#1583](https://github.com/cube-js/cube-ui-kit/pull/1583) [`b727ba8c0`](https://github.com/cube-js/cube-ui-kit/commit/b727ba8c0a920a6749143699052d7f327a2c1466) Thanks [@tenphi](https://github.com/tenphi)! - Keep a disabled `Checkbox` focusable while it has a `tooltip`, as a disabled `Radio` and `Button` already are, so the keyboard can open the tooltip as the mouse does: it is usually the reason the checkbox is disabled. This covers a checkbox disabled on its own and one in a disabled `Checkbox.Group`. Such a checkbox is marked `aria-disabled` and stays inert: `Space` and clicks on the box or its label change nothing. Not being natively disabled, a checked one is part of a plain `<form>`'s submitted data. A disabled checkbox without a tooltip is natively disabled, as before.

- [#1593](https://github.com/cube-js/cube-ui-kit/pull/1593) [`badb2dc57`](https://github.com/cube-js/cube-ui-kit/commit/badb2dc57615ce89c710f91a31df99cb207b9389) Thanks [@tenphi](https://github.com/tenphi)! - A `RadioGroup` (including `Radio.ButtonGroup` and `Radio.Tabs`) or `CheckboxGroup` given `isDisabled={false}` inside a disabled `<Form>` or `<Provider>` now enables its options, as an explicit `false` does on every other field. Before, the group itself was enabled but each option stayed disabled. The same holds for a `CheckboxGroup` given `isReadOnly={false}` inside a read-only form. A group that sets neither prop still follows its form, and an option given `isDisabled` is still disabled inside an enabled group. A group's `isReadOnly` now also makes other fields rendered inside it read-only, such as a `TextInput` next to its options, as its `isDisabled` already disabled them. A loading button radio is now disabled unless the radio itself sets `isDisabled={false}`: a `false` it inherits from its group, form or provider no longer keeps it clickable while it loads.

- [#1588](https://github.com/cube-js/cube-ui-kit/pull/1588) [`7d60390d0`](https://github.com/cube-js/cube-ui-kit/commit/7d60390d0b071f8ba1cee2c2021aebcdec01e322) Thanks [@tenphi](https://github.com/tenphi)! - A disabled `Slider`, `RangeSlider` or `HueSlider` is now disabled as a whole field: its label is muted and its message hidden, as on every other disabled field. Before, `isDisabled` reached only the track and thumbs. In a disabled form, the track now looks disabled too, and an explicit `isDisabled={false}` enables the slider there, as it does every other field.

- [#1589](https://github.com/cube-js/cube-ui-kit/pull/1589) [`0db331834`](https://github.com/cube-js/cube-ui-kit/commit/0db331834fbbc9cd0461f59b9ff0e6607b142c4f) Thanks [@tenphi](https://github.com/tenphi)! - A field given `isDisabled`, `isReadOnly`, `isRequired`, `isInvalid` or `isValid` as `undefined` now keeps the state of its enclosing `<Form>` or `<Provider>`, as it does when the prop is left out. Before, the `undefined` replaced it, so a wrapper passing an optional `isDisabled` through rendered an enabled field inside a disabled form. An explicit `true` or `false` behaves as before. This applies everywhere `useProviderProps` is used: every input, `SearchInput`, `SearchComboBox`, `Label`, the calendars and a nested `Form`. Form presentation props such as `labelPosition`, and `form` itself, are unchanged: `form={undefined}` still detaches a field from its form.

## 0.201.0

### Minor Changes

- [#1579](https://github.com/cube-js/cube-ui-kit/pull/1579) [`4ae238eb0`](https://github.com/cube-js/cube-ui-kit/commit/4ae238eb06d3cf88cc874c0aeabd4c5f3d624321) Thanks [@tenphi](https://github.com/tenphi)! - Update Tasty to 3.15.0 and paint every two-color fill as one solid background color, so axe-core and Lighthouse can check the text contrast of buttons, items and table cells. Table rows now publish `#row-overlay` as an opaque color plus `$row-overlay-weight`, the percentage cells mix it into `#row-base` at. If your table styles set `#row-overlay` to a translucent color such as `#purple.1`, set the opaque color and its weight instead: `'#row-overlay': '#purple', '$row-overlay-weight': '10%'`.

### Patch Changes

- [#1578](https://github.com/cube-js/cube-ui-kit/pull/1578) [`041faedc7`](https://github.com/cube-js/cube-ui-kit/commit/041faedc7b5c102ebcef27e716f96d683aaf32d7) Thanks [@tenphi](https://github.com/tenphi)! - `Tabs` with `type="radio"` now keeps its pill inside the `Tabs` box in an app without a global `box-sizing: border-box` reset. Before, the pill painted `1x` past the box, so it sat `1x` closer to a sibling than the flex `gap` between them, and a `width` on `Tabs` made the pill `1x` wider than that width.

- [#1576](https://github.com/cube-js/cube-ui-kit/pull/1576) [`b0f5e4848`](https://github.com/cube-js/cube-ui-kit/commit/b0f5e4848845f569db97237cc3d2b298c3a313a5) Thanks [@tenphi](https://github.com/tenphi)! - Make interactive ItemTable rows reachable by keyboard without reordering: navigate rows with arrows and Home/End, activate links or actions with Enter, and reach row menus with Tab or Shift+F10. Show row focus with theme-aware background emphasis, preserve focus across virtual windows and row changes, honor the implicit row-header default, and restore overflow tooltips on linked text while keeping native link gestures and cell controls independent.

## 0.200.1

### Patch Changes

- [#1574](https://github.com/cube-js/cube-ui-kit/pull/1574) [`10da2671`](https://github.com/cube-js/cube-ui-kit/commit/10da2671efa8f8bf7141eb1aea82adb003fb16c8) Thanks [@tenphi](https://github.com/tenphi)! - Keep dialogs, trays and popovers open when a control inside already handles Escape, such as a code editor closing autocomplete. The handled key also stays inside the overlay, so an enclosing dialog stays open.

## 0.200.0

### Minor Changes

- [#1573](https://github.com/cube-js/cube-ui-kit/pull/1573) [`7caf4add`](https://github.com/cube-js/cube-ui-kit/commit/7caf4add01f06c1cfa5ed9ef7c7cea92c29fa611) Thanks [@tenphi](https://github.com/tenphi)! - The published `tasty.config.ts` lists the components a consumer customizes through their props rather than by restyling them, as `protectedComponents`. With `@tenphi/eslint-plugin-tasty` 1.12.0 or newer, a project that extends the config gets `tasty/no-protected-restyle` reports for:

  - instance `styles` and `*Styles` props;
  - appearance style props such as `fill`, `color`, `border` or `radius`;
  - `tasty()` wrappers that restyle one of these components.

  Every component is protected except the layout and typography primitives, the `Action` base and the icons. Style props that place or size a component stay allowed. Containers also keep the ones that lay out their content: `Card`, `Panel`, `ResizablePanel`, `Content`, `Header`, `Footer`, `Layout` and `GridLayout`. A component's own prop that shares a name with a style, such as a field's `filter` or `ColorSwatch`'s `color`, passes.

  The rule is a warning in both of the plugin's presets, so a project that uses a preset sees these warnings once it updates. A project that lists its rules sees them only after it enables `tasty/no-protected-restyle`. The Usage docs (Customizing components) describe the contract.

### Patch Changes

- [#1572](https://github.com/cube-js/cube-ui-kit/pull/1572) [`3268c4a5`](https://github.com/cube-js/cube-ui-kit/commit/3268c4a5450af0a8776e40423515975df1d05afa) Thanks [@tenphi](https://github.com/tenphi)! - A virtualized `ListBox` and `Tree`, the `Slider` value label and `DatePicker` segments now size and place themselves through Tasty tokens instead of inline `style`, and render the same. A virtualized `ListBox` takes its height from a spacer, so a `listStyles` height now applies to it: a cap such as `height: 'max 30x'` still caps the list, which now scrolls its whole length at once, and a fixed height, which the inline height used to replace, now sets it. A `position` in `listStyles`, or a `position`, `inset` or `transform` in an option's `styles`, now takes over from the virtualizer's value; before, the inline value won. `Tree` now wraps its rows in a Tasty element with `data-qa="TreeSizer"`.

- [#1567](https://github.com/cube-js/cube-ui-kit/pull/1567) [`72048186`](https://github.com/cube-js/cube-ui-kit/commit/720481868f209b382230ae498870ab205546ef6d) Thanks [@tenphi](https://github.com/tenphi)! - Add the `$outline-offset` token (`1px`), the gap between a focus outline and its element. The focus rings of `Button`, `ItemAction`, `Item`, `InlineInput`, `Checkbox`, `Switch`, `Slider`, `TagInput`'s tags, `Calendar` (at half), `ListBox` options (inward), the `TableBase` column resizer and drop indicator, and the `Layout` and `ResizablePanel` resize handles use it. The `TableBase` and `ListBox` offsets no longer follow `--border-width`. `FileInput`'s padding and `CopyPasteBlock`'s padding and focus border compensate for a border, so they now use the `bw` unit and follow `--border-width`. The `Tabs` drop-indicator offset and `ItemTable`'s search width cap use the `x` unit. Rendered sizes are unchanged at the defaults.

- [#1569](https://github.com/cube-js/cube-ui-kit/pull/1569) [`5e6a5f33`](https://github.com/cube-js/cube-ui-kit/commit/5e6a5f33d8f448a6b152c52c4524123e61319ed7) Thanks [@tenphi](https://github.com/tenphi)! - Stop using the `bw` unit for values that aren't border widths, so changing `--border-width` now moves only borders, dividers and the sizes that make room for a border. Two new tokens cover the shared values:

  - `$ring-width` (`1px`), the width of a hairline focus or selection ring. The hairline focus outlines use it (a field's thick focus ring stays `ow`, `$outline-width`), and so do the rings drawn with `shadow` in `TableBase`, `Tabs`, `ColorSwatchGroup` and the color-picker thumb. `RadioGroup` and `ColorSwatchGroup` also take their ring offset from `$outline-offset` now.
  - `$item-gap` (`1px`), the hairline between adjacent items. `Menu`, `Select`, `ListBox` and the other `listGap` lists, `Item` actions, `Pagination`, vertical `Tabs` and the `Layout` breadcrumbs use it, and `listGap` documents it as its default.

  The resize-handle dot gaps, `Calendar` cell spacing, `DatePicker` segment padding, the `Tabs` indicator, the `TableBase` drop indicators and the resizer's hover line keep their own device-pixel sizes, and `$item-shadow`'s offset is a plain `1px`. Rendered sizes are unchanged at the defaults.

- [#1570](https://github.com/cube-js/cube-ui-kit/pull/1570) [`39629fb1`](https://github.com/cube-js/cube-ui-kit/commit/39629fb15bf0a0735cb9488a5220634bfda21fed) Thanks [@tenphi](https://github.com/tenphi)! - `GridProvider` sets its grid custom properties through `tokens`, so a container resize updates them inline instead of generating a new class for every measured width. Its `width`, `initialWidth` and `gap` props now take a single value (`string | number`): a state map, such as a responsive `gap`, is no longer accepted, since `tokens` take one value. A number now means pixels, and the default `gap` is `0` pixels instead of `'0'`. A unitless value makes `--column-width` invalid, so a string needs a unit (`'8px'`, `'1x'`).

  `InlineInput`'s `inputStyles`, the `resize` prop of `TextInput` and `TextArea`, and `Icon`'s `size` and `stroke` are now merged with Tasty's merge instead of an object spread. A state map without a `''` key in one of them now extends the same property in the styles it is merged over (`styles.Input`, `inputStyles` or `styles`) instead of replacing it. `Panel` now sends its inner style props (`padding`, `gap`, `fill`, …) to the inner element even when the value is falsy, such as `padding={0}`; before, a falsy value went to the outer element.

- [#1571](https://github.com/cube-js/cube-ui-kit/pull/1571) [`aa1ef937`](https://github.com/cube-js/cube-ui-kit/commit/aa1ef937e117a9c45981d043a8873494f37800e3) Thanks [@tenphi](https://github.com/tenphi)! - `Tag` and `Badge` with an icon no longer paint a sliver of their label over the icon or past their edge when squeezed below their label. A cut label now starts right after the icon, and the element clips what passes its edge unless it has end content (a close button, suffix or right icon). A label that fits is placed as before.

- [#1567](https://github.com/cube-js/cube-ui-kit/pull/1567) [`72048186`](https://github.com/cube-js/cube-ui-kit/commit/720481868f209b382230ae498870ab205546ef6d) Thanks [@tenphi](https://github.com/tenphi)! - Update Tasty to 3.14.0 (from 3.13.0). Components that pass their props through `filterBaseProps` (`Block`, `Flex`, `Text`, `Card`, `Action` and others) now apply a consumer's `tokens` instead of dropping them, render a Tasty `theme` as `data-theme`, and render `isChecked` as `data-checked`. `Alert`'s own `theme` prop, its status theme, still renders only through `data-type`. Sub-elements created by `elements` also accept `theme` now.

## 0.199.2

### Patch Changes

- [#1563](https://github.com/cube-js/cube-ui-kit/pull/1563) [`88e80cda`](https://github.com/cube-js/cube-ui-kit/commit/88e80cda412ca4dc637a52b77b5b723ed9e638da) Thanks [@tenphi](https://github.com/tenphi)! - Add two duration tokens: `$overlay-transition` (`250ms`), for a modal, tray or underlay entering and leaving, and `$scrollbar-transition` (`150ms`), for an auto-hiding (tiny) scrollbar fading in and out. `Modal`, `Tray`, `Underlay`, the `Layout` scrollbars and the `Tabs` scrollbar use them, at the same timings as before. Both are listed in the published `tasty.config.ts`.

- [#1559](https://github.com/cube-js/cube-ui-kit/pull/1559) [`ddedc8cb`](https://github.com/cube-js/cube-ui-kit/commit/ddedc8cbbac894e7bb1b7bb3ddce1862ca518d34) Thanks [@tenphi](https://github.com/tenphi)! - Components now pass runtime values through Tasty `tokens` instead of inline `style`. `Prefix`, `Suffix`, `DirectionIcon`, `ResizablePanel`, `Layout.Panel`, `Layout.Pane` and `Layout.Content` keep a `style` you pass them, which their own inline style used to replace. `ComboBox` and `SearchComboBox` take their focused stacking from their styles, so a `styles.zIndex` override now applies.

  `tasty.config.ts` now lists every color token the palette emits (45 were missing, including the `special` theme's accent tokens, the `*-accent-disabled-text`, `*-accent-selected-fill` and `*-accent-surface-border` tokens, and `#current-fill`) and the `@dark` and `@hc` states, so projects that extend it no longer get unknown-token or unknown-state errors for them from `@tenphi/eslint-plugin-tasty`.

- [#1562](https://github.com/cube-js/cube-ui-kit/pull/1562) [`4e44c0a5`](https://github.com/cube-js/cube-ui-kit/commit/4e44c0a510b60eac72fc14b82d07e5aaad77b714) Thanks [@tenphi](https://github.com/tenphi)! - `Tabs`: a tab is now a `type="button"` button, so tabs inside a `<form>` no longer submit it when clicked or activated with Enter or Space, and Enter in a field of a tab panel no longer submits the form through the first tab. With `prerender` or `keepMounted`, each rendered panel now gets its own id, so the selected tab's `aria-controls` points at its own panel instead of the first one.

## 0.199.1

### Patch Changes

- [#1560](https://github.com/cube-js/cube-ui-kit/pull/1560) [`0e634be0`](https://github.com/cube-js/cube-ui-kit/commit/0e634be076dddc9e2e2f98ad92b97ac86ef2f753) Thanks [@tenphi](https://github.com/tenphi)! - `Layout.Panel` in `overlay` mode stays open when a control inside it handles Escape itself and prevents the default, such as a code editor closing its autocomplete; an unhandled Escape still closes it.

## 0.199.0

### Minor Changes

- [#1557](https://github.com/cube-js/cube-ui-kit/pull/1557) [`b4e4e929`](https://github.com/cube-js/cube-ui-kit/commit/b4e4e9293e7724a391c762c788a7b12a68a59fe9) Thanks [@tenphi](https://github.com/tenphi)! - `Dialog`: `width` now takes one value, such as `width="520px"` or `width={600}`, and sets the dialog's preferred width (the `$dialog-size` token) while keeping its type's maximum, so a fixed-width dialog no longer overflows a phone screen. Modals, popovers and fullscreen dialogs stay inside the new `$dialog-max-size` token, trays inside their shell, and takeovers and panels inside the viewport. **Breaking:** a `width` with its own minimum or maximum (`width="64x 120x 90vw"`), a state map or a responsive array no longer works; set it as `styles.width`, which is applied as given. Up to 700px of screen width, modals, popovers and fullscreen dialogs now keep a `2x` gutter on each side instead of `4x`, so they use more of a phone screen. On a narrow screen a default-size tray uses its whole 90vw shell. The `Modal` shell no longer adds a gutter of its own, so content other than a `Dialog` sets its own width. `Dialog` now applies its `tokens` prop, which it used to drop.

## 0.198.2

### Patch Changes

- [#1555](https://github.com/cube-js/cube-ui-kit/pull/1555) [`e19b3e87`](https://github.com/cube-js/cube-ui-kit/commit/e19b3e874564823f603251bc702dbb77d974955f) Thanks [@tenphi](https://github.com/tenphi)! - `DisplayTransition` with native transition timing, as `Select` uses it: a close that interrupts the opening animation now plays its exit to the end. The browser cancels the opening transition as the exit's own one starts, and that cancel used to end the exit at once, so a `Select` list closed right after it opened, as a scroll around it closes it, vanished mid-fade, and a press on one of its options could pick nothing. A reopen that interrupts the exit likewise settles only once the opening transition finishes.

## 0.198.1

### Patch Changes

- [#1553](https://github.com/cube-js/cube-ui-kit/pull/1553) [`e48f3ba9`](https://github.com/cube-js/cube-ui-kit/commit/e48f3ba93d6a7a68dc0f27db18803b211af3006d) Thanks [@tenphi](https://github.com/tenphi)! - Export the types of the compound components: `LayoutComponent`, `GridLayoutComponent`, `TextComponent`, `FormComponent`, `TabsComponent` and `ItemTableComponent`. `NotificationComponent` becomes a named interface. The props types their parts use are exported too (`CubeLayoutFlexProps` and the other `Layout` part props, `CubeCollectionItemProps`, `CubeFieldProps` and `EventBusProviderProps`). An app that exports `tasty(Layout, …)` or another extension of a kit component without a type annotation can now emit its declarations: they name these types, so they no longer fail with TS2883 or TS4023.

- [#1550](https://github.com/cube-js/cube-ui-kit/pull/1550) [`1be7bb5c`](https://github.com/cube-js/cube-ui-kit/commit/1be7bb5c77a9df4f8969f2f96010c6e51fc9d170) Thanks [@tenphi](https://github.com/tenphi)! - A reorderable `ListBox` keeps the `id` and `aria-describedby` you pass it, along with its description and error message. Drag-and-drop had replaced the list's id with one of its own and cleared its description. The search input of a reorderable `FilterListBox` or `FilterPicker` now points `aria-controls` at its list, which it missed while the search was empty.

- [#1554](https://github.com/cube-js/cube-ui-kit/pull/1554) [`7c397a8c`](https://github.com/cube-js/cube-ui-kit/commit/7c397a8c131c0abb0057ea317c975af7a82d7f03) Thanks [@tenphi](https://github.com/tenphi)! - `Select`, `ListBox` and the pickers built on it: a mouse press on an option of a list that closes under it, as a scroll of the page around it closes it, now selects that option even when the list has finished its exit and unmounted before the release. As before, the pointer has to come up inside the box the option had when the press started, and a release elsewhere selects nothing. A `Select` list fades out quickly enough that such a press used to pick nothing.

- [#1553](https://github.com/cube-js/cube-ui-kit/pull/1553) [`e48f3ba9`](https://github.com/cube-js/cube-ui-kit/commit/e48f3ba93d6a7a68dc0f27db18803b211af3006d) Thanks [@tenphi](https://github.com/tenphi)! - Update Tasty to 3.13.0 (from 3.12.0). The kit's declarations now name a component's props type instead of listing each prop, so they shrink from about 2.5 MB to 0.7 MB (`Text.d.ts` from 1.6 MB to 3 KB) and no longer bundle a copy of csstype under `dist/node_modules`. Tasty also exports `TastyExtensionProps` and `ComponentStatics`, and an extension of a component whose props are a union now accepts each member's props, not only the keys they share.

## 0.198.0

### Minor Changes

- [#1534](https://github.com/cube-js/cube-ui-kit/pull/1534) [`0e3733f7`](https://github.com/cube-js/cube-ui-kit/commit/0e3733f78a9692bd113b4f7df9bf2f3661959081) Thanks [@tenphi](https://github.com/tenphi)! - Fields render their chrome only when there is something to show again: a non-empty `label`, a form binding, a `description`, `errorMessage`, `message`, `fieldStyles`, `fieldProps` or `isHidden` prop, whatever it holds, or a `validate` on `TextInput`, `TextArea`, `PasswordInput` and `NumberInput`, which show its errors. A field with none of them renders only the control, as before 0.196.0, so a standalone control without a label no longer needs `isBare` to stay out of a field wrapper. `TagInput` keeps its chrome for its refusal messages, and a custom control that shows the errors of its `validate` can pass `showsValidateErrors: true` to `useFieldProps`. `isBare` still overrides a label and keeps it visually hidden, and `isBare={false}` now renders the chrome anyway, replacing the deprecated `forceField`, which renders it again too.

- [#1534](https://github.com/cube-js/cube-ui-kit/pull/1534) [`0e3733f7`](https://github.com/cube-js/cube-ui-kit/commit/0e3733f78a9692bd113b4f7df9bf2f3661959081) Thanks [@tenphi](https://github.com/tenphi)! - A field's `ref` now points at its control with or without the field chrome, so a bare field's is never `null`, and the new `labelRef` reaches its label; reach the wrapper with `fieldProps={{ ref }}`. `wrapWithField(control, props)` takes no ref, and its three-argument form is deprecated: the `ref` it takes is now ignored, where it used to reach the field wrapper. A bare date picker's `ref.focus()` now focuses its first segment, and `FileInput`'s ref resolves to its element instead of the inner button's handle.

- [#1538](https://github.com/cube-js/cube-ui-kit/pull/1538) [`fc6b517f`](https://github.com/cube-js/cube-ui-kit/commit/fc6b517f651bb41622119231e4a2593aab13f684) Thanks [@tenphi](https://github.com/tenphi)! - `Layout.Panel` in dialog mode now honours `hideOnClose`: the closed dialog is hidden instead of unmounting the panel content, as in the other modes.

- [#1535](https://github.com/cube-js/cube-ui-kit/pull/1535) [`95105399`](https://github.com/cube-js/cube-ui-kit/commit/9510539946d98eda657658618bceffd7645f3330) Thanks [@tenphi](https://github.com/tenphi)! - Add `hideOnClose` to `Layout.Panel` (outside dialog mode): a closed panel is hidden instead of unmounting its content, so the content keeps its state, such as an unsent draft or a request in flight, until the panel reopens. The hidden panel takes no space, no focus and no resize handle.

- [#1542](https://github.com/cube-js/cube-ui-kit/pull/1542) [`48561f64`](https://github.com/cube-js/cube-ui-kit/commit/48561f64a269426368afe1a3dd81e418fa77491f) Thanks [@tenphi](https://github.com/tenphi)! - `TextItem` no longer accepts the `ellipsis` and `nowrap` props it inherited from `Text`. It renders one line truncated with an ellipsis, so both props had no effect, and `ellipsis={false}` could not turn truncation off. Remove them from `TextItem` call sites; for text that wraps, use `Text`.

### Patch Changes

- [#1549](https://github.com/cube-js/cube-ui-kit/pull/1549) [`deeabdce`](https://github.com/cube-js/cube-ui-kit/commit/deeabdce510820ca4177d958a598da3677cb2f23) Thanks [@tenphi](https://github.com/tenphi)! - Make `Alert` themes recognisable at a glance: `note`, `success`, `danger` and `warning` now use their own, more tinted fill and border, through new `#<theme>-alert-surface` and `#<theme>-alert-border` tokens on those four themes. The shared `#<theme>-surface` / `#<theme>-border` tokens, the default and primary themes, Badge and the Item family are unchanged. Also fix `theme="special"` rendering dark text on its purple fill: the label is now white.

- [#1538](https://github.com/cube-js/cube-ui-kit/pull/1538) [`fc6b517f`](https://github.com/cube-js/cube-ui-kit/commit/fc6b517f651bb41622119231e4a2593aab13f684) Thanks [@tenphi](https://github.com/tenphi)! - Fix focus dropping to the page when a `hideOnClose` dialog closes: `DialogContainer` and a popover `DialogTrigger` now return focus to the element that opened them, as they do without `hideOnClose`. Every open of a `hideOnClose` dialog now also moves focus in the way a newly mounted dialog does: to an autofocused text field (a `TextArea` included), or to a submit or primary button, otherwise to the dialog itself, so a reopen keeps its scroll position instead of scrolling back to its first control.

- [#1535](https://github.com/cube-js/cube-ui-kit/pull/1535) [`95105399`](https://github.com/cube-js/cube-ui-kit/commit/9510539946d98eda657658618bceffd7645f3330) Thanks [@tenphi](https://github.com/tenphi)! - Fix a `Layout` that mounts inside a hidden container, such as a closed `hideOnClose` panel or a hidden tab, staying collapsed after it is shown: it now checks its height once it is visible.

- [#1542](https://github.com/cube-js/cube-ui-kit/pull/1542) [`48561f64`](https://github.com/cube-js/cube-ui-kit/commit/48561f64a269426368afe1a3dd81e418fa77491f) Thanks [@tenphi](https://github.com/tenphi)! - The `no-redundant-default-prop` lint rule no longer reports `focusOnHover={true}` on `ListBox` as a restated default, and reports `focusOnHover={false}` instead. The docs had given its default as `true`, but it is `false`: removing `focusOnHover={true}` as the rule suggested stopped options from taking focus on hover.

- [#1538](https://github.com/cube-js/cube-ui-kit/pull/1538) [`fc6b517f`](https://github.com/cube-js/cube-ui-kit/commit/fc6b517f651bb41622119231e4a2593aab13f684) Thanks [@tenphi](https://github.com/tenphi)! - A `hideOnClose` dialog now moves focus as a dialog without it does in more cases. Autofocused buttons, selects, checkboxes, switches, radios, `CommandMenu` and date fields take focus on every open, as autofocused text fields already did, and the last of several autofocused controls wins. Closing a dialog opened from a menu item or from a button in a popover returns focus to that menu's or popover's trigger, and so does unmounting the dialog while it is open. A retained dialog opened from a button in a popover keeps focus instead of losing it to the popover's trigger. `Tab` out of a retained panel, out of a popover that is not dismissable, or from any retained dialog while it closes moves to the controls beside its opener. A dialog opened from a retained one returns focus to that one's opener once that one has closed. A retained dialog nested in another overlay opens above it where the browser supports `moveBefore`, and it focuses itself on open and again half a second later, as `useDialog` does. Any dialog that a screen reader opens now focuses its autofocused control, its submit or primary button, or else the dialog itself, rather than its first control or a destructive button. A kit control's `data-autofocus` set by the consumer is no longer dropped. The DialogContainer docs list what still differs.

- [#1534](https://github.com/cube-js/cube-ui-kit/pull/1534) [`0e3733f7`](https://github.com/cube-js/cube-ui-kit/commit/0e3733f78a9692bd113b4f7df9bf2f3661959081) Thanks [@tenphi](https://github.com/tenphi)! - Update Tasty to 3.10.0 (from 3.9.9). Production builds no longer turn on Tasty's development diagnostics and debug instrumentation by default. An `animation` keeps the case of a camelCase keyframe name and finds a name written after `steps(n, end)`. Global styles set with `useGlobalStyles` apply `@starting` values inside `@starting-style`, emit the local `@keyframes` they use, give every selector in a list its states and sub-elements, and attach `@root()` states on `:root` or `html`, including tokens set with `configure({ tokens })`, to the root itself.

- [#1537](https://github.com/cube-js/cube-ui-kit/pull/1537) [`cab46c5b`](https://github.com/cube-js/cube-ui-kit/commit/cab46c5b8ff8f2f2ee6eea8f90654ebb6daf6fba) Thanks [@tenphi](https://github.com/tenphi)! - Update Tasty to 3.11.1 (from 3.10.0). The kit needed no changes. For apps built on it:

  - `tasty(Base, options)` now applies the options it type-checks: `styleProps`, `modProps` and `tokenProps` become styles, mods and tokens instead of reaching `Base` as unknown props, `variants` apply over the extension's `styles`, and `elements` adds sub-elements. The `variant` option sets the default variant, in `tasty({ variants, variant })` too, where it used to reach the DOM as an attribute.
  - `#clear` is always `transparent` and no longer reads `--clear-color`, so overriding that property has no effect.
  - A `border` or `outline` with no color is drawn in the text color unless `#border` or `#outline` is defined. The kit defines `#border`, not `#outline`.
  - `@media` and `@container` conditions resolve units to literal lengths. The kit's `x`, `r`, `cr`, `bw` and `ow` units are custom properties, which still cannot work in a query condition, and Tasty now reports one there in development.
  - `width: 'stretch'` and the other size styles emit each engine's fallback, `transition: 'zIndex'` transitions `z-index`, container queries over `aspect-ratio` and `orientation` apply, and media query bounds in different units are compared correctly.
  - CSS built with `extractStylesWithChunks()` or `extractStylesForSelector()` also needs `extractConfigProperties()` from `@tenphi/tasty/zero`, once per stylesheet.

- [#1544](https://github.com/cube-js/cube-ui-kit/pull/1544) [`98155248`](https://github.com/cube-js/cube-ui-kit/commit/98155248ddc7600ab38e175331caa59fee874b67) Thanks [@tenphi](https://github.com/tenphi)! - Update Tasty to 3.11.2 (from 3.11.1). The kit needed no changes. A sub-element whose `# @cube-dev/ui-kit ends in a pseudo-element, such as `$: '&::before'`, now applies `@own(...)`to the pseudo-element itself. States a pseudo-element cannot have are dropped with a`PSEUDO_ELEMENT_STATE_IGNORED`warning: modifiers, attributes, classes and tree positions. Before, they produced a selector that never matched, and their default branch never applied either. Put such a condition on the element in`# @cube-dev/ui-kit instead, as in `$: 'a[rel="next"]::before'`. The same holds for a `useGlobalStyles()` selector ending in a pseudo-element, whose `@parent(...)` states now go before the pseudo-element, where they match.

- [#1546](https://github.com/cube-js/cube-ui-kit/pull/1546) [`b7ab8461`](https://github.com/cube-js/cube-ui-kit/commit/b7ab8461536bc929732d4e8ceaafb3fe73c79cf8) Thanks [@tenphi](https://github.com/tenphi)! - Update Tasty to 3.12.0 (from 3.11.2). A faded color such as `#dark.15` now compiles to `color-mix(in oklab, var(--dark-color) 15%, transparent)` instead of relative color syntax, and the selection color of code blocks follows. `color-mix()` is widely available, while relative color syntax needs Chrome 125, Firefox 128 or Safari 18. An opaque token fades to the same color as before. For apps built on the kit:

  - Alpha composes, so a token that is already translucent is faded further. A `$prop` alpha must hold a number: `$fade: '.5'` works, `'50%'` no longer does.
  - `false` writes nothing in `padding`, `margin`, `inset`, `scrollMargin`, `scrollPadding`, the size styles and `outlineOffset`, set directly or under a state. Before, `width: { '': false, ellipsis: 'max 100%' }` wrote `width: auto; min-width: initial; max-width: initial` outside `ellipsis`.
  - Named and system colors, such as `red` or `Highlight`, are colors in `border`, `outline`, `shadow`, `scrollbar`, `fade` and color tokens. They are emitted lowercase.
  - `transition: 'none'` turns transitions off, alone or under a state. Before, it emitted a declaration the browser dropped.
  - A custom property written as CSS keeps its case: `var(--myGap)` no longer becomes `var(--mygap)`.
  - `mergeStyles()` and the `Styles` type are exported from `@tenphi/tasty/zero`, and Tasty's Babel plugin supports Babel 8.

## 0.197.0

### Minor Changes

- [#1532](https://github.com/cube-js/cube-ui-kit/pull/1532) [`31bf64e6`](https://github.com/cube-js/cube-ui-kit/commit/31bf64e64b1414ad01688e2ddd065e3342ec66e9) Thanks [@tenphi](https://github.com/tenphi)! - Support native trays and overlay styles in DialogContainer, and expose Layout.Panel dialogStyles for custom dialog sizing. Consumers can expand a tray through styles without remounting its content. Retained closed trays release page scrolling and modal state.

## 0.196.0

### Minor Changes

- [#1526](https://github.com/cube-js/cube-ui-kit/pull/1526) [`ef9cccec`](https://github.com/cube-js/cube-ui-kit/commit/ef9cccecc90817f62de2ca5157b61cf3f170a618) Thanks [@tenphi](https://github.com/tenphi)! - Fields now render stable field chrome by default, including standalone inputs without a label, so generated validation and TagInput refusal messages stay visible and describe the control without sentinel props. Use `isBare` explicitly for inline controls or controls whose parent owns their field layout; it suppresses chrome even with a label or deprecated `forceField`, while preserving a supplied label for accessibility. Move whole-field layout styles to `fieldStyles` when migrating previously bare controls. An explicit empty `errorMessage` now suppresses the deprecated `message` fallback, and label-less fields no longer reserve a side-label column. Internal composite controls retain their compact presentation.

### Patch Changes

- [#1529](https://github.com/cube-js/cube-ui-kit/pull/1529) [`be50525c`](https://github.com/cube-js/cube-ui-kit/commit/be50525c6d2ac2f381203f805acda294369f48da) Thanks [@tenphi](https://github.com/tenphi)! - `Button.Split` no longer styles the Buttons inside a popover, dialog or menu opened from it. Its `type`, `theme`, `size` and `isDisabled` used to reach every `Button` in that overlay, so a confirm popover's Cancel button on a primary, small split turned primary and small, and was disabled whenever the split was. The split's own Buttons still inherit them, and a `Button.Split` inside an overlay still styles its own Buttons. A workaround that wraps the overlay in `<ButtonSplitContext.Provider value={null}>` is no longer needed and can be removed.

- [#1529](https://github.com/cube-js/cube-ui-kit/pull/1529) [`be50525c`](https://github.com/cube-js/cube-ui-kit/commit/be50525c6d2ac2f381203f805acda294369f48da) Thanks [@tenphi](https://github.com/tenphi)! - `ComboBox` without `allowsCustomValue` no longer selects a disabled item when focus leaves the input. Typing the label of an item in `disabledKeys`, or text that leaves a disabled item as the only match, used to select it on blur and report it through `onSelectionChange`, although it cannot be picked with the pointer or keyboard. Such text now counts as invalid input: the input shows the selected item's label again (or nothing when no item is selected), and with `clearOnBlur` both the selection and the input are cleared. A disabled item that is already selected stays selected when focus leaves. When several items share the typed label, blur now keeps the selected one, or else picks the first enabled one, instead of always taking the first.

- [#1531](https://github.com/cube-js/cube-ui-kit/pull/1531) [`aa0de8ca`](https://github.com/cube-js/cube-ui-kit/commit/aa0de8cadc93e5a9b9512e831ba15f885d687971) Thanks [@tenphi](https://github.com/tenphi)! - `ComboBox`: a press in the input opens a closed list, also when the input already has focus, for example after `Tab` or after `Escape` closed the list. The list shows the options the typed text leaves, and text that matches nothing keeps it hidden, so a press that moves the caret does not change what `Enter` commits. A click on the field label only focuses the input. With `popoverTrigger="manual"` the list still opens only from the chevron and the arrow keys.

  `ComboBox`: a press in the input while the list is open moves the caret and keeps the list open. It used to close the list. The chevron still toggles it.

  `ComboBox` with `isReadOnly` no longer opens its list from the chevron, the arrow keys, a press in the input or `popoverTrigger="focus"`, and `Enter`, `Escape` and blur no longer change its value or text. Read-only used to only hide the clear button.

  `ComboBox` with `allowsCustomValue` commits the typed text trimmed, on `Enter` and on blur, and empty or whitespace-only text clears the selection with `null` instead of committing `''`.

  `ComboBox`: picking the option that is already selected, with a click or `Enter`, keeps it selected and closes the list. It used to clear the value.

  `ComboBox`: the input has `aria-autocomplete="list"`, so screen readers announce that typing filters the options.

  `ComboBox` lets `Escape` and `Tab` reach its ancestors unless it acts on them. `Escape` with the list closed and nothing to clear now closes a surrounding dialog, and `Tab` reaches a dialog's focus containment. `Escape` that closes the list or clears the value still stops at the input.

  `ComboBox`: leaving the field without editing it no longer calls `onSelectionChange(null)` or `onInputChange`. Blur reports only what it changes.

  `ComboBox`: `aria-activedescendant` no longer points at an option the typed text filtered out. It names a shown option or is absent.

  `ComboBox` with `allowsCustomValue`: `Enter` with the list closed commits the typed text, even when it is part of an option's label, so "app" can be committed next to an "apple" option. With the list open, `Enter` still picks the highlighted option.

  `ComboBox`: `onOpenChange` is no longer called on mount and reports only the list showing or hiding. Typing text that matches nothing no longer reports an open and a close on every keystroke. `aria-expanded` follows whether the list is shown.

  `ComboBox` shows the selected option's label once the options load after `selectedKey`, instead of the raw key, and shows the label of `defaultSelectedKey` from the first paint instead of an empty input.

  `ComboBox`: `Enter` pressed right after typing picks the first match. It used to find nothing highlighted yet, so it picked nothing and could submit an enclosing form instead.

  `ComboBox`: the chevron and clear buttons are no longer `Tab` stops, `Tab` closes the list as focus moves on, and closing the list with the chevron returns focus to the input.

  `ComboBox` recognises an exact match with the same locale-aware comparison the filter uses, so text the list shows for an option, such as "ete" for "Été", selects that option on blur.

  `ComboBox` with a controlled `selectedKey` keeps showing the controlled option's label when the parent rejects a pick. The input used to show the rejected option.

  `ComboBox` leaves keys pressed during IME composition to the input method, so the `Enter` that confirms a candidate no longer selects an option or commits half-composed text.

  `ComboBox` with `items` shows items that arrive while its list is open at once. It used to keep showing the previous items until the next keystroke.

  `ComboBox`, `SearchComboBox` and `TagInput` with `size="large"` open a list of large options, as `Select` does. A small field keeps medium options.

- [#1531](https://github.com/cube-js/cube-ui-kit/pull/1531) [`aa0de8ca`](https://github.com/cube-js/cube-ui-kit/commit/aa0de8cadc93e5a9b9512e831ba15f885d687971) Thanks [@tenphi](https://github.com/tenphi)! - `AlertDialog` is now described by its message through `aria-describedby`, so a screen reader reads the message together with the title when it opens. A plain `Dialog` still links no description by default, so a form inside it is not read aloud on open; pass `aria-describedby` to link one.

  `AlertDialog` with `danger` now opens with focus on Cancel, or on the dialog itself when there is no Cancel, instead of on the destructive confirm button, so an Enter pressed out of habit no longer runs it. An explicit `autoFocus` on the confirm action still puts focus there. Dialogs without `danger` still focus the confirm button.

  `AlertDialog` opened through `useAlertDialogAPI` now stays mounted until its exit animation has finished, instead of being removed 50 ms early.

  `Dialog` now contains focus from the moment it opens. A Tab pressed while it was still animating in could move focus to the page behind a modal, where it stayed.

  `DialogTrigger` with `offset={0}` now places a popover flush against its trigger instead of 8px away.

  `DialogTrigger` popovers with `isDismissable={false}` no longer swallow outside presses: the control pressed receives the press, and a text field outside can take focus and be typed into, because the popover no longer holds focus. They stay open when a `Button` outside them is pressed or another popover opens, and still close when a modal, tray, fullscreen or panel dialog opens from another `DialogTrigger`.

  `DialogTrigger` popovers anchored with `targetRef` now close when the anchor scrolls, like popovers anchored to their trigger.

  `DialogTrigger`'s `hideArrow` is deprecated. Popovers have never rendered an arrow, so it has no effect.

- [#1531](https://github.com/cube-js/cube-ui-kit/pull/1531) [`aa0de8ca`](https://github.com/cube-js/cube-ui-kit/commit/aa0de8cadc93e5a9b9512e831ba15f885d687971) Thanks [@tenphi](https://github.com/tenphi)! - `ItemAction`: `excludeFromTabOrder` now takes the action out of the Tab order. The action used to reset it, so `SearchInput`'s clear button and other field actions that ask to stay pointer-only were Tab stops. An explicit `tabIndex` still wins.

- [#1531](https://github.com/cube-js/cube-ui-kit/pull/1531) [`aa0de8ca`](https://github.com/cube-js/cube-ui-kit/commit/aa0de8cadc93e5a9b9512e831ba15f885d687971) Thanks [@tenphi](https://github.com/tenphi)! - `ItemAction`, `ItemButton` and other `Item`-based rows: an open tooltip now adds its id to the row's own `aria-describedby` instead of replacing it, so screen readers read both the caller's description and the tooltip.

  `Item`, `ItemButton`, `TextItem` and other rows with an automatic tooltip: `tooltip={{ title: undefined }}` or `{{ title: null }}` now falls back to the automatic title, like `tooltip={{}}`, instead of opening an empty bubble.

- [#1529](https://github.com/cube-js/cube-ui-kit/pull/1529) [`be50525c`](https://github.com/cube-js/cube-ui-kit/commit/be50525c6d2ac2f381203f805acda294369f48da) Thanks [@tenphi](https://github.com/tenphi)! - A `Layout.Panel` in `overlay` mode no longer closes when you focus a control inside it or a popover, menu or dialog opened from it, so its inputs and buttons can be used. Focus moving into the main content, a backdrop click and Escape still close it; focus moving into another `Layout.Panel` of the same Layout keeps it open. Opening an overlay panel now moves focus to its first control, unless focus already moved elsewhere as it opened, such as to a field with `autoFocus`, and closing it returns focus to the element that had it before, unless focus has moved elsewhere; a panel already open when its Layout first renders leaves page focus alone. A panel opened from a menu item now stays open, and a wrapper that focuses the panel's first control and stops its focus events is no longer needed.

- [#1531](https://github.com/cube-js/cube-ui-kit/pull/1531) [`aa0de8ca`](https://github.com/cube-js/cube-ui-kit/commit/aa0de8cadc93e5a9b9512e831ba15f885d687971) Thanks [@tenphi](https://github.com/tenphi)! - `Select`, `ListBox` and the pickers built on it (`FilterListBox`, `FilterPicker`, `Picker`, `ComboBox`): a mouse press on an option now selects the option it started on when the pointer comes up inside that option's original box, even if the list moved in between, as it does while a popover is still animating in or scrolls while closing. The press used to pick the neighbouring option under the pointer, or nothing. A release over a different option no longer selects that option, and a press interrupted by `Escape` or another key doesn't pick the moved option.

- [#1529](https://github.com/cube-js/cube-ui-kit/pull/1529) [`be50525c`](https://github.com/cube-js/cube-ui-kit/commit/be50525c6d2ac2f381203f805acda294369f48da) Thanks [@tenphi](https://github.com/tenphi)! - `ComboBox`, `SearchComboBox` and `CommandTextArea`: while the list is open, the first click on an enabled control outside it now acts on that control and closes the list, as a click on a UI Kit `Button` already did. A control is a checkbox, switch, radio, text field, native button, link or any other focusable element, in the dialog, popover or menu the field sits in, or anywhere on the page when the field is in none of them. Such a click used to only close the list, so a checkbox stayed unchanged and a text field took no focus until a second click. Focus moves to the control, so the field settles its typed text first, as it does on `Tab`. A click anywhere else still only closes the list and leaves the field focused with its text: on blank space, a dialog's surface or backdrop, or a control outside the dialog or popover the field sits in. A click on a disabled control, including a disabled UI Kit `Button`, which used to commit the typed text, keeps the field's focus and text as well. An enabled UI Kit `Button` or `ItemButton` is still reached from anywhere. `TagInput` now treats blank space in a dialog and controls outside the dialog or popover it sits in the same way; a click there used to move focus away and add the typed text as a tag.

- [#1531](https://github.com/cube-js/cube-ui-kit/pull/1531) [`aa0de8ca`](https://github.com/cube-js/cube-ui-kit/commit/aa0de8cadc93e5a9b9512e831ba15f885d687971) Thanks [@tenphi](https://github.com/tenphi)! - `ListBox` scrolls a long (virtualized) list to the option that receives focus when that option isn't rendered yet: `End`, `Home`, `Page Down`, typeahead, and the selected option when the list takes focus on open or on `Tab`. The option is then focused, and an input pointing `aria-activedescendant` at it (ComboBox) names an element that exists.

  `ListBox` keeps its `role="listbox"` element when it has no items, described by the empty label, so a label's `aria-labelledby` or a search input's `aria-controls` no longer points at nothing. The empty list is a Tab stop, and the list's card shows focus while it has it.

  `ListBox` renders "Select All" as a tri-state `checkbox` (`aria-checked` true, false or mixed) above the list instead of an `option` outside it. It is its own Tab stop, reached with `Tab` or `Shift+Tab` and toggled with `Space`, and no list item is left outside a list. Queries for it by role change from `option` to `checkbox`; its name is unchanged.

  `ListBox` shows "Select All" as checked once every selectable item it shows is selected, including when the items were selected one by one; disabled items don't count. The next press takes the items shown out of the selection, so selected keys that aren't among its items stay selected.

  `ListBox`, `FilterListBox` and `FilterPicker`: under a search or `filter`, "Select All" selects or deselects only the options shown, and selected options the search hides stay selected. It used to select every option, hidden ones included, and its next press cleared them all.

  `ListBox` with `disableSelectionToggle` keeps a re-picked option selected also when `selectionMode` is left to its default, single. It used to apply only with an explicit `selectionMode="single"`.

  `ListBox` reports one `onSelectionChange` call per "Select All" press instead of two, and none when `disallowEmptySelection` keeps the selection.

  `ListBox` section dividers are presentational, so a listbox holds only options and groups. `Menu`, `CommandMenu`, `ListBox` and `FilterListBox` headers no longer carry `role="heading"`, which read any controls inside as part of a title, and their footers drop the invalid `role="footer"`.

- [#1530](https://github.com/cube-js/cube-ui-kit/pull/1530) [`c814fafd`](https://github.com/cube-js/cube-ui-kit/commit/c814fafd11eb9beae65457d04c92dca129e299b6) Thanks [@tenphi](https://github.com/tenphi)! - In `Menu` and `CommandMenu`, the icon, label and description of a navigation item (or of a command item with inline actions) no longer sit on top of the row's `role="menuitem"` anchor as pointer targets. Before, a long label covered the centre of that anchor, so a role-based browser-test click such as Playwright's `getByRole('menuitem', { name }).click()` failed with "intercepts pointer events". Now those slots let presses through to the menuitem anchor, which carries the same `href`, so plain, modified, middle and right clicks anywhere on the row behave as before for users, and inline actions and controls in the prefix, suffix and actions slots stay clickable. Tests that click such an item by its label, description or icon now fail instead: a browser test reports that the anchor "intercepts pointer events", and jsdom's user-event rejects an element with `pointer-events: none`. Click the item by its role instead, as `getByRole('menuitem', { name })`.

- [#1531](https://github.com/cube-js/cube-ui-kit/pull/1531) [`aa0de8ca`](https://github.com/cube-js/cube-ui-kit/commit/aa0de8cadc93e5a9b9512e831ba15f885d687971) Thanks [@tenphi](https://github.com/tenphi)! - `RangeSlider`: `ref.current.focus()` now focuses the first thumb. It used to do nothing, because the ref targeted an input no thumb rendered.

  `Layout.Footer`: only the footer of a top-level `Layout` is a `contentinfo` landmark now. A footer inside a `Layout.Panel`, a nested `Layout` or any other Layout region gets `role="none"`, so panel footers no longer add unnamed "content info" landmarks. An explicit `role` still wins.

  `Picker`: the trigger now describes itself with the value it shows (the selection, the `renderSummary` output or the placeholder), so screen readers announce "Status, button, Open" instead of the label alone, and it sets `aria-haspopup="dialog"` for the popover it opens. Its accessible name is still the label.

- [#1530](https://github.com/cube-js/cube-ui-kit/pull/1530) [`c814fafd`](https://github.com/cube-js/cube-ui-kit/commit/c814fafd11eb9beae65457d04c92dca129e299b6) Thanks [@tenphi](https://github.com/tenphi)! - `NumberInput`: a `suffix` now sits next to the number, before the stepper buttons, by default, so a unit reads `40 px ⌃⌄` instead of `40 ⌃⌄ px`. This matches the documented `suffixPosition` default of `before`, which previously behaved like `after`. `suffixPosition="after"` still places the suffix after the steppers; pass it (or move the control to `actions`, which always renders last) to keep the old order for a suffix that is a control rather than a unit. The docs now describe `suffixPosition` as the suffix's position relative to the steppers; the validation and loading icon always comes before both.

- [#1529](https://github.com/cube-js/cube-ui-kit/pull/1529) [`be50525c`](https://github.com/cube-js/cube-ui-kit/commit/be50525c6d2ac2f381203f805acda294369f48da) Thanks [@tenphi](https://github.com/tenphi)! - Removing many toasts or notifications when each removal commits synchronously on its own (for example one `flushSync` per removal) no longer ends in React's "Maximum update depth exceeded" error. Each removal used to leave a state update pending after its commit, which React 19 counts as a nested update; the stack now forgets a removed item in the same render that drops its height.

- [#1530](https://github.com/cube-js/cube-ui-kit/pull/1530) [`c814fafd`](https://github.com/cube-js/cube-ui-kit/commit/c814fafd11eb9beae65457d04c92dca129e299b6) Thanks [@tenphi](https://github.com/tenphi)! - `parseAbsoluteDate` now returns a UTC `ZonedDateTime` for a string with a zone or offset, such as `2024-01-05T00:00:00Z` or `2024-01-05T00:00:00+02:00`, instead of `undefined`. A `DateInput` given such a string as its value now shows it instead of an empty field. An ISO date-time without a zone, such as `2024-01-05T10:30` or `2024-01-05 10:30:15`, is now read as UTC wall time; it used to be read in the browser's time zone, which moved it by the browser's offset and could show the previous or next day. A malformed day `00` is still rejected. Date-only strings, `Date` objects and other date strings parse as before. A local workaround that parses these strings before passing them in is no longer needed.

- [#1530](https://github.com/cube-js/cube-ui-kit/pull/1530) [`c814fafd`](https://github.com/cube-js/cube-ui-kit/commit/c814fafd11eb9beae65457d04c92dca129e299b6) Thanks [@tenphi](https://github.com/tenphi)! - `<Root palette>` no longer writes the palette store while it renders when the prop changes. Before, a new `palette` value notified `GlobalStyles` and every `usePaletteValue` / `usePaletteConfig` reader in the middle of Root's render, and React logged "Cannot update a component while rendering a different component", so hosts had to call `setPaletteConfig()` themselves before changing the prop. The first mount still applies the palette during render, so the first paint and SSR output stay branded; later changes now apply in a layout effect, which still lands before paint. Changing the prop alone is enough. A `<Root>` that mounts while another tree is already rendered with a different palette still applies it during its first render. Because Root's layout effect runs after its descendants', a `setPaletteConfig()` call from a descendant's layout effect in the same commit now loses to the prop; call it from a passive effect or an event handler.

- [#1531](https://github.com/cube-js/cube-ui-kit/pull/1531) [`aa0de8ca`](https://github.com/cube-js/cube-ui-kit/commit/aa0de8cadc93e5a9b9512e831ba15f885d687971) Thanks [@tenphi](https://github.com/tenphi)! - `Select`: `isReadOnly` now fixes the value. The trigger stays focusable, but the list no longer opens and typeahead and the arrow keys no longer pick another option. Before, only the clear button was hidden.

  `Select`: `onOpenChange` fires once per open or close, and no longer fires with `false` on mount.

  `Select`: the options in the list follow the field's `size`, so a `large` Select opens `large` options. A `small` Select still opens `medium` options.

  `Select`: the divider between sections no longer has `role="separator"`, which a listbox may not contain. It is presentation only and looks the same.

  `Select`: `autoFocus` focuses the trigger, `inputProps` reach the trigger button and `loadingIndicator` replaces the default loading icon. All three were accepted and ignored. `popoverRef` is typed as `RefObject<HTMLElement | null>`, the popover element it receives; refs to an input element still type-check. `hideTrigger` never had an effect and is deprecated: pass `rightIcon={null}` to hide the caret.

  `Select`: clearing calls `onSelectionChange(null)` once instead of twice.

  `Select`: while `isLoading` is set the list no longer opens with nothing in it and typeahead no longer changes the value. Turning on `isDisabled`, `isLoading` or `isReadOnly` while the list is open closes it, so the trigger no longer reports `aria-expanded="true"` with no popup and the list does not reopen when the field is enabled again.

  `Select`: opening from the keyboard focuses the right option. `ArrowUp` opens on the last option, `ArrowDown`, `Enter` and `Space` on the selected option or the first one, never on an option focused during an earlier opening or on the bare list. The focused option is scrolled into view as the list opens.

  `Select`: the list is now the element that scrolls and that the popup's height limit applies to, so `PageDown` and `PageUp` move about one visible page instead of jumping to the last or first option. The popup also stays within the space left in the viewport.

  `Select`: the clear button hands focus back to the trigger without opening the trigger's tooltip, so the next `Escape` closes a surrounding Dialog instead of that tooltip.

- [#1531](https://github.com/cube-js/cube-ui-kit/pull/1531) [`aa0de8ca`](https://github.com/cube-js/cube-ui-kit/commit/aa0de8cadc93e5a9b9512e831ba15f885d687971) Thanks [@tenphi](https://github.com/tenphi)! - `TextInput`, `TextArea`, `PasswordInput`, `SearchInput`, `NumberInput`: `loadingIndicator` is now rendered in place of the default loading icon while `isLoading` is set. It was accepted and never shown.

  `TextInput`, `TextArea`, `PasswordInput`, `SearchInput`, `NumberInput`: `inputProps` values for `disabled`, `maxLength`, `minLength` and `autoFocus`, and `rows` on a `multiLine` `TextInput`, are no longer overwritten by the matching explicit props when those are unset. An explicit prop that is set still wins.

  `TextInput`, `TextArea`, `PasswordInput`, `NumberInput`: errors from `validate` now show the invalid style and the message after the user edits or leaves the field, so an empty field does not open in red. `aria-invalid` still follows `validate` from the start, an explicit `isInvalid` still shows at once, and an explicit `errorMessage` still replaces the returned message.

  `TextInput`, `TextArea`, `PasswordInput`, `SearchInput`, `NumberInput` and the other fields that share their input box: a press inside the field box but outside the input, such as on the prefix, an icon or a textarea's margins, now focuses the input. Presses on buttons inside the field still go to those buttons.

  `TextInput`: `multiLine` no longer puts input-only attributes such as `type="text"` on the textarea.

  `SearchInput`: `onClear` is now called when `Escape` clears the text, not only from the clear button. `Escape` keeps clearing whether or not `isClearable` is set.

  `SearchInput`: `isInvalid` now sets `aria-invalid` on the input.

  `SearchInput`: a caller's `inputRef` no longer detaches the field's own ref, so the clear button returns focus to the input again.

  `PasswordInput`: the show/hide toggle is now named "Show password" and reports whether the password is visible with `aria-pressed`. It was named "Toggle masking" in both states.

  `TextInput`, `TextArea`, `PasswordInput`, `SearchInput`, `NumberInput`, `RadioGroup`, `CheckboxGroup`, `TagInput`, `CommandTextArea`: `value={null}` now clears a controlled field and keeps it controlled, and so does `isSelected={null}` on `Checkbox` and `Switch`. It used to switch the field to uncontrolled mode, which kept the last value on screen.

  `NumberInput`: `wrapperProps` now reach the field wrapper, merged with the props React Aria puts there. They were dropped.

  `NumberInput`: the stepper buttons now use the UI Kit translations. The English names stay "Increase {label}" and "Decrease {label}", or "Increase" and "Decrease" when the label is not text, and other locales now follow the UI Kit's own strings.

  `NumberInput`: pressing a stepper no longer closes a popover the field sits in.

  `CheckboxGroup`: style props and `styles` now apply to the group. They were accepted and ignored.

- [#1531](https://github.com/cube-js/cube-ui-kit/pull/1531) [`aa0de8ca`](https://github.com/cube-js/cube-ui-kit/commit/aa0de8cadc93e5a9b9512e831ba15f885d687971) Thanks [@tenphi](https://github.com/tenphi)! - `Button`: an open tooltip now joins the button's own `aria-describedby` instead of replacing it, so a screen reader reads both the button's hint or error and the tooltip. `ItemBadge` does the same.

  `TooltipTrigger`: `shouldCloseOnPress={false}` now keeps the tooltip open when the trigger is pressed, and `Tooltip`'s `shouldFlip={false}` now keeps the requested placement. The `delay` default is documented as 250ms, which is what it always was. `Tooltip`'s `showIcon` never did anything and is now marked deprecated.

  `Tooltip`: when the page or an element containing the trigger scrolls, an open tooltip now follows its trigger while the trigger stays in view, and closes once it scrolls out of view. It used to stay where it was drawn while the trigger scrolled away.

  `TooltipProvider` and `TooltipTrigger`: empty tooltip content (a `TooltipProvider` `title` of `null`, `undefined` or `''`, or a `Tooltip` with no content inside a `TooltipTrigger`) no longer opens an empty bubble or adds `aria-describedby` to the trigger.

  `ItemBadge` and `InfoBadge`: a non-interactive icon badge with a name is now exposed as `role="img"`, so screen readers announce its name. When `aria-label` differs from a plain-text tooltip, the tooltip text becomes the badge's description, so keyboard and screen reader users get it without hovering.

  `Button`: a disabled button stays natively disabled unless it has a tooltip you passed. The automatic tooltip for a truncated label used to keep it focusable, so whether a disabled button was a Tab stop changed with the window width.

  `Button`: a button that is only loading (`isLoading` without `isDisabled`) keeps keyboard focus, so pressing Enter on it no longer drops focus to the page. It is marked `aria-disabled` and `aria-busy`, stays inert, and Tab skips it until loading ends. A button that is both loading and disabled, as `SubmitButton` is during a submission, is still natively disabled.

- [#1530](https://github.com/cube-js/cube-ui-kit/pull/1530) [`c814fafd`](https://github.com/cube-js/cube-ui-kit/commit/c814fafd11eb9beae65457d04c92dca129e299b6) Thanks [@tenphi](https://github.com/tenphi)! - A `to` or `href` with leading or trailing spaces or control characters (such as `" https://example.com"` from data) is now read the way the browser reads a URL. Before, under a router navigation adapter, `Menu.Item`, `CommandMenu.Item`, `Link`, `Button`, `ItemButton` and `ItemAction` took such an external URL for an app path: they rendered a router-resolved href like `/ https:/example.com` and a plain click navigated in-app. Now those characters are dropped first, so the link renders and opens the external URL, `" /pricing"` goes to `/pricing`, and the `!`, `@` and `#` prefixes are recognised after leading whitespace. A `to` or `href` made only of such characters counts as empty: `Link` and `Button` render a button, and a `Menu.Item` with `href="  "` links to the current document like `href=""`. A no-break space is kept, as the browser keeps it. This is not URL sanitization: keep validating untrusted URLs before passing them, since a whitespace-wrapped `javascript:` URL is now treated as external like an unwrapped one.

## 0.195.0

### Minor Changes

- [#1523](https://github.com/cube-js/cube-ui-kit/pull/1523) [`27d221cd`](https://github.com/cube-js/cube-ui-kit/commit/27d221cd9f07a924a327c10d3e2ac470b01563bb) Thanks [@tenphi](https://github.com/tenphi)! - A dialog opened with `useAlertDialogAPI()` now belongs to the component that called the hook and closes, as a cancel, when that component unmounts, so its callbacks no longer run against a component that is gone. `onCancel` runs and the promise rejects with `undefined`, as for an aborted `cancelToken`. A call to `open` after the unmount settles as a cancel without opening. Call the hook in a component that stays mounted while the dialog is open: a dialog opened by a menu item that unmounts when the menu closes now closes with it, so call the hook in the component that renders the menu. When the unmount or an aborted `cancelToken` comes while a confirm or secondary action is running, the action now finishes first: the dialog closes with its result, or as a cancel if it fails.

- [#1523](https://github.com/cube-js/cube-ui-kit/pull/1523) [`27d221cd`](https://github.com/cube-js/cube-ui-kit/commit/27d221cd9f07a924a327c10d3e2ac470b01563bb) Thanks [@tenphi](https://github.com/tenphi)! - A field without a `label` now shows its `description`, `errorMessage` and `message` instead of dropping them, and links them to the input, so a screen reader says why it is invalid. A label-less field bound to a form (with a `name`, or as the child of a legacy `Form.Item`) gets the same field wrapper, so its validation errors show under it. `SearchInput` and `SearchComboBox` now show their texts too. Passing one of these props is enough, whatever it holds at the moment (`errorMessage={error}` with `error` still `undefined` or `null`), so the input keeps its place and its focus when the message comes and goes. The field is then laid out by its wrapper, as a labelled one is: layout props such as `flexGrow`, `width` or `gridArea` stay on the input, so move them to `fieldStyles`. For an inline field, the new `isBare` prop keeps the bare control: its texts are not shown, and the control keeps its invalid state. Without a label, a description now goes under the input even with a side or split `labelPosition`, rather than in the empty label column. `forceField` is deprecated: such fields no longer need it. It still forces the wrapper and warns once in development; remove it.

### Patch Changes

- [#1523](https://github.com/cube-js/cube-ui-kit/pull/1523) [`27d221cd`](https://github.com/cube-js/cube-ui-kit/commit/27d221cd9f07a924a327c10d3e2ac470b01563bb) Thanks [@tenphi](https://github.com/tenphi)! - `Checkbox` and `Switch` fixes. A standalone `Checkbox` now gets the `hovered` mod, and a grouped one now puts its state mods (`checked`, `disabled`, `invalid`, `hovered`, …) on its wrapper, so `styles` keyed on them work in both. A string `label` no longer replaces the inline text or your `aria-label` in a `Checkbox`'s accessible name: `<Checkbox label="Notifications">Send me emails</Checkbox>` is named "Notifications Send me emails", as a `Switch` already was. A `Checkbox` in a group no longer copies its `id`, `aria-*` and `data-*` props onto its wrapper, so `#id`, `<label for>` and `aria-labelledby` reach the input; both a standalone and a grouped one now pass `className`, `style`, `qaVal` and your own `mods` to the wrapper. A `Switch` label now wraps instead of staying on one line. A `Checkbox` or `Switch` named only by a field `label` no longer logs React Aria's missing `aria-label` warning.

- [#1515](https://github.com/cube-js/cube-ui-kit/pull/1515) [`68d2508f`](https://github.com/cube-js/cube-ui-kit/commit/68d2508f2431256152f045ff842d6fd764a7f1ba) Thanks [@tenphi](https://github.com/tenphi)! - `Layout.Pane` with `flexShrink={1}` now resizes correctly when other panes in the same flex container also give way. The edge follows the pointer and moves exactly 10px per arrow key (50px with Shift) instead of losing part of each move to the panes beside it, and the pane stays where it is dropped. The room comes from the panes after the edge, down to their `minSize`, where the resize stops; the panes before the edge keep their size. A pane that gives way keeps the size it was left at and reports it through `onSizeChange`. Beside such panes, a resize that ends where it began, such as an arrow key pressed at the stop, leaves every pane as it was and reports nothing. A drag only across a pane's grip, or a key across it outside a drag, no longer reports a size change.

- [#1523](https://github.com/cube-js/cube-ui-kit/pull/1523) [`27d221cd`](https://github.com/cube-js/cube-ui-kit/commit/27d221cd9f07a924a327c10d3e2ac470b01563bb) Thanks [@tenphi](https://github.com/tenphi)! - A form-bound `Checkbox` or `Switch` keeps the `value` you give it. It used to render `value="true"` or `value="false"` as soon as the field had a value, so a native `<Form action>` submission and `FormData` read the boolean instead of `value="yes"`; without a `value`, a checked one now submits the browser default `on`. The same change stops a custom control built on `useFieldProps` from receiving the field value as `value` when its `valuePropsMapper` maps it to another prop.

## 0.194.1

### Patch Changes

- [#1513](https://github.com/cube-js/cube-ui-kit/pull/1513) [`140ee7e8`](https://github.com/cube-js/cube-ui-kit/commit/140ee7e84cf3c1d0882711fbe57cb4d24c09764a) Thanks [@tenphi](https://github.com/tenphi)! - Reduce repeated header styling during ItemTable and DataTable scrolling by retaining unchanged default header content.

- [#1514](https://github.com/cube-js/cube-ui-kit/pull/1514) [`7ecdf04e`](https://github.com/cube-js/cube-ui-kit/commit/7ecdf04e6aac71313f450a01d5857deab3430787) Thanks [@tenphi](https://github.com/tenphi)! - `Layout.Pane` now keeps its `minSize` on screen. With `flexShrink={1}`, a pane gives way only down to its `minSize` (`2x` when unset) instead of always down to `2x`, as `ResizablePanel` did, and a `minSize` given as a CSS length now takes effect. Resizing a pane that has given way starts from the size it is drawn at, so the first moves are no longer lost.

- [#1511](https://github.com/cube-js/cube-ui-kit/pull/1511) [`3a4a7888`](https://github.com/cube-js/cube-ui-kit/commit/3a4a78889a313742513632d93260e73ba83bf48a) Thanks [@tenphi](https://github.com/tenphi)! - Reduce TextItem rendering and tooltip positioning overhead in scrolling tables while preserving automatic tooltip measurement, custom styling and tooltip interactions.

- [#1514](https://github.com/cube-js/cube-ui-kit/pull/1514) [`7ecdf04e`](https://github.com/cube-js/cube-ui-kit/commit/7ecdf04e6aac71313f450a01d5857deab3430787) Thanks [@tenphi](https://github.com/tenphi)! - `Layout.Panel` no longer keeps a transform while it is open and not sliding. Fixed-position content inside a panel, such as a drag preview or a popup, now positions against the viewport instead of the panel, and the panel's overflow no longer clips it.

## 0.194.0

### Minor Changes

- [#1505](https://github.com/cube-js/cube-ui-kit/pull/1505) [`e972167f`](https://github.com/cube-js/cube-ui-kit/commit/e972167f6c081ef2cc617f97ff38c3bdc378ebc8) Thanks [@tenphi](https://github.com/tenphi)! - Render Menu navigation items as native links, supporting `to`, path objects, navigation options and native `href` attributes. Ordinary activation uses the application router once; browser link gestures remain native and disabled destinations stay inert. Preserve the navigation adapter through nested providers and overlays. Submenu triggers open their submenu without invoking item or Menu command callbacks, including pointer and hotkey activation.

  Support the same destinations and composed item/Menu callbacks in CommandMenu. Cover complete navigation rows with native link targets, including whitespace and padding. Give mixed command/link menus semantic focus targets and separately accessible inline actions while preserving item layout. Correct CommandMenu's searchbox-to-menu active descendant relationship. Use the `focused` modifier and `data-menuitem` for layout-row selectors that previously relied on LI focus or role adjacency. Selection controls reject and ignore destination props so listbox and combobox options cannot navigate.

- [#1509](https://github.com/cube-js/cube-ui-kit/pull/1509) [`5acedc3e`](https://github.com/cube-js/cube-ui-kit/commit/5acedc3e3488f6f0523cdee592ac8b420242d158) Thanks [@tenphi](https://github.com/tenphi)! - A modal, fullscreen or tray `Dialog` now hides the page behind it from screen readers while it is open, so their reading cursor stays in the dialog. Lists, menus, popovers, tooltips and dialogs opened from inside it stay readable, and so do toasts; popover and panel dialogs leave the page readable. Content you portal out of a dialog yourself, with `Portal` or `createPortal`, is hidden with the page, so render it inside the dialog. In tests, the page behind an open modal is now `aria-hidden`: role queries skip it, and with `{ hidden: true }` they find its elements but not by name, so query them by text or `qa` instead.

### Patch Changes

- [#1509](https://github.com/cube-js/cube-ui-kit/pull/1509) [`5acedc3e`](https://github.com/cube-js/cube-ui-kit/commit/5acedc3e3488f6f0523cdee592ac8b420242d158) Thanks [@tenphi](https://github.com/tenphi)! - A `Title` inside a `Dialog` is now the `h2` the dialog asks for rather than an `h1`, unless it sets its own `level`; it looks the same. `Menu` keeps its id and accessible name on the menu list only, so a trigger's `aria-controls` no longer finds a wrapper with the same id. `CommandMenu` names its search input with its `aria-label`, and its `aria-activedescendant` now points at the highlighted command rather than at an id no element has; item ids are unique to each menu.

- [#1509](https://github.com/cube-js/cube-ui-kit/pull/1509) [`5acedc3e`](https://github.com/cube-js/cube-ui-kit/commit/5acedc3e3488f6f0523cdee592ac8b420242d158) Thanks [@tenphi](https://github.com/tenphi)! - Link every form input's `description` and error message to its control with `aria-describedby`, so a screen reader reads them with the field instead of announcing it invalid without saying why. `aria-label` alone now names the inputs of `ComboBox` and `FilterListBox`, and `FileInput`, `TextInputMapper` and `CheckboxGroup`; `CheckboxGroup`'s `group` role, name and description move from the field wrapper to the element around its checkboxes, so `fieldProps` reach the wrapper again; `ComboBox`, `FilterListBox`, `ListBox` and `ColorSwatchGroup` mark an invalid field `aria-invalid`, which a screen reader announces; and `Picker`, `FilterPicker` and `ColorPicker` accept `aria-describedby`. The required asterisk and the check marks of `Checkbox` and `ListBox` are hidden from screen readers rather than read as unnamed graphics; with `includeNecessityIndicatorInAccessibilityName`, the asterisk is read as "(required)". The two calendar buttons of `DateRangeSeparatedPicker` are named for the start and end date, where both were "Calendar".

- [#1509](https://github.com/cube-js/cube-ui-kit/pull/1509) [`5acedc3e`](https://github.com/cube-js/cube-ui-kit/commit/5acedc3e3488f6f0523cdee592ac8b420242d158) Thanks [@tenphi](https://github.com/tenphi)! - Make a `Skeleton` one "Content is loading" region rather than one per bar, and hide the placeholders inside it, and in a table's loading rows, from screen readers. A standalone `Placeholder` is still that region, and is no longer an empty `aria-live` region. `Result` and `Banner` hide their status icons from screen readers rather than letting them be read as unnamed graphics.

- [#1508](https://github.com/cube-js/cube-ui-kit/pull/1508) [`d91cd10d`](https://github.com/cube-js/cube-ui-kit/commit/d91cd10d4ded0d3d970d3125506e5ffb23bd74a7) Thanks [@tenphi](https://github.com/tenphi)! - Reduce wide ItemTable and DataTable horizontal scrolling work by reusing the mounted column buffer between refills. Keep the existing ahead coverage, tooltips, headers and custom-cell behavior, release extra buffer cells when scrolling settles or vertical movement starts, and skip range tracking when every column is already retained.

- [#1509](https://github.com/cube-js/cube-ui-kit/pull/1509) [`5acedc3e`](https://github.com/cube-js/cube-ui-kit/commit/5acedc3e3488f6f0523cdee592ac8b420242d158) Thanks [@tenphi](https://github.com/tenphi)! - Translate the accessible names components set themselves, which were English in every language: `ButtonSplit`'s menu button, `CommandMenu`'s list and loading indicator, the dialog, value input, palette and color-space tabs of `ColorPicker` and `ColorInput`, `ColorSwatchGroup`'s default and custom-color names, `HotKeys` (and the "or" between combinations), the resize handles of `Layout.Panel` and `Layout.Pane`, `Tree`'s default name and `TextInputMapper`'s add button. English text is unchanged.

## 0.193.2

### Patch Changes

- [#1506](https://github.com/cube-js/cube-ui-kit/pull/1506) [`f56a596e`](https://github.com/cube-js/cube-ui-kit/commit/f56a596e52e6fe39c2982c26d6330dcf5a046cc0) Thanks [@tenphi](https://github.com/tenphi)! - Reduce wide ItemTable and DataTable scrolling work by rendering the visible body-column window. Keep headers, pinned and structural columns, row naming, wrapping and custom cells mounted to preserve keyboard access, menus, state and measured row heights. Preserve complete layout for custom body styling, arbitrary cell DOM props and explicitly disabled virtualization.

## 0.193.1

### Patch Changes

- [#1500](https://github.com/cube-js/cube-ui-kit/pull/1500) [`260b5b01`](https://github.com/cube-js/cube-ui-kit/commit/260b5b01c1c98771d8d1edb8527fdbf93a1781b7) Thanks [@tenphi](https://github.com/tenphi)! - Keep a disabled `Radio` or `Radio.Button` focusable while its tooltip can open, so the keyboard can open the tooltip as the mouse does: it is usually the reason the option is disabled. Such a radio is marked `aria-disabled` and stays inert: a disabled group whose options all have tooltips keeps one tab stop, the arrow keys stop on a disabled option without selecting it, `Tab` leaves the group from it, and `Space` and clicks change nothing. Not being natively disabled, a selected one is part of a plain `<form>`'s submitted data. A disabled radio without a tooltip is natively disabled, as before. The color-space tabs of a read-only or loading `ColorPicker` panel, and of a read-only `ColorInput` panel, are such radios: the keyboard now reaches them and their hints.

- [#1500](https://github.com/cube-js/cube-ui-kit/pull/1500) [`260b5b01`](https://github.com/cube-js/cube-ui-kit/commit/260b5b01c1c98771d8d1edb8527fdbf93a1781b7) Thanks [@tenphi](https://github.com/tenphi)! - Let `Tab` and `Shift+Tab` wrap inside a Dialog from a `FilterPicker` or `Picker` trigger: focus on a trigger placed first or last used to stay put instead of moving to the other end. `Tab` from a `ListBox` inside a Dialog wraps the same way, and `Tab` from a `Tree` row checkbox now leaves the tree, as it does from a row. `Enter`, arrow keys and typeahead still stay with the control, and `Escape` still closes an open popup before the Dialog.

- [#1500](https://github.com/cube-js/cube-ui-kit/pull/1500) [`260b5b01`](https://github.com/cube-js/cube-ui-kit/commit/260b5b01c1c98771d8d1edb8527fdbf93a1781b7) Thanks [@tenphi](https://github.com/tenphi)! - Keep the `radiogroup` role and name on a `RadioGroup`, `Radio.ButtonGroup` or `Radio.Tabs` that has an `aria-label` and no visible `label`. Such a group lost its role and name, `aria-orientation`, its `onFocus` and `onBlur`, and `Shift+Tab` entry at its last radio when nothing is selected. With a visible label too, the `radiogroup` role and the group's ARIA and `data-*` props now sit on the element that holds the radios instead of the field wrapper. A role query or a `data-qa` given to a labelled group therefore finds the group rather than the whole field, and a `fieldProps` given to the group now reaches the field wrapper.

## 0.193.0

### Minor Changes

- [#1499](https://github.com/cube-js/cube-ui-kit/pull/1499) [`d25060f1`](https://github.com/cube-js/cube-ui-kit/commit/d25060f1425dbacd3b17bdb2f0b6a829a295bfb7) Thanks [@tenphi](https://github.com/tenphi)! - Remove `Board` and its grid engine from UI Kit; Cube Cloud now owns the dashboard board. Removed exports: `Board` (with `Board.Widget`, `Board.Provider` and `Board.Responsive`), `BoardProvider`, `BoardResponsive`, `BoardWidget`, `BOARD_SELECTION_CANCEL`, `placeInFreeSlot`, `distributeEvenly`, the compactors (`verticalCompactor`, `horizontalCompactor`, `noCompactor`, `getCompactor`), the layout constraints (`gridBounds`, `minMaxSize`, `containerBounds`, `boundedX`, `boundedY`, `aspectRatio`, `snapToGrid`, `minSize`, `maxSize`), every `Board*` and `CubeBoard*` type except `CubeBoardDragActiveProviderProps`, and the `board.*` translation strings. `BoardDragActiveProvider` stays: wrap a board's subtree in it to make the `Tabs` inside spring-load and keep their panels mounted during a widget drag.

### Patch Changes

- [#1501](https://github.com/cube-js/cube-ui-kit/pull/1501) [`703325bd`](https://github.com/cube-js/cube-ui-kit/commit/703325bd8d6278639571926249261f0ab21a6ba6) Thanks [@tenphi](https://github.com/tenphi)! - Preserve a resized panel's desktop width when iframe resizing switches it to dialog mode.

## 0.192.1

### Patch Changes

- [#1496](https://github.com/cube-js/cube-ui-kit/pull/1496) [`bdc1cc70`](https://github.com/cube-js/cube-ui-kit/commit/bdc1cc70ad2b0bab7bcbbe687240a3c2ee2db3ec) Thanks [@tenphi](https://github.com/tenphi)! - Preserve inline Layout.Panel sizes when switching to dialog mode or resizing the dialog's host.

- [#1497](https://github.com/cube-js/cube-ui-kit/pull/1497) [`c076ab70`](https://github.com/cube-js/cube-ui-kit/commit/c076ab7027e18900fb64c4cf671f65bcc828aaaa) Thanks [@tenphi](https://github.com/tenphi)! - Reduce ItemTable and DataTable scrolling work by retaining virtual row keys and unchanged default cell text, and skip row-position reads while movement animation is disabled. Keep virtual height estimates and tooltip overflow detection current when row sizes, text or inherited table styling change.

## 0.192.0

### Minor Changes

- [#1494](https://github.com/cube-js/cube-ui-kit/pull/1494) [`8804c942`](https://github.com/cube-js/cube-ui-kit/commit/8804c942e97d61e534e30a4e26fad4b8a83d87a3) Thanks [@tenphi](https://github.com/tenphi)! - Use anchored popovers for Picker, FilterPicker, DatePicker, DateRangePicker, DateRangeSeparatedPicker, PeriodPicker, ColorPicker and ColorInput on desktop and mobile. Date and color pickers now use popovers on mobile instead of trays. Picker presentation is fixed, while existing trigger styling, selection and open-state APIs remain unchanged.

## 0.191.0

### Minor Changes

- [#1489](https://github.com/cube-js/cube-ui-kit/pull/1489) [`d4c46ef7`](https://github.com/cube-js/cube-ui-kit/commit/d4c46ef7078121cb524851e8c435084dfe7ecd8b) Thanks [@tenphi](https://github.com/tenphi)! - Require React and React DOM 19.3 or newer. Upgrade both together before adopting this release. UI Kit now uses React's native compiler runtime and no longer supports React 18. Applications do not need to enable React Compiler to use the compiled package. Table search, popover subscriptions, portal mount notifications, drag cancellation and panel resize notifications use Effect Events to read current callback data while preserving their lifecycle behavior. ResizablePanel now accepts controlled size updates to zero. Probe output normalizes React 19.3 generated IDs.

### Patch Changes

- [#1492](https://github.com/cube-js/cube-ui-kit/pull/1492) [`d9c8cb20`](https://github.com/cube-js/cube-ui-kit/commit/d9c8cb205e02a818c8617544276bd891713eb740) Thanks [@tenphi](https://github.com/tenphi)! - Keep Layout.Panel slide animations and resize handles inside their Layout bounds, and move the main content in sync with panel toggling. Temporarily clip the Layout during panel motion and restore its configured overflow once all panels settle, without changing inherited pointer interaction.

## 0.190.9

### Patch Changes

- [#1490](https://github.com/cube-js/cube-ui-kit/pull/1490) [`b0a1c506`](https://github.com/cube-js/cube-ui-kit/commit/b0a1c50665a3c59aadae7f0e21aa017b66fabafa) Thanks [@tenphi](https://github.com/tenphi)! - Keep Select closed after choosing an option with Enter on macOS, while preserving focus restoration, Control+Enter context menus, and native link and nested control activation.

## 0.190.8

### Patch Changes

- [#1486](https://github.com/cube-js/cube-ui-kit/pull/1486) [`d6123e27`](https://github.com/cube-js/cube-ui-kit/commit/d6123e27854dc42390d0fb70553d008b24dea8a8) Thanks [@tenphi](https://github.com/tenphi)! - Update React Aria to 3.52.1, React Stately to 3.50.0 and the related Adobe accessibility and internationalization packages together. Preserve UI Kit's overlay dismissal, field keyboard handling and Menu callback contracts while adopting the consolidated upstream types.

  Custom calendar implementations supplied to date controls must implement the new `@internationalized/date` methods `getMaximumMonthsInYear` and `getMaximumDaysInMonth`. Built-in calendars already support them.

## 0.190.7

### Patch Changes

- [#1485](https://github.com/cube-js/cube-ui-kit/pull/1485) [`09ee2973`](https://github.com/cube-js/cube-ui-kit/commit/09ee2973904d52b20bf8c9c6f83596662fc7cdda) Thanks [@tenphi](https://github.com/tenphi)! - Reposition an already-open context menu when its target is right-clicked again or `open()` is called at a new point, preserving the mounted menu and its focus.

- [#1485](https://github.com/cube-js/cube-ui-kit/pull/1485) [`09ee2973`](https://github.com/cube-js/cube-ui-kit/commit/09ee2973904d52b20bf8c9c6f83596662fc7cdda) Thanks [@tenphi](https://github.com/tenphi)! - Fix DisplayTransition getting stuck when its bound element is replaced during a native CSS transition. Exit completes and unmounts content, and enter completion still fires once; interrupted transitions cancel the pending completion.

- [#1482](https://github.com/cube-js/cube-ui-kit/pull/1482) [`a124c117`](https://github.com/cube-js/cube-ui-kit/commit/a124c1176465e9c060686464061b7e5c2359ad44) Thanks [@tenphi](https://github.com/tenphi)! - Align the default ItemCard with neutral card surfaces and borders while preserving semantic themes and consumer styling overrides.

- [#1485](https://github.com/cube-js/cube-ui-kit/pull/1485) [`09ee2973`](https://github.com/cube-js/cube-ui-kit/commit/09ee2973904d52b20bf8c9c6f83596662fc7cdda) Thanks [@tenphi](https://github.com/tenphi)! - Keep toasts visible when they appear under a resting pointer, and collapse the toast stack only after the pointer moves over it. Empty stacks no longer carry hover state into subsequent toasts, and effect-queued timed toasts retain their dismissal timers.

- [#1484](https://github.com/cube-js/cube-ui-kit/pull/1484) [`e579b129`](https://github.com/cube-js/cube-ui-kit/commit/e579b12903c8dc1e04264820da40d06727ba039d) Thanks [@tenphi](https://github.com/tenphi)! - Recognize the existing `#special-surface` palette token in the Tasty tooling configuration.

- [#1485](https://github.com/cube-js/cube-ui-kit/pull/1485) [`09ee2973`](https://github.com/cube-js/cube-ui-kit/commit/09ee2973904d52b20bf8c9c6f83596662fc7cdda) Thanks [@tenphi](https://github.com/tenphi)! - Make Checkbox and Switch qa selectors identify only their hidden interactive input. The visual box or track now uses data-element="Input" instead of data-qa="Checkbox" or data-qa="Switch"; target that marker or use inputStyles when customizing the visual element. Picker and FilterPicker no longer duplicate their trigger's aria-label on the generic wrapper.

## 0.190.6

### Patch Changes

- [#1480](https://github.com/cube-js/cube-ui-kit/pull/1480) [`5372f55c`](https://github.com/cube-js/cube-ui-kit/commit/5372f55c1de25106c84d4338f50e2cb99e89bbd6) Thanks [@tenphi](https://github.com/tenphi)! - `Button`'s docs now list `isDisabled` with its `false` default, so the `no-redundant-default-prop` lint rule flags a redundant `isDisabled={false}` on `Button`. They and the `Form` docs also say that `<Provider isDisabled>` and `<Form isDisabled>` disable fields and `Form.Submit`/`Form.Reset`, but not `Button`, `ItemButton` or `ItemAction`.

- [#1480](https://github.com/cube-js/cube-ui-kit/pull/1480) [`5372f55c`](https://github.com/cube-js/cube-ui-kit/commit/5372f55c1de25106c84d4338f50e2cb99e89bbd6) Thanks [@tenphi](https://github.com/tenphi)! - `Disclosure`, `Disclosure.Group` and `Disclosure.Item` forward DOM attributes (`id`, `className`, `style`, `aria-*`, `data-*`), `theme` and event handlers to their root, and their types accept them. A caller's `tokens` now merge with the `$disclosure-transition` token instead of being dropped. `Disclosure.Item`'s `id` stays its group key and isn't rendered as the DOM `id`.

- [#1480](https://github.com/cube-js/cube-ui-kit/pull/1480) [`5372f55c`](https://github.com/cube-js/cube-ui-kit/commit/5372f55c1de25106c84d4338f50e2cb99e89bbd6) Thanks [@tenphi](https://github.com/tenphi)! - `DisplayTransition` finishes a transition when its `ref` is wrapped in a function that is new on every render, such as an inline wrapper or an unmemoized `mergeRefs` in code that React Compiler doesn't compile. React detaches such a ref and re-attaches the same element on each render, and that dropped the transition listeners. A re-render after the transition had started then left an exit unfinished, with the element still mounted, and `onRest('enter')` never fired.

- [#1480](https://github.com/cube-js/cube-ui-kit/pull/1480) [`5372f55c`](https://github.com/cube-js/cube-ui-kit/commit/5372f55c1de25106c84d4338f50e2cb99e89bbd6) Thanks [@tenphi](https://github.com/tenphi)! - `Placeholder`, and so every `Skeleton` placeholder, renders a `data-loading-placeholder` attribute: a locale-independent way to detect loading content that a `qa` or `aria-label` prop doesn't replace. Match it instead of the translated "Content is loading" label.

- [#1480](https://github.com/cube-js/cube-ui-kit/pull/1480) [`5372f55c`](https://github.com/cube-js/cube-ui-kit/commit/5372f55c1de25106c84d4338f50e2cb99e89bbd6) Thanks [@tenphi](https://github.com/tenphi)! - `Select` keeps its item type, as `ComboBox` and `Picker` do, so a render-function child gets the item from `items` instead of `object`. With a `label`, its `ref` now reaches the field under React 18 as well, and is typed as the `HTMLDivElement` it receives rather than a `DOMRefValue`.

- [#1480](https://github.com/cube-js/cube-ui-kit/pull/1480) [`5372f55c`](https://github.com/cube-js/cube-ui-kit/commit/5372f55c1de25106c84d4338f50e2cb99e89bbd6) Thanks [@tenphi](https://github.com/tenphi)! - `Slider` and `RangeSlider` pass their `ref` on under React 18 too; it was dropped there. `forwardRefWithGenerics`, which caused it and is no longer used, is deprecated: use `forwardRef` with a cast that restores the generic, as `Select` does.

- [#1480](https://github.com/cube-js/cube-ui-kit/pull/1480) [`5372f55c`](https://github.com/cube-js/cube-ui-kit/commit/5372f55c1de25106c84d4338f50e2cb99e89bbd6) Thanks [@tenphi](https://github.com/tenphi)! - `toast({ duration: null })` keeps the toast until it is dismissed, as the docs say. It used to fall back to the 5-second default, which only a missing `duration` should do. Notifications already handled `null` this way.

- [#1480](https://github.com/cube-js/cube-ui-kit/pull/1480) [`5372f55c`](https://github.com/cube-js/cube-ui-kit/commit/5372f55c1de25106c84d4338f50e2cb99e89bbd6) Thanks [@tenphi](https://github.com/tenphi)! - A long toast now stays within `min(100vw - 4x, 50x)` and wraps its message, breaking a word that is wider than the toast, such as a URL. Its wrapper used to have a `max-content` minimum width, which beat the cap, so the toast ran off both edges of a narrow viewport. A notification's description now breaks such a word too. Toasts and notifications also restack when a viewport resize changes their height, instead of overlapping until the next render.

## 0.190.5

### Patch Changes

- [#1476](https://github.com/cube-js/cube-ui-kit/pull/1476) [`65dce5a4`](https://github.com/cube-js/cube-ui-kit/commit/65dce5a4d62800ebeecd9ec39b2e4e1690bf1ed3) Thanks [@tenphi](https://github.com/tenphi)! - Update Tasty to 3.9.9 with fixes for font styles, nested selectors, DOM attribute forwarding, and styled component and filtered prop types.

## 0.190.4

### Patch Changes

- [#1477](https://github.com/cube-js/cube-ui-kit/pull/1477) [`94bce2d0`](https://github.com/cube-js/cube-ui-kit/commit/94bce2d0c6a349834964b8945f80afc271c1b550) Thanks [@tenphi](https://github.com/tenphi)! - `HotKeys` accepts an array of text children and joins it into one key string, so it can fill a `<Trans>` component slot: `components={{ hotkeys: <HotKeys type="inherit" /> }}`. It used to throw there. `children` is now optional in its type, and string children work as before.

- [#1477](https://github.com/cube-js/cube-ui-kit/pull/1477) [`94bce2d0`](https://github.com/cube-js/cube-ui-kit/commit/94bce2d0c6a349834964b8945f80afc271c1b550) Thanks [@tenphi](https://github.com/tenphi)! - `Skeleton` renders its `children` in the `page`, `content` and `tabs` layouts, in place of the placeholder lines. The page's header row and the tab strip stay. Before, the children were dropped.

- [#1477](https://github.com/cube-js/cube-ui-kit/pull/1477) [`94bce2d0`](https://github.com/cube-js/cube-ui-kit/commit/94bce2d0c6a349834964b8945f80afc271c1b550) Thanks [@tenphi](https://github.com/tenphi)! - `Escape` pressed on a `Tree` row's checkbox now reaches the surrounding popover or dialog, after clearing any row selection as `Escape` on a row already does, so a checkable `Tree` inside an overlay can be dismissed from the keyboard. Every other key stays held at the checkbox, as before.

- [#1477](https://github.com/cube-js/cube-ui-kit/pull/1477) [`94bce2d0`](https://github.com/cube-js/cube-ui-kit/commit/94bce2d0c6a349834964b8945f80afc271c1b550) Thanks [@tenphi](https://github.com/tenphi)! - `Tree` rows with a single child, and lazy rows (`isLeaf: false`) whose children are not loaded yet, report `aria-expanded` and expand and collapse with `ArrowRight` / `ArrowLeft`, like rows with more children. In `selectionMode="none"`, pressing such a row now toggles it too, as it already did for other parent rows.

- [#1477](https://github.com/cube-js/cube-ui-kit/pull/1477) [`94bce2d0`](https://github.com/cube-js/cube-ui-kit/commit/94bce2d0c6a349834964b8945f80afc271c1b550) Thanks [@tenphi](https://github.com/tenphi)! - `TreeItemProps`, the type `Tree`'s `itemProps` returns, is exported next to `TreeNodeState`.

- [#1477](https://github.com/cube-js/cube-ui-kit/pull/1477) [`94bce2d0`](https://github.com/cube-js/cube-ui-kit/commit/94bce2d0c6a349834964b8945f80afc271c1b550) Thanks [@tenphi](https://github.com/tenphi)! - A `to` with a colon in its path or query, such as `/models/cube:orders` or `..?thread=a:b`, now navigates in the router instead of reloading the page. Only a string that starts with a URL scheme (`https:`, `mailto:`, `tel:`) or with `//` counts as external. This covers `Link`, `Button`, `ItemButton`, `ItemAction` and every other action that takes `to`.

## 0.190.3

### Patch Changes

- [#1472](https://github.com/cube-js/cube-ui-kit/pull/1472) [`225b7e41`](https://github.com/cube-js/cube-ui-kit/commit/225b7e41f4a6720b4c19acc28e5910e4972f7d16) Thanks [@tenphi](https://github.com/tenphi)! - React Compiler now optimizes `ItemTable`, which used to skip compilation because it wrote a ref during render. With client pagination (the default), changing `data` in place no longer updates the table, which it already did not while rows were sorted, searched or shown as a tree: pass a new array instead.

## 0.190.2

### Patch Changes

- [#1471](https://github.com/cube-js/cube-ui-kit/pull/1471) [`3864acdb`](https://github.com/cube-js/cube-ui-kit/commit/3864acdb8205494724c0288567cafc4d79405f1e) Thanks [@tenphi](https://github.com/tenphi)! - `Item`'s auto tooltip now covers a truncated `description`, not only the label. Hovering the row shows the text that is cut off — the description, the label, or both, with the description below the label in a lighter `t4n` style. A row whose label truncates while its description fits shows the same tooltip as before. Components built on `Item` (`ItemButton`, `ListBox` and `Menu` options, `Select` and `Picker` triggers) get the same behavior. `Tooltip` gains a `Description` sub-element for that secondary line, which `tooltipStyles` can override. Pass `tooltip={false}` to turn it off.

## 0.190.1

### Patch Changes

- [#1470](https://github.com/cube-js/cube-ui-kit/pull/1470) [`e7bf7d2e`](https://github.com/cube-js/cube-ui-kit/commit/e7bf7d2ec2b54c70ee5961c2d6c6d29633ca8093) Thanks [@tenphi](https://github.com/tenphi)! - A disabled or loading `Button` that has a tooltip, or renders as a link, no longer opens its `MenuTrigger` menu from the keyboard (Enter, Space or ArrowDown), as `ItemButton` and `ItemAction` already did not. Enter or Space on such a `Button`, `ItemButton` or `ItemAction` also no longer clicks the element around it, so a clickable row or card doesn't react.

- [#1467](https://github.com/cube-js/cube-ui-kit/pull/1467) [`05f03e86`](https://github.com/cube-js/cube-ui-kit/commit/05f03e868c64e24dbf42223c7e296d158b01a7c6) Thanks [@tenphi](https://github.com/tenphi)! - A press on a popup that is closing no longer closes the Dialog underneath and loses what was typed in it. A list closes on its own when the content around its trigger scrolls, so a trackpad's momentum was enough for a click on a still-visible option to dismiss the whole Dialog; a second click on a nested Dialog that was already closing did the same. The press now reaches the popup instead, so the option clicked in a fading list is picked, and an `Escape` pressed while a nested modal or tray is still closing reaches the Dialog under it instead of being lost. This covers `Select`, `ComboBox`, `Picker`, `FilterPicker`, menus and every other popover, modal and tray. Pressing an action on a toast or notification while a Dialog is open now runs it too, instead of closing the Dialog and dropping the press. `DisplayTransition`'s render prop also receives `isExiting`: `true` from the render where the `isShown` prop turns `false` until the exit finishes.

- [#1470](https://github.com/cube-js/cube-ui-kit/pull/1470) [`e7bf7d2e`](https://github.com/cube-js/cube-ui-kit/commit/e7bf7d2ec2b54c70ee5961c2d6c6d29633ca8093) Thanks [@tenphi](https://github.com/tenphi)! - A control that keeps keyboard focus while disabled now shows its focus ring: a disabled `Button` or `ItemAction` that has a tooltip or renders as a link, a disabled `ItemButton` of a type with a ring (`outline`, `primary`, `clear`), and a disabled interactive `InfoBadge`. The default `item` type has no ring, since its rows show focus with their fill, so a disabled one shows no focus, as before. A disabled `current` `primary` chip no longer darkens when focused. Before, the ring disappeared while the control was disabled and stayed gone after it was enabled, until focus left and came back. A control also drops a focus ring it lost without a blur, as when its tooltip is added or removed while it is focused and the element is replaced, or a `fieldset` around it is disabled: right away when the control re-renders, otherwise on the next key or pointer press, so a Tab no longer leaves two rings.

- [#1468](https://github.com/cube-js/cube-ui-kit/pull/1468) [`04d2e872`](https://github.com/cube-js/cube-ui-kit/commit/04d2e87260c8d208dbe2f526b59fdedd03e9b776) Thanks [@tenphi](https://github.com/tenphi)! - Keep selected button and item fills identical when disabled by removing obsolete alpha adjustments for Tasty's fixed state-priority issue. Disabled labels remain muted, and hover, focus and pressed states retain their intended priority.

- [#1470](https://github.com/cube-js/cube-ui-kit/pull/1470) [`e7bf7d2e`](https://github.com/cube-js/cube-ui-kit/commit/e7bf7d2ec2b54c70ee5961c2d6c6d29633ca8093) Thanks [@tenphi](https://github.com/tenphi)! - `ItemAction` (`Item.Action`) now disables itself while `isLoading`, as `Button` does, so a second press while loading no longer runs the action again. Loading always wins: `isDisabled={false}` still overrides a disabled row, but not a loading action. A loading action is marked `aria-disabled` rather than natively disabled, so it keeps keyboard focus and its tooltip, while Tab skips it until loading ends. An icon-only action with a tooltip that disables itself is marked the same way, so keyboard users can still reach it and read the tooltip, as on `Button`. Inside a disabled row, a disabled button action that is not loading stays natively disabled, and no disabled action fades twice. The loading spinner on a label-only action now gets the same padding as an icon. An interactive `InfoBadge` follows the same rules.

## 0.190.0

### Minor Changes

- [#1465](https://github.com/cube-js/cube-ui-kit/pull/1465) [`f0bd83c5`](https://github.com/cube-js/cube-ui-kit/commit/f0bd83c576ec95fd88fb5f1256dc6dfe0d916ec0) Thanks [@tenphi](https://github.com/tenphi)! - `useAlertDialogAPI().open()` takes `onConfirm`, `onSecondary` and `onCancel` callbacks, so a dialog that runs its action in `onConfirm` needs no promise handling. When a handler returns a promise, the dialog waits for it: the pressed button shows a loading state, the other buttons are disabled and dismissal is blocked. It closes when the promise resolves, and stays open when it rejects or the handler throws, so the user can retry or cancel; the error is passed to `reportError`. `actions.confirm.onPress` and `actions.secondary.onPress` now get the same lifecycle instead of closing the dialog right away, and are deprecated in favour of `onConfirm` and `onSecondary`. A cancel still rejects `open()` with `undefined`, but it is no longer reported as an unhandled rejection when the returned promise is ignored.

## 0.189.0

### Minor Changes

- [#1432](https://github.com/cube-js/cube-ui-kit/pull/1432) [`6f038456`](https://github.com/cube-js/cube-ui-kit/commit/6f038456c906db2e8b72fd09c44b00877a592d8e) Thanks [@solarrust](https://github.com/solarrust)! - `Result` gains what a confirmation or result dialog needs: an `actions` slot for `Result.Action` buttons, which take their size from the Result, a `size="large"` scale with a bigger icon and text, and a `layout="stacked"` arrangement that fills the container and stacks the actions to the full width. Size and layout are independent, so a large result can keep its centered row of actions and a medium one can stack them. `isCompact` keeps its own scale and arrangement and ignores both. The status icon now has `3x` of room on every side (a quarter of `--icon-size` once that is larger, above a `12x` icon) in every non-compact Result including the default medium one, a custom `icon` gets the same room (sized by the Result's `--icon-size`, so size a custom icon through it rather than on the icon), and that room is the whole distance to the title, so the title keeps its `3x` from the icon in both sizes. Outside `isCompact` the content and the actions now keep their `3x` with a top margin instead of the container `gap`, so a `gap` passed to such a Result adds to it. A status without an icon (`404`, `403`, `500`) renders no icon slot. The stacked layout keeps a `1.5x` padding of its own, and none inside a `Dialog`, whose `Content` already pads it.

### Patch Changes

- [#1463](https://github.com/cube-js/cube-ui-kit/pull/1463) [`d1215d22`](https://github.com/cube-js/cube-ui-kit/commit/d1215d2205b2cf9e9558529bcdf9996d3b6eb678) Thanks [@tenphi](https://github.com/tenphi)! - Fix three bugs in `useAlertDialogAPI().open()`. A `cancelToken` aborted before or while the dialog is open now rejects the promise with `undefined`, as Cancel does, instead of leaving it pending forever; a caller that aborts without handling that rejection now gets an unhandled rejection where its `await` used to hang. The default Ok button, shown when `actions.confirm` is omitted, now resolves `'confirm'` instead of rejecting like a dismissal. And a dialog opened while the previous one is still animating out now replaces it instead of being rejected as "Another dialog is already opened", so follow-up dialogs and dialogs opened from a mount effect under StrictMode show. The `AlertDialogApi`, `AlertDialogApiParams` and `AlertDialogResolveStatus` types are now exported, and the AlertDialog docs describe the imperative API.

- [#1461](https://github.com/cube-js/cube-ui-kit/pull/1461) [`12a62900`](https://github.com/cube-js/cube-ui-kit/commit/12a62900901687ee14d5f75bf8bf33343df86e5e) Thanks [@tenphi](https://github.com/tenphi)! - Update `@tenphi/tasty` to 3.9.6. It fixes a crash when `flow` or `gap` meets an unset `display` branch (including a `null` default in a state map), accepts `chain` in the overscroll-behavior longhands, and lets a `transition` entry that names one property keep its own timing when a group such as `theme` that covers it comes later. That gives a board widget's outside resize grip its intended 120 ms ease-in-out fade instead of `theme`'s default timing. `Board` widget chrome and `Popover` transitions now also read the kit's duration tokens instead of hardcoded values, with the same timing.

- [#1461](https://github.com/cube-js/cube-ui-kit/pull/1461) [`12a62900`](https://github.com/cube-js/cube-ui-kit/commit/12a62900901687ee14d5f75bf8bf33343df86e5e) Thanks [@tenphi](https://github.com/tenphi)! - Style overrides that a component layers over its own defaults now merge the way tasty's `styles` prop does, instead of replacing whole keys. This covers `styles` on `Disclosure` (and its group's `contentStyles`), `ButtonSplit`, `DataTable`, `ItemTable`, `Placeholder`, `Paragraph`, `Avatar`, `ActiveZone` and `DateInput`, plus `wrapperStyles` on the date pickers, `inputStyles` on `PeriodPicker`, `styles` and `headerStyles` on `CommandMenu`, `popoverStyles` on `Picker` and `FilterPicker`, `overlayStyles` on `CommandTextArea`, `closeButtonStyles` on `Tag`, `thumbStyles` and `trackStyles` on `HueSlider`, and `triggerStyles`, `optionStyles` and `headingStyles` on `Select`. A state map without a `''` key now adds states to the default map instead of discarding it, and a sub-element override keeps the default's other properties. A `null` still resets the component's own value, as before. Renders without such an override are unchanged.

## 0.188.0

### Minor Changes

- [#1459](https://github.com/cube-js/cube-ui-kit/pull/1459) [`9ef6bb35`](https://github.com/cube-js/cube-ui-kit/commit/9ef6bb3538b4a9b6333f8ca7b87694695e2d7ed8) Thanks [@tenphi](https://github.com/tenphi)! - The `label` property of `Button`, `ItemButton`, `ItemAction`, `Action` and `InfoBadge` is deprecated, and passing it logs a one-time warning in development. Use `children` for a button's visible text and `aria-label` for the accessible name of an icon-only control. `label` keeps working where it worked before, but `ItemAction` never applied it, so an icon-only `ItemAction` named only through `label` had no accessible name. Give it an `aria-label` (or a string `tooltip`). For `AlertDialog` actions and `DialogForm`'s `submitProps` / `cancelProps`, set the text with `children`, as in `actions={{ confirm: { children: 'Delete' } }}`. A `label` passed there still wins over the default text. A dialog button given its own `children` and no `label` used to keep the default text as its accessible name (`Submit`, `Ok`, `Cancel`) while showing the consumer's text; its name now matches what it shows, so a test that queried such a button by the default name needs updating. A dialog button whose `icon` is a function (`({ loading }) => …`) now always shows the default text beside it; pass `aria-label` and a static `icon` for an icon-only button.

- [#1459](https://github.com/cube-js/cube-ui-kit/pull/1459) [`9ef6bb35`](https://github.com/cube-js/cube-ui-kit/commit/9ef6bb3538b4a9b6333f8ca7b87694695e2d7ed8) Thanks [@tenphi](https://github.com/tenphi)! - `DataTable` / `ItemTable`: a column's `cellStyles` now go through tasty instead of the cell's inline `style`. Tokens such as `{ color: '#surface-text-soft-2' }`, units, presets and state maps now take effect where they used to be dropped silently, and the column's styles win over the table's default cell paint, column tints and the table-level `cellStyles`. On a `dataType: 'number'` column, a function-form `cellStyles` is now called per cell and merged over the tabular figures; before, the numeric default replaced it. Values are now read as tasty rather than CSS, so check CSS-shaped ones: a side property such as `paddingLeft: 24` or `marginTop: 8` becomes the full shorthand with the other sides at 0 (use the CSS longhand with a unit, `paddingInlineStart: '24px'`, to set one side); a bare number takes a unit on tasty's own properties (`lineHeight: 1.2` becomes `1.2px`, pass `'1.2'` for a unitless value) but stays unitless, and so invalid, on plain CSS ones (`borderRadius: 4`, pass `'4px'` or use `radius`); a plain color name inside `border` or `outline` is dropped (`'1px solid red'`, write `'1px solid #red'`); a React-style vendor key such as `WebkitLineClamp` is read as a sub-element and dropped, so quote the CSS name (`'-webkit-line-clamp': 2`, `'-webkit-box-orient': 'vertical'`); and `textOverflow: 'ellipsis'` also sets `overflow: hidden` and `white-space: nowrap`.

- [#1459](https://github.com/cube-js/cube-ui-kit/pull/1459) [`9ef6bb35`](https://github.com/cube-js/cube-ui-kit/commit/9ef6bb3538b4a9b6333f8ca7b87694695e2d7ed8) Thanks [@tenphi](https://github.com/tenphi)! - - `Tabs.List` accepts `qa` and `qaVal`, applied as `data-qa` / `data-qaval` on the `role="tablist"` element, so tests can select the tab list without relying on `[data-element="TabList"]`.

  - `Tabs` no longer sets `aria-controls` on the selected tab when that tab has no panel (navigation-only tabs, or a tab without content next to tabs that have it). The attribute used to point at a tabpanel id that nothing on the page had.
  - `Tabs` keeps the active tab in view when the strip is mounted with a tab near its end active. The tab was scrolled into view before its actions (such as a `menu` trigger) were measured, so once every tab grew to its final width the active tab could end up past the edge of the strip or under a suffix button. The strip keeps following the active tab's size until the user interacts with the tab bar (wheel, pointer, touch or keyboard, which covers the scrollbar and the scroll arrows); after that a scrolled strip stays where the user left it.

- [#1459](https://github.com/cube-js/cube-ui-kit/pull/1459) [`9ef6bb35`](https://github.com/cube-js/cube-ui-kit/commit/9ef6bb3538b4a9b6333f8ca7b87694695e2d7ed8) Thanks [@tenphi](https://github.com/tenphi)! - `ComboBox` and `SearchComboBox` now skip their built-in key handling for a key whose `onKeyDown` handler calls `e.preventDefault()`, matching `TagInput` and `CommandTextArea`. A prevented `ArrowDown` no longer opens the popover, and a prevented `Enter` no longer selects an option, commits a custom value or calls `onSubmit`. A handler that called `preventDefault()` but still relied on the built-in handling for that key needs to drop the call.

  This changes one common pattern. On a `ComboBox` with `allowsCustomValue` inside a form, `onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}` used to stop the form submit while `Enter` still committed the typed value. It now stops both, and the value is committed only on blur. To keep committing on `Enter`, commit it in the handler: control `selectedKey` and call `setSelectedKey(e.currentTarget.value.trim() || null)` after `e.preventDefault()`.

  `onKeyDown` on `ComboBox` and `SearchComboBox` is now typed with React Aria's keyboard event, the one it always received at runtime, so `e.continuePropagation()` type-checks. A handler annotated with React's `KeyboardEvent` still type-checks, but code that calls the prop itself (a wrapper forwarding a native `<input>` event to it) must now pass React Aria's event.

  `TextInput`, `TextArea`, `PasswordInput` and `NumberInput` now declare `onKeyDown` and `onKeyUp` in their own prop types, with the same signature as React Aria's keyboard handlers.

### Patch Changes

- [#1459](https://github.com/cube-js/cube-ui-kit/pull/1459) [`9ef6bb35`](https://github.com/cube-js/cube-ui-kit/commit/9ef6bb3538b4a9b6333f8ca7b87694695e2d7ed8) Thanks [@tenphi](https://github.com/tenphi)! - The `no-redundant-default-prop` lint rule no longer flags `disableActionsFocus={true}` on `Item` as redundant. Its registry, like the `Item` docs, listed the default as `true`, while the component defaults to `false`. So the autofix removed a prop that was doing something, and the item's actions became focusable again.

- [#1459](https://github.com/cube-js/cube-ui-kit/pull/1459) [`9ef6bb35`](https://github.com/cube-js/cube-ui-kit/commit/9ef6bb3538b4a9b6333f8ca7b87694695e2d7ed8) Thanks [@tenphi](https://github.com/tenphi)! - `ItemButton` no longer renders `navigationOptions` (or the deprecated `label`) as an attribute on its element. Navigation still receives the options, but the element also got `navigationOptions="[object Object]"`, and React warned about an unknown prop in development.

- [#1459](https://github.com/cube-js/cube-ui-kit/pull/1459) [`9ef6bb35`](https://github.com/cube-js/cube-ui-kit/commit/9ef6bb3538b4a9b6333f8ca7b87694695e2d7ed8) Thanks [@tenphi](https://github.com/tenphi)! - A `Menu.SubMenuTrigger` placed inside a `Menu.Section` now opens its submenu on hover and click, and its item shows the submenu arrow, as it does outside a section. Before, the item rendered as a plain item with no submenu.

- [#1459](https://github.com/cube-js/cube-ui-kit/pull/1459) [`9ef6bb35`](https://github.com/cube-js/cube-ui-kit/commit/9ef6bb3538b4a9b6333f8ca7b87694695e2d7ed8) Thanks [@tenphi](https://github.com/tenphi)! - A popover opened from inside a modern `DialogForm` (one given a `form` controller), such as a `Picker` or `FilterPicker` listbox or a menu, now closes on a click elsewhere in the dialog, instead of staying open until a click outside it. The form now opts out of popover dismissal for presses only, through the new `data-popover-keep-on-press` attribute, which `Button` and `ItemButton` honour like `data-popover-keep` without making a click in the subtree count as inside other popovers.

- [#1459](https://github.com/cube-js/cube-ui-kit/pull/1459) [`9ef6bb35`](https://github.com/cube-js/cube-ui-kit/commit/9ef6bb3538b4a9b6333f8ca7b87694695e2d7ed8) Thanks [@tenphi](https://github.com/tenphi)! - `TagInput`: the chips grid, the show-options and clear buttons, and the options listbox are now named after the field when it is named by `aria-label` or `aria-labelledby` instead of a visible `label`. With `aria-labelledby` they read the same elements ("Selected values" followed by the field's name, and the listbox the name alone, no longer "Options"); an `aria-label` is joined in ahead of those, in the input's own order, such as "Selected values, Region" or, with `aria-labelledby` as well, "Selected values, Region Primary key". Fields without a visible label, such as one per table row, no longer all expose the same generic names.

## 0.187.2

### Patch Changes

- [#1457](https://github.com/cube-js/cube-ui-kit/pull/1457) [`28aa645d`](https://github.com/cube-js/cube-ui-kit/commit/28aa645d8e1a59217e90dacb2f7a344e85b0509e) Thanks [@tenphi](https://github.com/tenphi)! - Fix the options of a virtualized `ListBox` (one without sections that isn't reorderable, including inside `ComboBox`, `SearchComboBox`, `TagInput`, `CommandTextArea`, `Picker`, `FilterPicker` and `FilterListBox`) overlapping for a frame. Options taller than their estimate, such as ones with a wrapped label, overlapped whenever the parent re-rendered with new items or children (even identical ones), or when a re-render made an option taller. A re-render now keeps the measured heights, and options are measured before the browser paints.

## 0.187.1

### Patch Changes

- [#1454](https://github.com/cube-js/cube-ui-kit/pull/1454) [`38087baa`](https://github.com/cube-js/cube-ui-kit/commit/38087baa25b9f9bed171513c3c30c5725b1be771) Thanks [@tenphi](https://github.com/tenphi)! - Fix tests on jsdom before 27 failing since 0.187.0 whenever a `ListBox` was on the page, including inside `Select`, `ComboBox`, `SearchComboBox`, `Picker`, `FilterPicker`, `FilterListBox`, `TagInput` and `CommandTextArea`. Every `getComputedStyle` call threw `Cannot read properties of null (reading 'children')`, which broke role queries, `toBeVisible` and user-event clicks. Options no longer use a `:has(~ …)` selector, and their spacing is unchanged.

## 0.187.0

### Minor Changes

- [#1451](https://github.com/cube-js/cube-ui-kit/pull/1451) [`7bd42be9`](https://github.com/cube-js/cube-ui-kit/commit/7bd42be91356e9c27d29d80a0873852635b60ae8) Thanks [@tenphi](https://github.com/tenphi)! - `ListBox`: a disabled list is no longer a Tab stop. An option shows as focused only while the list has focus, and never while it is disabled, so its highlight or ring no longer stays behind once focus leaves. With `shouldUseVirtualFocus` the focused key alone marks it, as before. A component whose own input moves that key passes the new `isFocusWithin`, which then decides in either focus mode. `FilterListBox` does, so its options show as focused only while focus is within it. The option it focuses on open or after a search skips disabled options, and so do its arrow, Home and End keys. A focus ring is drawn inside the option, where a neighbouring option and the scroll box can't cover or clip it. A reorderable list keeps its height while an option is dragged past the last one.

- [#1451](https://github.com/cube-js/cube-ui-kit/pull/1451) [`7bd42be9`](https://github.com/cube-js/cube-ui-kit/commit/7bd42be91356e9c27d29d80a0873852635b60ae8) Thanks [@tenphi](https://github.com/tenphi)! - `ListBox` takes `listGap`, the space between options in pixels. It defaults to the hairline options had before, and spaces flat (virtualized), sectioned and reorderable lists alike: a flat list positions its options itself, so it ignored a margin set through `optionStyles`. `FilterListBox`, `Picker`, `FilterPicker`, `ComboBox`, `SearchComboBox`, `TagInput`, `CommandTextArea` and `Select` pass it to their list; in a sectioned `Select` it spaces the options within each section, while sections, dividers and loose options between them keep their spacing. A reorderable list's drop indicator sits in the middle of the gap. The `.5x` a ListBox keeps below its last option is now the list's bottom padding, so `listStyles={{ padding: 0 }}` removes it, and a `height` set through `listStyles` no longer includes it.

### Patch Changes

- [#1452](https://github.com/cube-js/cube-ui-kit/pull/1452) [`fa658a00`](https://github.com/cube-js/cube-ui-kit/commit/fa658a0097e841b29f84bc02a7a5b753e525f383) Thanks [@tenphi](https://github.com/tenphi)! - Close the ComboBox popover when focus leaves the input and popover, including when pressing Shift+Tab to the previous control.

- [#1452](https://github.com/cube-js/cube-ui-kit/pull/1452) [`fa658a00`](https://github.com/cube-js/cube-ui-kit/commit/fa658a0097e841b29f84bc02a7a5b753e525f383) Thanks [@tenphi](https://github.com/tenphi)! - Make loose options in sectioned ListBox lists full-width and vertically stacked, including lists used by FilterListBox, Picker and FilterPicker.

## 0.186.2

### Patch Changes

- [#1449](https://github.com/cube-js/cube-ui-kit/pull/1449) [`64a1ec85`](https://github.com/cube-js/cube-ui-kit/commit/64a1ec859c9bd529c326ae4a2657118517187719) Thanks [@tenphi](https://github.com/tenphi)! - Fix auto-hidden item actions becoming unreachable by keyboard when added after an initially empty render. DisplayTransition now uses current children while fully hidden, preserving previous content only through the exit transition.

## 0.186.1

### Patch Changes

- [#1447](https://github.com/cube-js/cube-ui-kit/pull/1447) [`fafe283c`](https://github.com/cube-js/cube-ui-kit/commit/fafe283c223ea63ea39e5ae53c6bf3f35c832dd5) Thanks [@tenphi](https://github.com/tenphi)! - `TagInput` no longer swallows the click that takes focus away from it while a message is showing over an empty input. Leaving the field clears that message, which moves everything below the field up by a line. A press on a control below, such as a disclosure or a button, then ended off the control and did nothing. The message now stays until the press ends, and focus leaving by keyboard still clears it at once.

- [#1446](https://github.com/cube-js/cube-ui-kit/pull/1446) [`54b8a032`](https://github.com/cube-js/cube-ui-kit/commit/54b8a032300236acf9456802da7fc9c835d75459) Thanks [@tenphi](https://github.com/tenphi)! - Update Tasty to 3.9.3 (from 3.9.2). Tasty used to drop a later state-map key whose value matched the default, so an earlier key won in the states the later one was written for. Several of the kit's style maps had that shape, so they now render as written.

  **`Link` and `Button type="link"` with element children lose the button padding.** `<Link><span>Docs</span></Link>` measured 48×28px with 4px/7px padding; it now matches `<Link>Docs</Link>` at 34×20px with none. Links with text children or an icon are unchanged.

  **Disabled fields keep a neutral border when they are also invalid or valid.** A disabled `TextInput` with `validationState="invalid"` kept a half-opacity danger border; it now has the same border as any disabled field. This covers every field on the shared input wrapper, including `TextInput`, `TextArea`, `PasswordInput`, `NumberInput`, `SearchInput`, `ComboBox`, `SearchComboBox` and the date and time inputs and pickers.

  **Disabled and unavailable `Calendar` days no longer highlight on hover or press.** When a selected range covers such a day, the day keeps white text on its muted fill instead of dimmed text.

## 0.186.0

### Minor Changes

- [#1443](https://github.com/cube-js/cube-ui-kit/pull/1443) [`e28ee207`](https://github.com/cube-js/cube-ui-kit/commit/e28ee2077f5c5f45fa266e3115c4bf890182504a) Thanks [@tenphi](https://github.com/tenphi)! - `TagInput` adds exactly the option that is clicked or picked with the arrow keys, as its own key. Typed text now names an option by its exact label, then by its key, anywhere in the list, before a case- or accent-insensitive match counts, and Enter, a delimiter, a paste and leaving the field always add the same option for the same text: the option the text names stays listed and focused even when the filter would hide it. With `allowsCustomValue`, text that matches an option only in case or accents is its own value and is added as typed (`paris` stays `paris` next to an option `Paris`); without it, `production` still adds `Production`.

  `TagInput` no longer puts a refused duplicate back into the input: the value is already a chip, and the message says so. Escape clears a message even when the input is empty, and leaving the field clears one once nothing is left in the input, so a refused duplicate no longer leaves an empty field marked invalid. With `delimiters={[]}`, several refused values from one paste are no longer glued into one line that leaving the field would add as a single value; only the first stays in the input, with its message.

  `TagInput` commits the typed text before the click that takes focus away is handled, so a Save button, a fast tap or a Playwright `click()` no longer submits a form without it. While the suggestions show, a press on an outside control (a button, a link, another field) is no longer swallowed by the list: it reaches the control, so a native Save button saves on the first click. A press anywhere else, such as a dialog's backdrop, still only closes the list. `TagInput`, `ComboBox`, `SearchComboBox` and `CommandTextArea` now report focus and blur as focus moves instead of a frame later, so a consumer `onFocus` runs before a change made in the same press rather than undoing what that change did.

### Patch Changes

- [#1445](https://github.com/cube-js/cube-ui-kit/pull/1445) [`8e8432cf`](https://github.com/cube-js/cube-ui-kit/commit/8e8432cf1e036c02886efd4d634cf965bf6fde32) Thanks [@tenphi](https://github.com/tenphi)! - `Badge` with `theme="disabled"` now keeps its label legible in the dark scheme. Its fill turns light there while the label stayed white (3.59:1); the label now follows the scheme (4.55:1 in dark, unchanged in light).

- [#1441](https://github.com/cube-js/cube-ui-kit/pull/1441) [`f4697301`](https://github.com/cube-js/cube-ui-kit/commit/f4697301700e1072728a2cb1130edf76d3fada5d) Thanks [@tenphi](https://github.com/tenphi)! - React Compiler now optimizes `ButtonSplit`, `CommandMenu`, `Panel`, `Layout.Container`, `Layout.Content`, `Layout.Pane`, the layout provider, the notification stack and `usePersistentNotifications`. They used to skip compilation because their manual `useMemo` and `useCallback` calls could not be preserved. Manual memoization that the compiler already covers has been removed across the kit. `Panel` now applies its `floating` and `flex` modifiers when `isFloating` or `isFlex` change after mount; before, the old memo kept the first values.

## 0.185.3

### Patch Changes

- [#1439](https://github.com/cube-js/cube-ui-kit/pull/1439) [`5f65c6a2`](https://github.com/cube-js/cube-ui-kit/commit/5f65c6a2ffda8ac5e60e114ccb06154478843045) Thanks [@tenphi](https://github.com/tenphi)! - Switching between keyboard and pointer input no longer re-renders every button, checkbox, switch, select and radio on the page. Their focus state now listens for the input modality only while the element is focused, so a click after a Tab or Escape press re-renders one element instead of all of them.

## 0.185.2

### Patch Changes

- [#1438](https://github.com/cube-js/cube-ui-kit/pull/1438) [`d5e6f749`](https://github.com/cube-js/cube-ui-kit/commit/d5e6f7499660d32521ad725346c6a066da381dc9) Thanks [@tenphi](https://github.com/tenphi)! - Fix a native reset of a `<Form action>`, for both `Form.useForm()` and `Form.useController()` forms. The form now resets once and reports the defaults to `onValuesChange`, as a form without `action` already did. Before, React Aria wrote each input's starting value on its own, so `formElement.reset()` could leave a `CheckboxGroup` empty. In a `Form.useController()` action form, `Form.Reset` never reset the controller, and the root `onReset` ran only after those writes, too late to cancel them. `action` still hands submission to the browser. With or without `action`, a named control the form does not own, such as a bare `<input name="token">`, is reset the way the browser would reset it; before, the form's reset left it unchanged.

- [#1436](https://github.com/cube-js/cube-ui-kit/pull/1436) [`dc2c7d72`](https://github.com/cube-js/cube-ui-kit/commit/dc2c7d723e20816966f7deefb46a5f5140e97bfa) Thanks [@tenphi](https://github.com/tenphi)! - Fix `PasswordInput`, `TextArea`, `CommandTextArea`, `Checkbox`, `CheckboxGroup`, `RadioGroup`, `ColorSwatchGroup`, `Switch` and `Select` rendering `form="[object Object]"` on their native inputs when bound to a `Form.useForm()` instance, whether through a surrounding `<Form>` or the `form` prop. React Aria writes `form` onto the input as the id of the `<form>` it belongs to, so the attribute named no form and detached the input from its own: pressing Enter in a `PasswordInput` submitted nothing. The form instance no longer reaches the DOM, so these inputs now behave inside a legacy form as they already did with `Form.useController()`: Enter in a `PasswordInput` submits the form, and Enter on a `Checkbox`, `Switch` or radio submits it when the form has a submit button. A native reset of a legacy form, such as `Form.ResetButton` or `formElement.reset()`, now resets the form once and reports the defaults to `onValuesChange`, as `Form.useController()` forms already did; before, React Aria wrote each input's starting value on its own (a `CheckboxGroup` could end up empty). On the text fields, a `form` id passed through `inputProps` still applies. `ColorSwatchGroup` also no longer throws when a native form reset clears a group that mounted with no value.

- [#1436](https://github.com/cube-js/cube-ui-kit/pull/1436) [`dc2c7d72`](https://github.com/cube-js/cube-ui-kit/commit/dc2c7d723e20816966f7deefb46a5f5140e97bfa) Thanks [@tenphi](https://github.com/tenphi)! - `useFieldProps`'s return type no longer promises what the hook strips. It no longer lists `field`, `dependsOn` or `deps`, and it drops a `Form.useController()` controller from `form`'s type: `form` declared as `FormController<…>` comes back `undefined`, while a `Form.useForm()` instance comes back as before. A custom control that read the controller off the result compiled and then threw on its first write. It now fails to compile: take the controller from the control's own props, or write through the bound `onChange`. The check needs `form` declared in an interface that extends `FieldBaseProps` (or `Omit<FieldBaseProps, 'form'>`); `FieldBaseProps` types `form` as `any`, and an intersection with it stays `any`.

## 0.185.1

### Patch Changes

- [#1434](https://github.com/cube-js/cube-ui-kit/pull/1434) [`e87b77bf`](https://github.com/cube-js/cube-ui-kit/commit/e87b77bf9603557066f7632afec49d1926c90318) Thanks [@tenphi](https://github.com/tenphi)! - Fix `Select`, `Picker`, `FilterPicker` and `ItemButton` triggers, and tabs with actions, growing by the width of their actions run right after mounting. The row reserves that width from a measurement, and the first measurement animated in from 0px, so a trigger widened by its caret over the first 80ms. `FilterPicker` and `Picker` size their popover from the trigger when it opens, so a popover opened in that window came out narrower than the trigger, by a different amount each time. The first measured width now applies at once. Actions revealed on hover still slide in.

## 0.185.0

### Minor Changes

- [#1427](https://github.com/cube-js/cube-ui-kit/pull/1427) [`997e22cc`](https://github.com/cube-js/cube-ui-kit/commit/997e22cc5e9eb5c727f2eb6dec90280e435e3435) Thanks [@tenphi](https://github.com/tenphi)! - Add the `t4n` typography preset: 12px text at normal (400) weight, with `t4`'s 18px line height. `t4` is 500 so small text keeps its presence next to 14px body text, and until now it had no lighter option — the only 12px/400 preset was the monospace `s4`, so secondary metadata such as timestamps and counts needed `preset: 't4'` plus a hand-set `fontWeight: 400`. Use `preset: 't4n'` instead.

- [#1428](https://github.com/cube-js/cube-ui-kit/pull/1428) [`4d7a65e6`](https://github.com/cube-js/cube-ui-kit/commit/4d7a65e63c1b8d555a4095c6de4cdcf9a91cf270) Thanks [@tenphi](https://github.com/tenphi)! - Add `TagInput`, a multi-value field whose values show as removable chips below a single-line input. Values are committed with Enter or a delimiter (a comma by default), and Enter never submits a surrounding form; pasted lists are split into chips, `validateTag` rejects a value with a message, `normalizeTag` rewrites typed values before they are checked, and `maxTags` caps the list. With `TagInput.Item` options it becomes a combobox that toggles several options in a row, and `allowsCustomValue` lets the user add values that are not in the list. Backspace in the empty input moves to the last chip and the next one removes it; Escape or typing on a chip goes back to the input. `isClearable` adds a button that clears the typed text, and `tagProps` sets per-chip props, including a label and `isDisabled` to lock a value. With `allowsCustomValue`, the custom values already added are listed with the options, so they can be unpicked there too. `inputMode` and `enterKeyHint` pick the virtual keyboard. The field value is a `string[]` and works with `Form` rules.

- [#1428](https://github.com/cube-js/cube-ui-kit/pull/1428) [`4d7a65e6`](https://github.com/cube-js/cube-ui-kit/commit/4d7a65e63c1b8d555a4095c6de4cdcf9a91cf270) Thanks [@tenphi](https://github.com/tenphi)! - `TextInputBase` takes an `actions` slot for controls that always sit last in the suffix, after the validation and loading icons and after `suffix` in either position, such as a popover trigger.

- [#1427](https://github.com/cube-js/cube-ui-kit/pull/1427) [`997e22cc`](https://github.com/cube-js/cube-ui-kit/commit/997e22cc5e9eb5c727f2eb6dec90280e435e3435) Thanks [@tenphi](https://github.com/tenphi)! - `TooltipProvider` takes a `qa` for the tooltip it renders, and so does every component's `tooltip` object: `<Button tooltip={{ title: 'Copy', qa: 'CopyTooltip' }}>`. Only `tooltipStyles` and `width` used to reach the tooltip, and `Tooltip` itself dropped the `qa` its props accept, so a test could only find a tooltip by `role="tooltip"` — which works while exactly one is open and never says whose it is.

### Patch Changes

- [#1429](https://github.com/cube-js/cube-ui-kit/pull/1429) [`694068ba`](https://github.com/cube-js/cube-ui-kit/commit/694068ba678ae34a8efe05017583a7afa4f7933c) Thanks [@tenphi](https://github.com/tenphi)! - Stop `useAutoTooltip` from setting its overflow verdict inside the mount effect. React 19 flushes a sync commit's passive effects before the commit returns, so an overflowing `Button`, `Item`, `TextItem`, `LayoutHeader`, `InlineInput` or `Radio` label made a nested update of every commit it mounted in. ag-grid-react 33 wraps every new row in `flushSync`, so a long table crashed with "Maximum update depth exceeded" once about 50 such rows mounted in one task, for example when it jumped back to its top. Labels now queue their checks for one shared microtask. It reads every pending label, then commits the verdicts that changed in a single `flushSync`, after the commit but still before paint and before any other task. The teardown moved from an unmount effect to the label's callback ref, so React 18 Strict Mode, which replays effects with refs still attached, no longer loses the measurement. After a synchronous `render` in a test, the verdict lands in a microtask: `await act(async () => …)` first, then look the label up, since turning the tooltip on remounts it under `TooltipProvider`.

- [#1428](https://github.com/cube-js/cube-ui-kit/pull/1428) [`4d7a65e6`](https://github.com/cube-js/cube-ui-kit/commit/4d7a65e63c1b8d555a4095c6de4cdcf9a91cf270) Thanks [@tenphi](https://github.com/tenphi)! - Screen readers now announce the focused option while arrowing through `ComboBox`, `SearchComboBox`, `CommandTextArea` and `FilterListBox` options: `aria-activedescendant` pointed at an id no option had, and in `ComboBox` and `FilterListBox` it also stopped following the arrow keys. `FilterListBox`'s search input now names its list with `aria-controls`.

- [#1428](https://github.com/cube-js/cube-ui-kit/pull/1428) [`4d7a65e6`](https://github.com/cube-js/cube-ui-kit/commit/4d7a65e63c1b8d555a4095c6de4cdcf9a91cf270) Thanks [@tenphi](https://github.com/tenphi)! - `ComboBox`, `SearchComboBox` and `CommandTextArea` no longer miss a blur when focus enters and leaves them within one animation frame, as it does in a fast automated test. Commit-on-blur and `onBlur` now run in that case too.

- [#1427](https://github.com/cube-js/cube-ui-kit/pull/1427) [`997e22cc`](https://github.com/cube-js/cube-ui-kit/commit/997e22cc5e9eb5c727f2eb6dec90280e435e3435) Thanks [@tenphi](https://github.com/tenphi)! - A `Badge` or `Tag` in a field's `labelSuffix` no longer grows the label row by a pixel. The suffix was wrapped in a block, where an inline-level element sits in a line box whose strut added space under it, so the row measured 21px instead of 20px and the field below stepped out of line with its neighbours. A single-element suffix is now a flex item, centred on the row. Mixed content — text, a fragment, several elements — is wrapped in a `<span>` and keeps flowing inline, spaces included.

- [#1427](https://github.com/cube-js/cube-ui-kit/pull/1427) [`997e22cc`](https://github.com/cube-js/cube-ui-kit/commit/997e22cc5e9eb5c727f2eb6dec90280e435e3435) Thanks [@tenphi](https://github.com/tenphi)! - `ItemButton` announces `isSelected` as `aria-pressed`, as its documentation says, instead of `aria-selected`. `aria-selected` is not a state of role `button`, so screen readers ignored it and a toggle or multi-select built from `ItemButton isSelected` read as a plain button. `isSelected={false}` renders `aria-pressed="false"`, so an unpressed toggle announces as one. As on `Button`, it is skipped for a link (`to`) and for a call site's own `role` — a tab or option keeps `aria-selected` — and also for a trigger that reports `aria-expanded`, such as `Disclosure.Trigger`. An explicit `aria-pressed` still wins. A selector that found a selected toggle `ItemButton` by `[aria-selected="true"]` should use `[aria-pressed="true"]`.

- [#1427](https://github.com/cube-js/cube-ui-kit/pull/1427) [`997e22cc`](https://github.com/cube-js/cube-ui-kit/commit/997e22cc5e9eb5c727f2eb6dec90280e435e3435) Thanks [@tenphi](https://github.com/tenphi)! - `ListBox` and `FilterListBox` accept their documented style props in TypeScript: `height`, `width`, `flex`, `margin` and the rest of the base, outer and color groups. They were always applied at runtime, but the props type did not declare them, so `<ListBox height="20x">` failed to type-check and callers routed it through `styles` instead.

- [#1430](https://github.com/cube-js/cube-ui-kit/pull/1430) [`b4d48336`](https://github.com/cube-js/cube-ui-kit/commit/b4d48336a8f4559f649e5852ebcd10a42a3cce3d) Thanks [@tenphi](https://github.com/tenphi)! - Fix runtime palette changes that stopped recoloring the app in 0.183.0. In the published build, a `setPaletteConfig()` call, or a `<Root palette>` that changed after mount, updated the palette store, but the page kept the tokens of its first render, so the whole UI stayed on the palette it loaded with. `usePaletteConfig()` likewise kept returning its first render's config, and `useColorTheme()` kept injecting a theme's old tokens after the palette changed. All three follow every change again. The bug was in the React Compiler build only, so tests against the source did not show it.

- [#1427](https://github.com/cube-js/cube-ui-kit/pull/1427) [`997e22cc`](https://github.com/cube-js/cube-ui-kit/commit/997e22cc5e9eb5c727f2eb6dec90280e435e3435) Thanks [@tenphi](https://github.com/tenphi)! - Fix the caret of a `Select`, `Picker` or `FilterPicker` trigger not opening the dropdown. The trigger keeps an empty placeholder under its actions run to reserve that run's width, and the placeholder stopped every press that reached it. Once the run had been measured it sat right under the caret, so a press there only closed an open dropdown and never opened a closed one. The placeholder now lets presses through; real actions still keep a press on them from pressing the row. The same dead zone covered the padding and gaps of any `ItemButton`'s actions run.

- [#1427](https://github.com/cube-js/cube-ui-kit/pull/1427) [`997e22cc`](https://github.com/cube-js/cube-ui-kit/commit/997e22cc5e9eb5c727f2eb6dec90280e435e3435) Thanks [@tenphi](https://github.com/tenphi)! - `Link`, `Button`, `ItemButton` and every other `to`-driven action no longer resolve a `!` or `@` prefixed `to` through the router. The rendered `href` was already correct, but the raw value was resolved too, so `<Link to="!https://cube.dev">` — the documented way to open an external URL in a new tab — made a `HashRouter` warn on every render. Only the stripped path is resolved now.

- [#1427](https://github.com/cube-js/cube-ui-kit/pull/1427) [`997e22cc`](https://github.com/cube-js/cube-ui-kit/commit/997e22cc5e9eb5c727f2eb6dec90280e435e3435) Thanks [@tenphi](https://github.com/tenphi)! - Under React 19, a fragment passed as `Result`'s `title` or `subtitle`, or as a field's `description`, is wrapped like any other mixed content again: `Result` renders it in its heading styles instead of as bare text. The check that tells a fragment from a single element used `react-is@18`, which does not recognise React 19 elements, so every fragment was taken for a single element and left unwrapped.

## 0.184.0

### Minor Changes

- [#1425](https://github.com/cube-js/cube-ui-kit/pull/1425) [`86ea64d7`](https://github.com/cube-js/cube-ui-kit/commit/86ea64d7a98f836dd6a57076e505312087d6393a) Thanks [@tenphi](https://github.com/tenphi)! - Add `tooltip` to `Checkbox`: a tooltip shown on hover over the box and its inline label, standalone or inside a `Checkbox.Group`, and also while the checkbox is disabled — a place to say why an option is unavailable. It opens on keyboard focus too, and describes the input to screen readers. It takes a string or `TooltipProvider` props. It is separate from `labelTooltip`, the info badge next to a field label.

- [#1424](https://github.com/cube-js/cube-ui-kit/pull/1424) [`f0824b25`](https://github.com/cube-js/cube-ui-kit/commit/f0824b25c01c25148a4ca62a99baba2f99b58d73) Thanks [@tenphi](https://github.com/tenphi)! - `Dialog`'s `Footer` now draws a top border while the dialog's `Content` scrolls, and none while it fits. The footer carries a `content-overflow` modifier for as long as the body overflows, tracked through resizes and content changes, so the line separates the actions from a body that continues beneath them without cluttering a short dialog. Set `border` in the footer's own styles to keep the line always or never draw it. `Content` now renders `data-id="Content"`, which is how the dialog finds its body.

- [#1424](https://github.com/cube-js/cube-ui-kit/pull/1424) [`f0824b25`](https://github.com/cube-js/cube-ui-kit/commit/f0824b25c01c25148a4ca62a99baba2f99b58d73) Thanks [@tenphi](https://github.com/tenphi)! - `DialogForm` now renders its Submit and Cancel buttons in a pinned `Footer` beside the scrolling `Content`, instead of inside it. A long form scrolls its body while the actions stay visible; previously they scrolled away with the content and a dialog that needed pinned actions could not use `DialogForm` at all. The `<form>` now wraps both slots, so the buttons are still inside it and native submit is unchanged. The actions now sit as far below the last field as in any other dialog footer, 8px further than before.

  A `Form` placed directly in a `Dialog` now lays itself out as the dialog's slot column, so a hand-composed `Dialog > Form > Content + Footer` scrolls and pins without restating `display: flex`, `flexGrow: 1`, `height: 'min 0'` and `gap: 0` on the form. This is the form's own state, so `styles` passed to the form still override it. A form nested deeper, or a plain `<form>` element, is left alone.

- [#1425](https://github.com/cube-js/cube-ui-kit/pull/1425) [`86ea64d7`](https://github.com/cube-js/cube-ui-kit/commit/86ea64d7a98f836dd6a57076e505312087d6393a) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** the info badge next to a field's label is now `labelTooltip`, not `tooltip`. This applies to every field component (`TextInput`, `TextArea`, `CommandTextArea`, `NumberInput`, `PasswordInput`, `SearchInput`, `ColorInput`, `ComboBox`, `SearchComboBox`, `Select`, `Picker`, `FilterPicker`, `ListBox`, `FilterListBox`, `Checkbox`, `CheckboxGroup`, `Switch`, `RadioGroup`, `Slider` and its variants, the date and time pickers, `FileInput`, `ColorPicker`, `ColorSwatchGroup`, `TextInputMapper`), to the legacy `Field` / `Form.Item`, and to `FieldWrapper`. `tooltip` now means only the control's own tooltip, as it does on `Item` and `Button`. Previously a component that is both a field and a trigger had one prop meaning two things: a labelled `Select` rendered its `tooltip` on the trigger and again as a label badge, and `tooltip={true}` on a labelled `Picker` or `FilterPicker` rendered an empty badge.

  Migrating: rename `tooltip` to `labelTooltip` wherever it described the label, whether on the field or on a legacy `Field` / `Form.Item` wrapping it. TypeScript flags the old spelling on every field except `Select` and `Checkbox`, where `tooltip` is valid as the control's own: the `Select` trigger's tooltip, and `Checkbox`'s new hover tooltip over the box and its inline label. Search for `Select` and `Checkbox` elements with both `label` and `tooltip` by hand and move the prop to `labelTooltip` if the label badge is what it was for (on `Select` it previously rendered in both places). JS callers, `as any` and untyped spreads are not flagged either; in development, the first labelled field — other than `Select` and `Checkbox` — that still receives `tooltip` logs a one-time console warning naming `labelTooltip`. The trigger tooltips of `Picker`, `FilterPicker` and `ColorPicker` remain `triggerTooltip`.

- [#1422](https://github.com/cube-js/cube-ui-kit/pull/1422) [`565dc93d`](https://github.com/cube-js/cube-ui-kit/commit/565dc93d8b71292218cebb2a96c70de4d7193518) Thanks [@tenphi](https://github.com/tenphi)! - Let popover fields anchor to an element other than their own trigger. `Select`, `Picker`, `FilterPicker`, `ColorPicker`, `ColorInput`, `DatePicker`, `DateRangePicker`, `DateRangeSeparatedPicker` and `PeriodPicker` now accept `targetRef`, matching the prop `DialogTrigger` already had, so adjacent controls of different widths can line their popovers up with one shared container. The same components (except `FilterPicker`, which already had it) also accept `placement`, since anchoring to a wider container is only useful alongside control over the alignment. Both default to the current behaviour, so existing callers are unaffected.

- [#1421](https://github.com/cube-js/cube-ui-kit/pull/1421) [`a8295d41`](https://github.com/cube-js/cube-ui-kit/commit/a8295d413cb6a25820937cb94af541e7b14c3079) Thanks [@tenphi](https://github.com/tenphi)! - Add a soft brand-purple `Tag` theme: `<Tag theme="primary">` renders the pale card — tinted border, strong colored text — at the primary hue, alongside the existing `default`, `danger`, `success`, `warning` and `note` cards. Previously the brand hue was reachable only through `theme="special"`, which is a solid fill, so designs calling for a soft purple chip had to borrow `note` one hue over. `special` is unchanged and still renders the solid fill.

### Patch Changes

- [#1426](https://github.com/cube-js/cube-ui-kit/pull/1426) [`17416c42`](https://github.com/cube-js/cube-ui-kit/commit/17416c422d8c2f878be168938c132d88fb7dcd94) Thanks [@tenphi](https://github.com/tenphi)! - Fix `Menu` items running their action twice from the keyboard: Enter or Space on a focused item called the menu's `onAction`, and the item's own `onAction`, twice — in a standalone `Menu`, a `Menu.Section`, a `Menu.Trigger` popover and a submenu alike (clicks were unaffected). Enter on a `Menu.SubMenuTrigger` now only opens the submenu, instead of also calling the parent menu's `onAction` with the trigger's key, and a click on a submenu trigger after opening it from the keyboard opens it straight away rather than after the hover delay.

- [#1425](https://github.com/cube-js/cube-ui-kit/pull/1425) [`86ea64d7`](https://github.com/cube-js/cube-ui-kit/commit/86ea64d7a98f836dd6a57076e505312087d6393a) Thanks [@tenphi](https://github.com/tenphi)! - A `Radio`'s `tooltip` now opens when the option takes keyboard focus, not only on hover, and the focused input is described by it, so screen readers announce it. It follows arrow-key navigation between options, and any `aria-describedby` the radio already had is kept alongside it.

- [#1425](https://github.com/cube-js/cube-ui-kit/pull/1425) [`86ea64d7`](https://github.com/cube-js/cube-ui-kit/commit/86ea64d7a98f836dd6a57076e505312087d6393a) Thanks [@tenphi](https://github.com/tenphi)! - Fix `tooltip` props that were accepted but rendered nothing. A classic (`type="radio"`) `Radio` now shows its `tooltip`, including on a disabled option. A button or tabs `Radio` now truncates a label it has no room for and shows the auto tooltip the docs describe (`tooltip` defaults to `true`); with a `block` description the label keeps its full width, as before. A button `Radio` also supports `highlight` now, and an icon-only one renders as a square icon button matching `ItemButton` instead of carrying an empty, padded label (32px instead of 44px at the default size). Both previously broke because the radio's hidden input was treated as part of the label. `Tabs type="radio"` and `Layout.Header` now truncate a title they have no room for and show it in a tooltip, instead of letting it spill out; `Layout.Header` renders its title text directly in the heading, without the inner `<span>` it used to wrap it in. `labelRef` on `Item`, `ItemButton` and `Radio` (button or classic) now points at the label element instead of leaking to the DOM as a `labelref` attribute, and accepts a callback ref as well as a ref object.

- [#1425](https://github.com/cube-js/cube-ui-kit/pull/1425) [`86ea64d7`](https://github.com/cube-js/cube-ui-kit/commit/86ea64d7a98f836dd6a57076e505312087d6393a) Thanks [@tenphi](https://github.com/tenphi)! - Fix tooltips that were accepted but never showed, or showed and vanished. Items inside a `Menu.Section`, and every `CommandMenu` item, no longer get a second tooltip wrapped around their own: the two closed each other, so an object or `tooltip={true}` tooltip flashed and was gone, and the extra wrapper put a `<div>` inside the menu list. An editable `Tab` whose `title` is not a string now shows its `tooltip`. The `Tabs` picker (`showTabPicker`) shows each tab's `tooltip` on its entry. `Button.Split` shows the current action's `tooltip` on the action button, as it already did its `icon` and `label` (`actionProps.tooltip` overrides it). A disabled tooltip no longer opens unseen on hover and swallows `Escape` while the pointer rests on its trigger, which could keep a `Dialog` from closing while the pointer was over an item or tab with actions, or a button radio.

## 0.183.0

### Minor Changes

- [#1418](https://github.com/cube-js/cube-ui-kit/pull/1418) [`e78bdb03`](https://github.com/cube-js/cube-ui-kit/commit/e78bdb034c11aa8bc1babf1d04d448ce0b36b277) Thanks [@tenphi](https://github.com/tenphi)! - Support modern form controllers in DialogForm, including typed callbacks, automatic closing after successful submissions, and cancellation and draft retention across dialog sessions. Allow explicit dialog actions to close a DialogTrigger with passive dismissal disabled. Recommend the modern API in the form documentation and migrate Storybook form examples to modern controllers while retaining legacy compatibility references.

- [#1420](https://github.com/cube-js/cube-ui-kit/pull/1420) [`318795f0`](https://github.com/cube-js/cube-ui-kit/commit/318795f05d57c345192d28a13d267ef951343de4) Thanks [@tenphi](https://github.com/tenphi)! - Publish components optimized with React Compiler for React 18 and 19, with no Compiler configuration required in consuming applications. Preserve the legacy form backend and explicitly exclude its mutable render paths from optimization. Fix notification relative timestamps so they continue updating with memoized rendering.

  Normalize React 18 generated IDs in render probes so repeated renders compare consistently.

## 0.182.0

### Minor Changes

- [#1416](https://github.com/cube-js/cube-ui-kit/pull/1416) [`cf3e03b9`](https://github.com/cube-js/cube-ui-kit/commit/cf3e03b987885f5edbd15fdbef2a13de1f7b7330) Thanks [@tenphi](https://github.com/tenphi)! - `Button` emits `aria-pressed` from `isSelected`, which its documentation has always promised and which every call site using `isSelected` for a real toggle had to hand-set alongside it. It is skipped where the attribute would be wrong: on a button rendered as a link (`to`), and on one the call site has given its own `role` — a selected tab or option wants `aria-selected` / `aria-current`, and only the call site knows which. An explicit `aria-pressed` still wins. Note that `isSelected={false}` now renders `aria-pressed="false"` rather than nothing, since that is what makes an unpressed toggle announce as a toggle.

  `isClearable`'s built-in ✕ on `Select`, `Picker` and `FilterPicker` now has an accessible name. It was an icon-only `ItemAction` with neither `aria-label` nor `tooltip`, and `ItemAction` derives its name from exactly those two and warns for neither, so it reached a screen reader unnamed. The default is localized in all twelve locales; override it per call site with the new `clearLabel` prop.

- [#1416](https://github.com/cube-js/cube-ui-kit/pull/1416) [`cf3e03b9`](https://github.com/cube-js/cube-ui-kit/commit/cf3e03b987885f5edbd15fdbef2a13de1f7b7330) Thanks [@tenphi](https://github.com/tenphi)! - `ButtonSplit` forwards the DOM and ARIA props it used to discard. It destructured its own props and passed only five things to the element, so `aria-label`, `aria-labelledby`, `aria-describedby`, `id`, `role`, raw `data-*` attributes and event handlers were dropped — which meant a split group could not be labelled at all, and that matters most in custom mode, where the children are typically icon-only buttons with no visible group label. Its sibling `ButtonGroup` has always forwarded everything, so the two were not interchangeable despite reading as alternatives. Custom mode also defaults to `role="group"` now, so a label has something to name; pass your own `role` (including `presentation`) to override it. The wrapper no longer emits a stray `tag="div"` attribute.

- [#1416](https://github.com/cube-js/cube-ui-kit/pull/1416) [`cf3e03b9`](https://github.com/cube-js/cube-ui-kit/commit/cf3e03b987885f5edbd15fdbef2a13de1f7b7330) Thanks [@tenphi](https://github.com/tenphi)! - `CommandTextArea` now tells a consumer where a pick landed and what the field is doing. `onCommand`'s `item` carries `start` and `end` — the range the inserted text occupies in the value passed to `onChange`, with `end` excluding any trailing space — which `commit` already computed to place the caret and then discarded; a consumer that anchors its own record to a pick no longer has to re-derive the offset by searching the new value, a search that silently mis-anchors when one option's text is a token-boundary prefix of another's. Two new callbacks report state the component already holds: `onOpenChange(isOpen)` for the suggestion popover, so a field with its own `Enter` behaviour can tell "pick the focused option" from "submit" without reading `aria-expanded` off the DOM, and `onActiveTokenChange(token)` for the component's own caret-aware scan result, so nobody has to run a second approximate copy of it. Neither fires for the closed / no-token state a field mounts in.

### Patch Changes

- [#1416](https://github.com/cube-js/cube-ui-kit/pull/1416) [`cf3e03b9`](https://github.com/cube-js/cube-ui-kit/commit/cf3e03b987885f5edbd15fdbef2a13de1f7b7330) Thanks [@tenphi](https://github.com/tenphi)! - Four places where a style or a size did not do what it said.

  `Dialog`, `Modal` and `Tray` fit viewports narrower than ~352px. `$min-dialog-size` was computed from `100vw - 2x` while the components' own max-width uses `100dvw - 8x`; CSS resolves `min-width` after `max-width`, so below the crossover the floor beat the ceiling and every dialog rendered wider than the viewport it sat in — in a 300px pane, 288px inside a 236px box. The token now measures the same box as the max-width, so the two can no longer cross. Apps that overrode the token to order the clamp themselves can drop the override. `Dialog`'s gutter custom properties (`$dialog-padding-h`, `$dialog-content-padding-v` and the header/footer pair) are now documented as a supported contract, for the case where one child should span the full dialog width while its siblings keep the gutter.

  A standalone `Checkbox` honours `styles` and can wrap its label. Outside a `CheckboxGroup` the extracted container styles were computed and then never forwarded, so `<Checkbox styles={{ … }}>` was a silent no-op, and children were forced through `<Text nowrap>` — `white-space: nowrap` inherits, so a label of more than a few words could not wrap at all. Both branches now render the label through the same element, so the preset and the validation colour match in and out of a group.

  `Item` gains `$prefix-gap` and `$suffix-gap` tokens for the space between those slots and the label. The grid contributes no gap and `Label` drops its own inline padding for any start or end content, so a prefix or suffix renders flush — right for a checkbox, kbd chip or badge, which already carry their own presence, and wrong for a bare glyph, which is the case that looks unspaced next to the same glyph in the `icon` slot. Both tokens default to `0`, so nothing moves until a call site opts in with `styles={{ '$prefix-gap': '1x' }}`. Prefer them over overriding `Prefix` / `Suffix` padding, which silently replaces the state maps that drop the outer gutter next to an icon or an actions run.

  `DatePicker`, `DateRangePicker` and `DateRangeSeparatedPicker` apply the container style props and `styles` their types advertise. All three extracted them and dropped the result, forwarding only `wrapperStyles`, so `width="100%"` type-checked, reviewed clean and did nothing. `wrapperStyles` remains the most specific of the three and still wins.

## 0.181.0

### Minor Changes

- [#1412](https://github.com/cube-js/cube-ui-kit/pull/1412) [`3fac2506`](https://github.com/cube-js/cube-ui-kit/commit/3fac25065d505835d173584046e653cb056f0af2) Thanks [@tenphi](https://github.com/tenphi)! - Improve the modern Form API before adoption: add typed field descriptors with nullable input bindings and value/state hooks, reject misspelled literal command paths, and expose immutable nested read types while preserving date-control value types. Controller callbacks now use the latest committed props; validators use explicit field/external dependencies and cancel stale in-flight reads. Rule comparison detects function replacements while keeping equivalent inline closures stable. Declarative constraints stay reactive with `rulesKey`; descriptor construction keeps public dependencies unchanged and defers function comparison until registration. Submit and Reset honor their controller outside the form, both honor click cancellation, modern Submit stays enabled after validation errors by default, reset availability is exposed as `canReset`, root payload selection supports retained values, and submission failures have discriminated results with explicit-controller error rendering. Existing legacy forms retain their API and behavior. Modern consumers should handle `onSubmitFailed` by its `status` and use `deps` for external validator inputs and `dependsOn` for sibling form paths.

- [#1414](https://github.com/cube-js/cube-ui-kit/pull/1414) [`e10af40c`](https://github.com/cube-js/cube-ui-kit/commit/e10af40c67872f41d59d2deafbade95655e5d0ed) Thanks [@tenphi](https://github.com/tenphi)! - Allow nested tuple paths in input `name` props with modern form controllers, including numeric array indices and readonly tuples. Typed `field` descriptors remain optional. Normalize tuple names before forwarding to the DOM and reject them on legacy controllers, which retain string names and dot notation. Clarify the two binding styles in the Form guides.

### Patch Changes

- [#1415](https://github.com/cube-js/cube-ui-kit/pull/1415) [`eac9730f`](https://github.com/cube-js/cube-ui-kit/commit/eac9730f686a6853fbccb466d575bb648d2d518e) Thanks [@tenphi](https://github.com/tenphi)! - Close a Dialog on the first `Escape` after a list inside it was used. Several separate swallows each kept it open: a popup that had already closed still claimed the key through `useOverlay`, focus was left on an option that detached before the key was dispatched, trigger keyboard handlers stopped a key they never used, and the trigger's tooltip took whatever got past from a document-level listener once focus returned. Tooltips no longer open when focus is restored rather than the user arriving, and `ListBox`, `Picker` and `FilterPicker` now release `Escape` — and only `Escape` — to whatever surrounds them.

- [#1414](https://github.com/cube-js/cube-ui-kit/pull/1414) [`e10af40c`](https://github.com/cube-js/cube-ui-kit/commit/e10af40c67872f41d59d2deafbade95655e5d0ed) Thanks [@tenphi](https://github.com/tenphi)! - Preserve the first typed character when editing a controlled ComboBox with custom values. Keep FileInput filenames and native selections synchronized with form resets and controlled value changes, including text uploads, and abort replaced or unmounted file reads. Both fixes apply to legacy and modern forms.

## 0.180.0

### Minor Changes

- [#1404](https://github.com/cube-js/cube-ui-kit/pull/1404) [`e6e010b0`](https://github.com/cube-js/cube-ui-kit/commit/e6e010b0cd2ff307788f4afb26aa44afe69a9f25) Thanks [@tenphi](https://github.com/tenphi)! - Form: input components keep working when their binding changes after mount — gaining or losing `name`, or receiving a `form` later, binds the field like a first mount (`defaultValue` as the baseline, an id that follows the field name) instead of throwing a hook-order error, and `NumberInput`/`Slider` keep their label pointing at the input when the id changes; `FormScopeMask` is exported for wrappers that scope nested inputs the way `RadioGroup`/`CheckboxGroup` do — a bare `FormContext.Provider` override no longer hides the surrounding form's presentation props (`labelPosition`, id prefix), render `FormScopeMask` instead; every form-attachable input now accepts a form instance in `form` in the published types (react-aria's DOM `form` attribute type used to win for text, number, checkbox, switch, radio group, slider, date and time inputs when compiled with real react-aria types).

- [#1409](https://github.com/cube-js/cube-ui-kit/pull/1409) [`9c7275f4`](https://github.com/cube-js/cube-ui-kit/commit/9c7275f43df9795c872b473212e4abd8eea50b54) Thanks [@tenphi](https://github.com/tenphi)! - Support modern Form controllers in named inputs and custom controls using `useFieldProps`. Field subscriptions update only the affected input; registration happens after commit, supports dynamic names and explicit controllers, and preserves values through Strict Mode replay. Add `preserve` and `isEqual` field options and unique accessible ids for duplicate modern fields. `Form.Item` remains legacy-only.

- [#1411](https://github.com/cube-js/cube-ui-kit/pull/1411) [`7d01b16b`](https://github.com/cube-js/cube-ui-kit/commit/7d01b16ba9d63051d1f597d1d0649bf7f3edcca4) Thanks [@tenphi](https://github.com/tenphi)! - Infer modern Form controller values from literal keys and nested tuple paths, while retaining support for dynamic field names. Preserve inline callback inference for both Form backends and existing legacy validator shapes. Add tested public API examples and a per-form migration guide covering subscriptions, conditional values, async defaults, and custom validation.

- [#1408](https://github.com/cube-js/cube-ui-kit/pull/1408) [`0bb4073f`](https://github.com/cube-js/cube-ui-kit/commit/0bb4073fc502d63c84dad9fcb2c7794f75fdb6d7) Thanks [@tenphi](https://github.com/tenphi)! - Add the modern Form controller and React subscription APIs: `Form.useController`, `Form.useSelector`, `Form.Subscribe`, and `Form.useControllerContext`. Modern roots now provide controller and presentation context with immutable state, explicit value/default commands, selector equality, and hydration support. Existing forms remain on the legacy backend; modern input binding and submission callbacks are not available yet.

- [#1410](https://github.com/cube-js/cube-ui-kit/pull/1410) [`f5971ee8`](https://github.com/cube-js/cube-ui-kit/commit/f5971ee809de383d56f7f86ff87354998b8da2ba) Thanks [@tenphi](https://github.com/tenphi)! - Add modern Form validation and submission: cancellable async rules, validation delays, deterministic errors, root callback bindings, and guarded submission of active or retained values. Modern fields support ReactNode errors, `rulesKey`, and `errorPolicy`; `Form.Submit`, `Form.Reset`, and `Form.SubmitError` now subscribe to modern state. Native action forms preserve browser submission. Add compiled and uncompiled React 18/19 contract checks.

## 0.179.0

### Minor Changes

- [#1401](https://github.com/cube-js/cube-ui-kit/pull/1401) [`63f447ce`](https://github.com/cube-js/cube-ui-kit/commit/63f447ce059617ce446b25e0c2d4519c9193b647) Thanks [@tenphi](https://github.com/tenphi)! - `Select`, `Picker` and `FilterPicker` now render their trailing controls — your `actions`, the clear button, the loading spinner and the dropdown caret — through the same actions slot `ItemButton` uses, instead of the bespoke run added alongside the `actions` prop. Closes #1398.

  The visible result is meant to be nothing: the trigger renders pixel-identically across sizes, types, themes, validation states and the loading, placeholder, icon-only and clearable variants, in light and dark. What changes is the DOM and the behaviour that depends on it.

  - **The clear button is no longer a `<button>` nested inside a `<button>`.** The whole trailing run is now a sibling of the trigger, laid over its end.
  - **The caret still opens the popover** even though it sits in that run: the run is transparent to the pointer and only its interactive children take presses, so a press on the caret — or anywhere in the run's padding — hit-tests through to the trigger underneath. This is covered by a browser spec; jsdom implements neither `pointer-events` nor hit testing and would pass against a build where the caret is dead.
  - **The trigger's markup no longer changes shape** as a clear button appears, a spinner replaces the caret, or actions come and go. The run is rendered even when it is empty — `rightIcon={null}` with no `actions` of your own empties it — and an empty run reserves nothing, so an icon-only trigger stays square.
  - `rightIcon` keeps its own slot, so a render function resolved against the trigger's modifiers and any `RightIcon` styles keep working. It replaces the built-in control exactly as before; if you also pass `actions`, they render after it.

  `ItemButton` and `Item` share the mechanism, so three things change for rows with actions:

  - **Actions are centred on the row's height**, instead of on the size token. A row with an inline description, or one whose height the caller set, now keeps its actions on its centre line rather than pinned near the top. A row with a **block** description is unchanged: there the run stays on the first line beside the label. An action is still `$action-size` whatever the row's height, so a tall row does not get oversized buttons.
  - **The actions run is transparent to the pointer**, so a press in its padding or in a gap between two actions activates the row instead of being swallowed. The actions themselves are unaffected.
  - **A `suffix` next to actions no longer adds its inline padding**, matching what it already did next to a `rightIcon` — the actions column carries the spacing. The gap between a suffix and the first action narrows accordingly. Restore it with `styles={{ Suffix: { padding: '$inline-padding right' } }}` if a row was relying on it.
  - **An icon-only row with actions keeps a two-square minimum width**, as one with a `rightIcon` already did — so a trigger whose caret moved into the run does not change size. Both of these apply only to a row whose actions are rendered as a sibling run (`ItemButton` and the field triggers); a row with in-grid actions — `Tabs`, `Tag`, tree and list rows — is laid out by `Item`'s own columns and is untouched.

  `ItemButton` also keeps its wrapper element once a row has had actions, so a row whose actions depend on a permission or a loading flag no longer remounts its button when they disappear, and it gains an `actionsProps` prop for attributes on the run's container. Pass `actions={null}` to ask for the run before there is anything in it, and the button is not remounted when the actions arrive either — `undefined` still means no run at all.

  A row inside that wrapper also stops remounting when its actions come and go for a second reason: `Item` resolves its auto-tooltip from whether the label is dynamic, which decides whether a tooltip provider wraps the element, and `actions` used to flip that answer. A wrapped row is now always treated as having a dynamic label, which is true — its label gets whatever width the actions run leaves it.

  Sibling actions now follow the row's **pressed** colour as well as its resting and disabled ones, so a caret or an action beside a label no longer stays at its resting tint while the label darkens under the finger.

### Patch Changes

- [#1405](https://github.com/cube-js/cube-ui-kit/pull/1405) [`af5c06af`](https://github.com/cube-js/cube-ui-kit/commit/af5c06afae53887d678828556e16bbe5fa8e0397) Thanks [@tenphi](https://github.com/tenphi)! - A control in a row's `actions` no longer answers to whatever opened around the row. An `ItemButton` — or a tab, or a `Select` / `Picker` / `FilterPicker` trigger — used as the trigger of a `DialogTrigger` or a `MenuTrigger` handed its own actions the trigger's press behaviour, because React Aria's `PressResponder` reaches every control below it. Pressing an action ran the action _and_ toggled the overlay; with the overlay already open the press was spent dismissing it instead, so the action never ran at all.

  Both halves of the guard now live in the actions run itself, so every row that has actions gets them rather than only the three field triggers that had grown their own copy:

  - **The run clears the press context it sits in**, so each action answers only to its own handler.
  - **The run identifies itself to the overlay** as belonging to its row, so an overlay opened by that row reads a press on its own actions as its own rather than as a press outside. It is scoped to the row: pressing some other row's actions dismisses an open popover exactly as before.

- [#1403](https://github.com/cube-js/cube-ui-kit/pull/1403) [`0ff467be`](https://github.com/cube-js/cube-ui-kit/commit/0ff467bedbbbdad8b5209965a37ba672d6f516f0) Thanks [@tenphi](https://github.com/tenphi)! - `Tabs` now renders a tab's actions — your own, the overflow menu trigger, the close button — through the same actions run `ItemButton` and the field triggers use, instead of the copy `TabButton` carried of its own.

  The tab bar is meant to look exactly as it did, and does: identical across the `default`, `file`, `narrow` and `radio` types, all three sizes, and the reorderable, editable, auto-hiding, disabled and no-actions variants. What changes is behaviour the copy had drifted on.

  - **A press in the run no longer disappears.** The run used to be opaque to the pointer, so a click in its padding — or in the gap between the menu trigger and the close button — hit the run and did nothing. The shared run is transparent and only its controls take presses, so those clicks now select the tab underneath. The controls themselves are unaffected, and pressing one still does not select the tab.
  - **Actions centre on the tab's height** rather than being pinned to its top, so a tab whose height a caller has set keeps its controls on the centre line.
  - **The active tab keeps its actions visible** under `autoHideActions` because the component asks for that, not because a CSS rule spelled out `active` next to `:hover` and `:focus-within`.

  `ItemActionsWrapper` gains a `preserveActionsSpace` option for this, matching the prop `Item` already had: the run keeps its width reserved while hidden, so a bar does not reflow as the pointer crosses it, and it stays mounted rather than transitioning in and out — an unmounted run cannot be measured, so a tab that starts hidden would have nothing to reserve.

  A tab's actions container is now always present in the markup, empty when the tab has none.

- [#1400](https://github.com/cube-js/cube-ui-kit/pull/1400) [`0e1c9425`](https://github.com/cube-js/cube-ui-kit/commit/0e1c9425b40c839bc7f8513e074cf2769273b943) Thanks [@tenphi](https://github.com/tenphi)! - Update Tasty to 3.9.1 (from 3.7.0), and document `Tab.Action` with a story.

  **Tasty 3.9.1 changes no rendered style, but it does change the CSS text.** Logical padding, margin and inset props are no longer folded into the physical shorthand: where 3.7.0 merged a `paddingBlock` / `paddingInline` pair into one `padding: <y> <x>` declaration per state, 3.9.1 emits separate `padding-block` and `padding-inline` declarations, each under its own state selector. Computed values come out the same — this was checked in real Chromium on the table cells that depend on it (`ItemTable`'s header, body and selection cells), and a canonical CSS diff across `Button`, `Item`, `ItemButton`, `Tabs`, `TextInput`, `Card`, `Tag`, `Badge` and typography is byte-identical. What changes is what an override has to beat: a rule that used to compete with a `padding` shorthand now competes with `padding-block` or `padding-inline`, and the documented priority ladder `padding < paddingBlock/paddingInline < paddingTop/...` is gone, because `paddingBlock` and `paddingInline` are ordinary CSS properties again rather than enhanced handlers.

  **The replacement is a new family of logical style props**, each an enhanced handler that emits native logical CSS and lets the browser resolve `start` / `end` from `writingMode` and `direction`: `blockSize` / `inlineSize`, `blockPadding` / `inlinePadding`, `blockMargin` / `inlineMargin`, `blockInset` / `inlineInset`, `blockScrollMargin` / `inlineScrollMargin`, `blockScrollPadding` / `inlineScrollPadding`, and `blockBorder` / `inlineBorder`, alongside physical `scrollMargin` / `scrollPadding`. They take one value for both edges or two in start/end order, support `start` / `end` modifiers with comma-separated groups, and `blockSize` / `inlineSize` accept the same `min` / `max` / `fixed` syntax as `width`. Every component's Style Properties table has been regenerated to list them.

  **`dotize` is gone from Tasty's public API** and is now internal to the kit. It was never re-exported, so nothing consumers import has changed; `Form.setFieldsValue({ user: { name: 'A' } })` still reaches a field registered as `name="user.name"`. The port was differential-tested against the 3.7.0 implementation across nested, empty, array-valued, numeric-key and non-object inputs at three prefixes.

  **`Tab.Action` gains a story.** The component and its docs section shipped without one, so the tab `actions` slot had no rendered example and nothing in Chromatic's coverage. `Tabs` → `WithTabActions` shows a per-tab toggle action, and the docs section now renders it above its code sample. `ItemAction`'s own page also names `Tab` among its hosts and lists the `.Action` aliases, which it did not before.

  **The Tasty lint plugin moves to 1.1.0** so the new props lint clean. On 1.0.5 every one of them — `blockPadding`, `inlinePadding`, `blockMargin`, `inlineInset`, `blockBorder`, `blockScrollPadding` — was reported as an unknown style property, which would have made the migration path above unusable. This is dev tooling only and does not affect the published package.

## 0.178.0

### Minor Changes

- [#1397](https://github.com/cube-js/cube-ui-kit/pull/1397) [`6cfd9ceb`](https://github.com/cube-js/cube-ui-kit/commit/6cfd9ceb94ec15c90e8bcdcd0379c6f28efab96b) Thanks [@tenphi](https://github.com/tenphi)! - Add an `actions` prop to `Select`, `Picker` and `FilterPicker` for custom actions inside the trigger, rendered to the left of the built-in clear button and dropdown caret. Pressing one runs its handler without opening or closing the popover — including while the popover is open — so an action can do what the clear button cannot, such as restoring a default selection. Each component re-exports `ItemAction` as `.Action` (`Picker.Action`, `Select.Action`, `FilterPicker.Action`) so actions inherit the trigger's size and theme, and `Tab.Action` is exposed for the same reason on a tab's `actions` slot.

### Patch Changes

- [#1397](https://github.com/cube-js/cube-ui-kit/pull/1397) [`6cfd9ceb`](https://github.com/cube-js/cube-ui-kit/commit/6cfd9ceb94ec15c90e8bcdcd0379c6f28efab96b) Thanks [@tenphi](https://github.com/tenphi)! - Fix interactive controls inside a popover trigger losing their press. `DialogTrigger` only asked a caller's `shouldCloseOnInteractOutside` for presses landing outside every `[data-popover-trigger]`; a control INSIDE the trigger took the "our own trigger, so dismiss" branch without the predicate ever being consulted, and the overlay swallowed the press to close itself. `Select` had the same gap in its own `useOverlay` predicate. As a result the `Picker` and `FilterPicker` clear buttons did nothing when pressed while their list was open — the first press only closed the list — and the same would have applied to custom trigger `actions`.

## 0.177.0

### Minor Changes

- [#1394](https://github.com/cube-js/cube-ui-kit/pull/1394) [`0ef322d9`](https://github.com/cube-js/cube-ui-kit/commit/0ef322d99dec6317fa427b2bd5bb8ad769cf2449) Thanks [@tenphi](https://github.com/tenphi)! - New: `toLegacyColor()` — converts a color literal, most usefully the `oklch(...)` every color token resolves to, into a hex or `rgba()` string a third-party parser will actually accept.

  `resolveTokenValue()` hands back the token's computed value, and since Glaze that is always `oklch(...)`. A large class of consumers validates colors against "HEX, `rgb()`, or `hsl()`" and **silently drops** anything else: Stripe's Appearance API falls back to its own light theme, `d3-color` (so Vega) throws, mapbox-gl rejects even an `#rrggbbaa` tail. Nothing warns, and a round trip through the DOM does not normalize it — Chrome serializes `oklch` back as `oklch` — so until now each consumer wrote its own regex plus the polar→cartesian→OKHSL→sRGB math, and its own alpha handling.

  ```ts
  toLegacyColor(resolveTokenValue("#purple")); // '#6b53e4'
  toLegacyColor("oklch(0.55 0.21 285 / 0.4)"); // 'rgba(107, 83, 228, 0.4)'
  toLegacyColor("oklch(0.55 0.21 285 / 0.4)", { alpha: "hex" }); // '#6b53e466'
  ```

  An opaque color is always `#rrggbb`; `alpha` picks the translucent form, since the acceptable one differs per consumer (`'rgba'`, the default, is the widest; `'hex'` gives the `#rrggbbaa` Vega and CSS prefer and mapbox-gl drops). It accepts `null` so it composes with `resolveTokenValue()` without a null check, and reads `oklch()`, `okhsl()`, `okhst()`, `rgb()`, `hsl()`, hex (3/4/6/8 digits) and `transparent`, in either the slash or the legacy comma alpha syntax — including the components a hand-rolled regex misses: a negative hue, any angle unit, scientific notation, a `none` component. An out-of-gamut chroma is clipped to the gamut boundary. A value whose meaning only exists inside a CSS engine — `color-mix()`, relative syntax (`oklch(from …)`), a bare `var()` — returns `fallback ?? null` rather than passing through, because handing it back unchanged is precisely what makes a consumer drop the color.

  The color-literal grammar behind it is now shared with the color fields' own parser rather than duplicated, so `ColorInput` / `ColorPicker` additionally accept `none` components and `rad` / `grad` / `turn` hue units, and no longer read an angle where a plain number belongs.

### Patch Changes

- [#1395](https://github.com/cube-js/cube-ui-kit/pull/1395) [`a5c284b5`](https://github.com/cube-js/cube-ui-kit/commit/a5c284b582e61719139ffb9dc3f6b90cf2a0b4c4) Thanks [@tenphi](https://github.com/tenphi)! - Stop the published build from inlining `process.env.NODE_ENV`, which had left `isDevEnv()` returning `true` in every consumer and every environment. `platform: 'browser'` makes rolldown replace that read with the literal `NODE_ENV` of the machine that cut the release, so `dist` shipped `"development" !== 'test' && "development" !== 'production'` — a constant — and the `NODE_ENV=test` and `NODE_ENV=production` opt-outs the function documents were unreachable. `tsdown.config.ts` now defines the expression as itself, which wins over that injection and leaves the read in the output for the consumer's own bundler (webpack, Vite and Next all define it) or Node to resolve for the environment that is actually running.

  The visible symptom was `Layout`: it flags a collapse by measuring `offsetHeight === 0` from a `requestAnimationFrame` callback, and with `isDevEnv()` stuck at `true` any production `Layout` that ever measured zero — a hidden tab, a collapsed accordion, a container mid-animation, a `display: none` ancestor — swapped the app's subtree for a developer warning, with no way for a consumer to turn it off. The warning is now overlaid on the content instead of substituted for it, so `children` stay mounted and keep their state even when the diagnostic is shown and even when it is wrong; a zero-height measurement is not proof of a mistake, and unmounting on a wrong guess turns a diagnostic into an outage. This also unbreaks jsdom specs: jsdom reports `offsetHeight: 0` for everything, so every test rendering a `Layout` lost the component under test two frames after mount, and `NODE_ENV=test` now switches the warning off as intended rather than needing an `offsetHeight` stub in the test setup.

  `NODE_ENV` is read in exactly one place now, guarded so that a bundle which never substituted it cannot turn a bare `process` reference into a `ReferenceError`; when nothing can say what the environment is, diagnostics stay off, since one shown to an end user is worse than one missed by a developer. The `UIKIT_DEBUG` localStorage flag became an escape hatch in both directions — `"true"` forces ui-kit's diagnostics on anywhere, and `"false"` forces them off, so a consumer whose build reports `development` can silence them without waiting for a release. Diagnostics split by whether a test run should hear them: deprecation warnings still fire under `NODE_ENV=test`, while anything keyed off a measurement does not, because jsdom has no layout to measure.

## 0.176.0

### Minor Changes

- [#1393](https://github.com/cube-js/cube-ui-kit/pull/1393) [`ff42ae4e`](https://github.com/cube-js/cube-ui-kit/commit/ff42ae4edf47eb300275c8f983dd61d185e48044) Thanks [@tenphi](https://github.com/tenphi)! - Export `BoardDragActiveProvider`, so a `Board` implementation living outside this package can tell `Tabs` that a widget drag is in flight. `Tabs` reads that signal to spring-load a tab when a dragged widget hovers its header, and to keep panels mounted for the drag's duration so the tab a widget is being pulled out of cannot unmount mid-gesture; both came from a context private to this package, so an external board silently lost them. `Board` still provides it automatically — you only need the provider if your board is not this one.

### Patch Changes

- [#1391](https://github.com/cube-js/cube-ui-kit/pull/1391) [`4ed4bae4`](https://github.com/cube-js/cube-ui-kit/commit/4ed4bae4d88f946a0fbf1fb7200961912ff40bd0) Thanks [@tenphi](https://github.com/tenphi)! - Update Tasty to 3.7.0 (from 3.5.0). No changes were needed in the kit, and nothing it re-exports changed — Tasty's main entry has the same API surface it had in 3.5.0, so component behavior, styles output and typings are untouched. Both releases are SSR-facing, so what matters here is what they make available to apps built on the kit.

  **Next.js can move stable global CSS out of the streaming path (3.7.0).** A new `@tenphi/tasty/ssr/next-config` subpath exports `withTastyNext()`, which wraps a Next config and emits the eager configuration artifacts — built-in and custom `@property` rules, tokens and presets, `@font-face`, `@counter-style`, native CSS `@function` definitions, and `globalStyles` — into a single content-hashed stylesheet shared by every route, instead of repeating them in each route's streamed `<style>` tag. Route-dependent component rules and the `useGlobalStyles`/`useRawCSS`/`useKeyframes`/`useProperty`/`useFontFace`/`useCounterStyle`/`useFunction` hooks keep streaming per route, and configured keyframes stay lazy. The runtime has to be given the same config object, so keep it in a side-effect-free module and pass it to both `withTastyNext()` and `configure()`. Output defaults to `public/_tasty`, respects `basePath`, and is served immutable for a year on Next server deployments. Old hashes are deliberately not pruned, so a rolling deploy cannot break pages from the previous build. Page-relative resource URLs such as `url(../fonts/brand.woff2)` are rejected, since moving the CSS would change what they point at — use root-relative, absolute, or data URLs.

  **`tastyDebug` no longer throws without a DOM (3.7.0).** It reads the document, so on a server render, in a Node REPL, or under a test runner in the `node` environment there was nothing to read. Every method now returns its empty result (`''`, an empty `InspectResult`, a summary of zeroes, `metrics: null`) and explains itself once with a console warning, which `{ raw: true }` suppresses along with the rest of the logging. To inspect what a server render actually produced, read the `ServerStyleCollector` — `collector.getCSS()` and `collector.getRenderedClassNames()`.

  **Astro build-wide CSS extraction was reworked (3.6.0).** `css: { mode: 'extract' }` previously lifted only the largest common block whose position could be preserved on every page, leaving the rest inline. It now writes every artifact emitted by any styled page to one shared stylesheet and each page's strict set difference to a page stylesheet, linking shared first and page second. **That link order is the new cascade contract, and it does not preserve an inline order in which a page-only rule came before a shared rule** — author shared styles as defaults and page-only styles as overrides. Extraction also stopped being silently lossy about resource URLs: a page-relative or fragment-only URL now fails the build with a clear error, including inside `image-set()`, `image()`, `src()` and `@import`, and `build.assetsPrefix` is honoured with the same cross-origin reasoning Astro applies to its own stylesheets. Under a CSP nonce, only the external stylesheet links carry it now, because extraction mode no longer emits page-local inline style tags.

  Bundle: +0.11 kB on the full import and +0.16 kB on a `{ Button }`-only import, leaving 1.31 kB and 1.78 kB of headroom against their budgets.

## 0.175.1

### Patch Changes

- [#1388](https://github.com/cube-js/cube-ui-kit/pull/1388) [`cfe686de`](https://github.com/cube-js/cube-ui-kit/commit/cfe686deab305e15f3aa6dcb702c922169cff0c9) Thanks [@tenphi](https://github.com/tenphi)! - Stop `useAutoTooltip` from measuring label overflow inside its callback ref. React invokes callback refs during `commitAttachRef`, so reading `scrollWidth`/`clientWidth` there forced a style recalc and layout per element, mid-commit — every tooltip-bearing `Button`, `Item`, `TextItem`, `LayoutHeader` and `InlineInput` paying its own reflow. The measurement now runs in a microtask queued from the ref: it lands after React's whole commit and before paint, so every label reads once all of them have written and the reads collapse into a single style and layout flush. A microtask rather than the `ResizeObserver`'s first delivery, because observer callbacks are part of the rendering steps and a runner that is not producing frames can hold them past the point something asks whether the tooltip is active; the observer still covers every later resize.

- [#1386](https://github.com/cube-js/cube-ui-kit/pull/1386) [`179e7ee9`](https://github.com/cube-js/cube-ui-kit/commit/179e7ee90e37287502ead5a88cfa342c14721c42) Thanks [@tenphi](https://github.com/tenphi)! - Fix form-connected inputs running their field handlers twice: `useFieldProps` merged the field's own `onChange`/`onBlur` on top of the handlers the value mapper had already wired, and `mergeProps` chained the pairs. Every user change and every blur reached the form twice, so change- and blur-triggered validation started two runs and async validators (including ones that call an API) were invoked twice. Each now runs once; the input's own `onChange`/`onBlur` props still fire once, before the field's.

- [#1385](https://github.com/cube-js/cube-ui-kit/pull/1385) [`521cf1b4`](https://github.com/cube-js/cube-ui-kit/commit/521cf1b4e60e070358a88ab569449812bdcc53e2) Thanks [@tenphi](https://github.com/tenphi)! - Fix `Form` publishing stale validation results: changing a field's value (by typing, `setFieldValue()` or `setFieldsValue()`) now invalidates a validation that is still running for the previous value, so an async validator that settles late can no longer show an error, or a valid state, for a value the user has already replaced. The pending `validateField()` promise still settles for its caller.

- [#1388](https://github.com/cube-js/cube-ui-kit/pull/1388) [`cfe686de`](https://github.com/cube-js/cube-ui-kit/commit/cfe686deab305e15f3aa6dcb702c922169cff0c9) Thanks [@tenphi](https://github.com/tenphi)! - Mount `TooltipProvider`'s trigger in one commit. Its SSR guard was a `rendered` state flipped from an effect, so on the client it rendered its children bare, then swapped them into `TooltipTrigger` a commit later — remounting the trigger after everything watching the mount had already called it finished, and leaving anything holding that node with a detached one. `useIsSSR` answers on the first client render instead.

## 0.175.0

### Minor Changes

- [#1379](https://github.com/cube-js/cube-ui-kit/pull/1379) [`6e8f5806`](https://github.com/cube-js/cube-ui-kit/commit/6e8f580614f7c1dc4444f8f8562c6737658508b6) Thanks [@tenphi](https://github.com/tenphi)! - `Board`: resize grips now know which side of a nesting boundary they belong to.

  **The bug.** A `resizeGripPlacement="corner"` hit-zone was a 24px square pinned to the corner by its outer edge, so ~19px of it lay over the widget's own content while only the 5px half-dot was painted there. Where that content was a nested `Board`, the child in the bottom-right cell lost its own resize handle and could not be resized at all. Pulling on the thread found three more collisions in the same place: a container's edge grips were painted _under_ its children (`z-index: auto` against a child host's `1`) while its edge hit-zones sat 16px _over_ them at `z-index: 20`; a child's corner grip was drawn as a clipped fragment; and any last-column child's corner grip landed on the container's east edge grip.

  **The fix.** `resizeGripPlacement` is no longer defaulted to `'inside'` — left unset it resolves from the widget's content. A widget holding a nested `Board` gets the new `'outside'` placement, and every other widget gets `'inside'`. A nested board introduces itself to its host through `BoardHost`, so this needs no prop at any call site and follows the tree as boards are nested.

  An `'outside'` grip is a padded control in the grid gutter beyond the widget's edge — a pill along each edge, a dot where two gutters cross — and the control _is_ the hit-zone, one element, so the two can no longer drift apart the way the dot and the square did. A container's affordance therefore points outward and its children's inward, leaving the two levels no pixel in common: nothing to arbitrate, nothing clipped to stay out of the way.

  Grips also reveal one widget at a time now. The pointer is inside every ancestor at once, so a container stands down while the pointer is on one of its children.

  **Behaviour change.** A widget holding a nested `Board` that relied on the board-level default now draws its grips outside instead of inside. Pass `resizeGripPlacement` explicitly to keep the old geometry. An `'outside'` grip needs at least 8px of `margin` per axis to sit in; below that it keeps its size, overhangs the neighbours, and warns in development.

  Also in this release: `'corner'`'s hit-zone is held to the dot it stands for (half a grip inward, and outward only as far as half the gutter), edge axes under `'corner'` no longer inherit the corner offset, and where two hit-zones still overlap — an explicit placement on a container, or too thin a gutter — a press goes to the innermost handle under the pointer, with a development warning if that leaves the container unable to resize itself.

### Patch Changes

- [#1381](https://github.com/cube-js/cube-ui-kit/pull/1381) [`13a37e3d`](https://github.com/cube-js/cube-ui-kit/commit/13a37e3d173250325939a09b14c16f84351e2c7a) Thanks [@tenphi](https://github.com/tenphi)! - `LoadingAnimation` now picks up the page's current animation phase instead of starting from the first frame, so a loader that remounts — which is what happens when another level of a loading page adds a wrapper around it — no longer visibly snaps back to the start, and every loader on the page runs in step.

## 0.174.0

### Minor Changes

- [#1377](https://github.com/cube-js/cube-ui-kit/pull/1377) [`582c1e06`](https://github.com/cube-js/cube-ui-kit/commit/582c1e06046f29d34941cf340cc5f858b0d3a563) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** reworked the field label's necessity indicators. The required marker is now opt-in, `isOptional` is new, and the dead `necessityLabel` prop is gone.

  A `{ required: true }` validation rule used to put the asterisk on the label, because `useField` derived `isRequired` from the rules and merged it back into the input's props. That conflated two different statements: a rule says how the field _behaves_, while `isRequired` says what its label should _read_. So the two are now separate — the rule keeps driving validation and `aria-required` (it is what the field is, and screen readers should still hear it), and only an `isRequired` authored on the input, the `Form` or the legacy `<Field>` marks the label.

  ```jsx
  {
    /* Was marked, now isn't — still validated, still `aria-required` */
  }
  <TextInput name="email" label="Email" rules={[{ required: true }]} />;

  {
    /* Marked. `isRequired` adds the `required` rule for you, as before */
  }
  <TextInput name="email" label="Email" isRequired />;
  ```

  To keep the marker on a field that only has a rule, either add `isRequired` (the rule is not duplicated) or ask for the indicator directly with `necessityIndicator="icon"` — an explicit indicator is a request in its own right and still wins.

  New `isOptional` prop, on every input, the `Form` and `<Field>`: it marks the label with a quiet `(optional)` note, in the same slot the required marker uses. It is presentational only — it adds no rule and changes no validation — and it is ignored when the field is required, including required by a rule, so the label can never claim a field is optional when the form will reject it empty. The note is dimmed and unbolded against the label text, and it joins the field's accessible name, since nothing else tells a screen reader the field is optional.

  `necessityIndicator` now also accepts `null`, which suppresses the marker entirely — as does any value that is not `'icon'` or `'label'`, so a stray `necessityIndicator={false}` renders nothing rather than falling through to the text form. `'label'` renders `(required)` / `(optional)` as before; `(optional)` has no icon form, so it renders as text under either setting.

  Both text notes are now `t4` / `#dark-03` at weight 400 — the same secondary tier `description` and `message` already use, one step down from the label rather than the same size as it.

  **Also removed:** the `necessityLabel` prop, from `FieldBaseProps`, `FormBaseProps`, `Form`, `DialogForm` and `<Field>`. It never did anything — it was declared, forwarded, controllable in Storybook and documented as working, but nothing ever read it. (`Label` held a local variable of the same name for the computed `(required)` / `(optional)` string, which is what made the gap easy to miss.) Removing it changes no rendering, only the types. It is also not worth implementing: it is one string for two mutually exclusive states, and on `FormBaseProps` it would stamp the same literal onto required and optional fields alike. Those strings are owned by i18n now (`form.required` / `form.optional`), so rewording them belongs in a translation override. For custom content beside a label use `labelSuffix` or `extra`; for the marker's shape use `necessityIndicator`.

## 0.173.0

### Minor Changes

- [#1374](https://github.com/cube-js/cube-ui-kit/pull/1374) [`9adb076f`](https://github.com/cube-js/cube-ui-kit/commit/9adb076f00a75357b4e25c8e09e122d94eecd621) Thanks [@tenphi](https://github.com/tenphi)! - Update Tasty to 3.5.0 (from 3.3.1). No changes were needed in the kit; two things matter to apps built on it.

  **Injected CSS is garbage-collected again.** Once Tasty's render path became hook-free it stopped disposing the classes it injected, so their reference counts never fell back to zero and `gc()`, `cleanup()` and `tastyDebug.cleanup()` all read a non-zero count as "still in use". Nothing was ever evicted, and **a long-lived page accumulated injected rules for its entire lifetime** — the failure mode is a session that gets slower the longer it stays open, worst in a UI that mounts many short-lived styled subtrees (dialogs, popovers, table cells). What a style is worth keeping is now decided by the DOM: a sweep scans for the classes actually on the page, and only classes that are both absent from it and cold for longer than `gc.grace` (new, default 10s) beyond `gc.capacity` are deleted. Nothing is tracked per class while rendering, so collection costs nothing on the render path. `touch()` and the `StyleUsage` type are deprecated — both still exported, and `touch()`'s class-name argument is now ignored — and `tastyDebug` no longer reports `Unused: 0 classes` for a page holding hundreds of stale rules.

  **Local `@keyframes` are content-addressed and owned by the classes that use them.** A `@keyframes` block written inside a styles object is emitted as `fade-<hash of its steps>` rather than `fade`, resolved identically by the client, the SSR collector and the RSC pass, and folded into the chunk's cache key. Two components that each author `animation: fade 1s` over _different_ steps therefore get two rules and two classes instead of one definition silently winning — which previously also let the server and the client disagree about which class to use. **If your own CSS or a test refers to a local keyframes name literally, it no longer resolves**; `keyframes()`-registered global animations are unaffected and keep their authored names. `holdKeyframes()` and `ownKeyframes()` come with it, re-exported from `@cube-dev/ui-kit`.

  One 3.5.0 fix lands squarely on the kit as it now ships: since `Root` sets `batchInjection: true` and `Root`, `Portal` and `Overlay` each open a `TastyBatchProvider` window, a `tastyDebug` read taken inside one of those windows used to describe it as empty. Reads that reach into the registry rather than through an injector API now land the pending writes first, so debug output taken mid-commit is no longer blank.

  Also in: styling overhead drops (from 3.4.0) — LRU cache reads are 1.79x faster in their steady-state shape, and a repeat SSR render of one component is 1.8x faster end to end now that `tasty()` factories memoize their chunk cache keys. A custom property declared with a whitespace-only value (`--brand-color: ;`) is skipped rather than read as an empty value, so it no longer auto-registers an `@property` off the strength of its name. Bundle: +1.21 kB on both the full import and a `{ Button }`-only import — matching deltas, which is what a change inside Tasty's always-included core looks like. Both stay inside budget, though `All` is now down to 1.40 kB of headroom, most of which the kit's own recent growth spent rather than this bump.

## 0.172.0

### Minor Changes

- [#1372](https://github.com/cube-js/cube-ui-kit/pull/1372) [`7f1f7227`](https://github.com/cube-js/cube-ui-kit/commit/7f1f722749ac0cdc154d2c1abe70a6ee40c11022) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** reverted the `schema` term back to `scheme`, and renamed the `<html>` attribute to match. `schema` was the wrong word — the platform calls this a color _scheme_ (`prefers-color-scheme`, the `color-scheme` property, `<meta name="color-scheme">`), and in Cube's own vocabulary "schema" means the data model, so a `useSchema()` that returns `'light' | 'dark'` sits next to Cloud's `useSchema()` for SQL Runner as a pure homonym. This undoes the rename shipped in 0.170.0 ([#1362](https://github.com/cube-js/cube-ui-kit/pull/1362)) and fixes the older misspelling it was propagating.

  The API, back to `scheme`:

  - `renderColorTokens()` / `renderPaletteTokens()` / `RenderPaletteOptions`: the `schema` option is `scheme` again — `renderColorTokens({ scheme: 'dark' })`.
  - `<CubeLogo>` / `<CubeFullLogo>`: the `schema` prop is `scheme` again.
  - `useSchema()`, `resolveSchema()`, `subscribeSchema()` and `ColorSchema` — added in 0.170.0 — are now `useScheme()`, `resolveScheme()`, `subscribeScheme()` and `ColorScheme`. `useHighContrast()` and `resolveHighContrast()` are unchanged.
  - The probe's `tokenOptions.schema` is `tokenOptions.scheme` again, and the `pnpm probe` CLI flag `--schema` is `--scheme` (`--scheme hc` still means light + high contrast).

  The DOM opt-in, renamed for the first time:

  - `<html data-schema="dark">` is now `<html data-scheme="dark">`, and the tasty state is `@root(scheme=…)` — so `@dark` compiles to `:root[data-scheme="dark"]`. `data-contrast` is unchanged.

  No aliases, on either half. An alias for the attribute was measured and rejected: teaching the `@dark` state to accept both spellings takes a four-variant palette style map from 21 rules / 3.6 KB to 52 rules / 10.3 KB, because every arm has to be expanded against both attributes — a permanent 2.9× on the kit's most-used state to save a one-line edit. An app that wants a transition window can write both attributes itself; the kit reads only `data-scheme`.

  To migrate, rename the option, the prop, the four hooks and the attribute at your call sites. Apps that set the attribute from JS need the one write updated (`document.documentElement.setAttribute('data-scheme', …)`), and any hand-written CSS selecting `[data-schema]` needs the same rename.

## 0.171.0

### Minor Changes

- [#1370](https://github.com/cube-js/cube-ui-kit/pull/1370) [`154a701f`](https://github.com/cube-js/cube-ui-kit/commit/154a701fab94eb02b343dbd766ef91071dd38724) Thanks [@tenphi](https://github.com/tenphi)! - `<Board collisionMode="swap">` now **places** a widget arriving from another board instead of cancelling the transfer.

  `swap` used to treat a cross-board arrival as strict insertion: the anchor cell had to be empty, and releasing over an occupied one cancelled the whole transfer — both boards snapped back and `onWidgetTransfer` never fired. That made the mode's two halves unusable together, since a board that wanted in-board swapping had to give up cross-board drops (or pick `downscale` and give up the swap).

  A cross-board arrival now resolves the same way `downscale` does: it keeps its size where the drop cell allows, downscales into the room to its right and below where it does not, and holds the last cell it fitted in as the pointer sweeps across a destination widget — so releasing over an occupied cell commits what the preview was showing. Entering a board directly over an occupied cell places the widget in the nearest cell that fits. Destination widgets are still never exchanged, pushed, or reflowed to make space — only the arrival moves. In-board drops are unchanged and still swap.

  Also fixes a cross-board landing under any `collisionMode` where a refused placement committed the widget one row above the board (`y: -1`) instead of on it.

### Patch Changes

- [#1370](https://github.com/cube-js/cube-ui-kit/pull/1370) [`154a701f`](https://github.com/cube-js/cube-ui-kit/commit/154a701fab94eb02b343dbd766ef91071dd38724) Thanks [@tenphi](https://github.com/tenphi)! - `<Board collisionMode="downscale">` (and the cross-board half of `"swap"`) now shrinks a widget into free room on **either** side of a blocker, not just the left.

  `gridBounds` clamps a drag anchor to `cols - w`, which assumes the widget keeps the width it started with. So when the blocker sat to the left and the room to its right was narrower than the widget, every anchor a pointer could produce landed inside the blocker — the mode whose whole job is to shrink the widget into that room never got offered it, and the drop just reverted. Dropping into room on the _left_ always worked, because column 0 is reachable whatever the widget's width.

  A blocked drop whose anchor is **pinned against the grid edge** now also considers the cells beyond it that the clamp hid, taking the largest fit among them. An anchor short of the limit is the pointer's own choice — every cell between it and the limit was available to aim at — so a blocked drop there still reverts, and every drop that resolved before resolves to exactly the same cell. The row axis clamps the same way, so boards with a finite `maxRows` get the same fix below a blocker.

## 0.170.0

### Minor Changes

- [#1362](https://github.com/cube-js/cube-ui-kit/pull/1362) [`cc139397`](https://github.com/cube-js/cube-ui-kit/commit/cc1393979779b8f8d776d83e97b02e7805cd3f7a) Thanks [@tenphi](https://github.com/tenphi)! - Added `useSchema()` and `useHighContrast()` — the JS answer to the `@dark` and `@hc` states, for the two places a state map cannot reach: surfaces that take values rather than CSS (a Vega spec, a CodeMirror/Monaco theme, an iframe) and controls whose value _is_ the ambient condition. Both follow the `<html data-schema>` / `<html data-contrast>` opt-in first and `prefers-color-scheme` / `prefers-contrast` second, exactly as the states do, and re-render on a change. `resolveSchema()`, `resolveHighContrast()` and `subscribeSchema()` cover the same ground outside React. Styling still belongs in a state map.

- [#1362](https://github.com/cube-js/cube-ui-kit/pull/1362) [`cc139397`](https://github.com/cube-js/cube-ui-kit/commit/cc1393979779b8f8d776d83e97b02e7805cd3f7a) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** renamed the `scheme` term to `schema` across the API, so one word names the concept the `data-schema` attribute and the `@root(schema=…)` state already use.

  - `renderColorTokens()` / `renderPaletteTokens()` / `RenderPaletteOptions`: the `scheme` option is now `schema` — `renderColorTokens({ schema: 'dark' })`.
  - `<CubeLogo>` / `<CubeFullLogo>`: the `scheme` prop is now `schema`.
  - The probe's `tokenOptions.scheme` is now `tokenOptions.schema`, and the `pnpm probe` CLI flag `--scheme` is now `--schema` (`--schema hc` still means light + high contrast).

  No aliases: update the call sites.

### Patch Changes

- [#1364](https://github.com/cube-js/cube-ui-kit/pull/1364) [`9cf2d8d7`](https://github.com/cube-js/cube-ui-kit/commit/9cf2d8d794c35da9a0f169bbab362045eba86a6a) Thanks [@tenphi](https://github.com/tenphi)! - **`Board`: pressing an interactive control inside a widget now always drops the selection.** `selectionCancel` promises that a press on an interactive descendant drops the selection, but the reset used to ride on the widget host's bubble-phase `onPointerDown` — so it only happened for presses that actually reached the host. A control that calls `stopPropagation()` first (React Aria's `usePress` does by default, and charting libraries do it on the native event) or one that renders in a portal never got there, which is why a widget's gear button dropped the selection while the chart's own toolbar button silently left it standing. The reset now runs in the capture phase, both through React (so a portal declared inside the widget is still covered) and as a native listener on the host node itself (so a descendant that stops the native event cannot pre-empt it). Nothing is stopped or prevented in either handler, so every control keeps its press, its focus and its default behaviour. A press on content a widget portaled outside the board also no longer starts a marquee behind the overlay.

## 0.169.1

### Patch Changes

- [#1360](https://github.com/cube-js/cube-ui-kit/pull/1360) [`167ef87d`](https://github.com/cube-js/cube-ui-kit/commit/167ef87d5373ba61e30c46baee4280b7acfa1481) Thanks [@tenphi](https://github.com/tenphi)! - Fix `inputProps` on `TextInput`, `TextArea`, `PasswordInput`, `SearchInput`, `NumberInput` and `CommandTextArea`. Each of these passes its own React Aria props down under the same `inputProps` name as the caller's, and one side was overwriting the other wholesale: `TextInput`, `TextArea`, `NumberInput` and `CommandTextArea` dropped the caller's `inputProps` entirely, while `PasswordInput` and `SearchInput` did the opposite and replaced the hook's value tracking, ids and ARIA attributes with it. The two are now merged, so a key you set wins and event handlers are chained rather than replaced.

## 0.169.0

### Minor Changes

- [#1357](https://github.com/cube-js/cube-ui-kit/pull/1357) [`b9b4cf92`](https://github.com/cube-js/cube-ui-kit/commit/b9b4cf92411bce210ff3b4142e43bdee758a8abe) Thanks [@tenphi](https://github.com/tenphi)! - Add a proper `autoComplete` prop to the text-input family. `TextInput`, `TextArea`, `PasswordInput`, `SearchInput`, `NumberInput`, `CommandTextArea` and `TextInputMapper` (through `keyProps` / `valueProps`) now accept `autoComplete` in the standard React casing, and `InlineInput` gained the prop as well. The lowercase `autocomplete` prop still works as a deprecated alias; `autoComplete` wins when both are set.

  Previously the camelCase prop — the one React Aria's own types advertise — was silently dropped, and the attribute was written unconditionally after `inputProps` was merged, so it also overwrote an `autoComplete` coming from `inputProps` or from a React Aria hook with `undefined`. As a result `NumberInput` now renders the `autocomplete="off"` that `useNumberField` asks for.

### Patch Changes

- [#1354](https://github.com/cube-js/cube-ui-kit/pull/1354) [`b6d51af1`](https://github.com/cube-js/cube-ui-kit/commit/b6d51af1cb8fa806eaeb17d4012ca068c34823f4) Thanks [@tenphi](https://github.com/tenphi)! - Import defining files directly instead of through barrels along the `Root` → `AlertDialog` → `Dialog` chain, and replace every `from '…/icons'` barrel import inside the library with a direct icon import. Nothing about the public API changes — the barrels still re-export everything — but the module graph gets narrower: pulling in `Root` no longer transitively drags in `Menu`, `CommandMenu`, `Form` and all 133 icon components, which is both better for a consumer's tree-shaking and what lets Chromatic's TurboSnap scope a build to the stories a change actually affects.

- [#1354](https://github.com/cube-js/cube-ui-kit/pull/1354) [`b6d51af1`](https://github.com/cube-js/cube-ui-kit/commit/b6d51af1cb8fa806eaeb17d4012ca068c34823f4) Thanks [@tenphi](https://github.com/tenphi)! - Field labels show their necessity indicator again, and a required `ComboBox` says so to assistive technology. `Label` only appended the `*` / `(required)` / `(optional)` marker when its child was plain text, and `FieldWrapper` — which every labelled input goes through — always hands it an element tree, so `isRequired` and `necessityIndicator` reached the label and rendered nothing. The marker now comes from a shared `NecessityIndicatorMark`, which `FieldWrapper` places against the label text rather than after the full-width row. Separately, `ComboBox` builds its own trigger instead of going through a react-aria field hook and never forwarded `isRequired` to it, so a required combobox rendered markup byte-identical to an optional one — no `aria-required`, nothing for a screen reader to announce. Ten other components still have that second gap (`Select`, `Picker`, `FilterPicker`, `ListBox`, `FilterListBox`, `Switch`, `Slider`, `ColorInput`, `SearchComboBox`, `FileInput`); they are unchanged here.

- [#1359](https://github.com/cube-js/cube-ui-kit/pull/1359) [`1cf5c9f6`](https://github.com/cube-js/cube-ui-kit/commit/1cf5c9f6e66a06818e1fb3af723bfa9553b1d18d) Thanks [@tenphi](https://github.com/tenphi)! - `DialogTrigger`: make `shouldCloseOnInteractOutside` actually reach the popover.

  The prop was inert for a popover type Dialog. `PopoverTrigger` wraps the caller's predicate in its own resolver, and that resolver consulted the predicate last — after the automatic behaviours. Every `Button` and `ItemButton` carries `data-popover-dismiss`, so the auto-dismiss branch matched first, scheduled the close and returned, and the predicate was never called. A caller could not keep a popover open for a chosen element: it closed on every outside interaction regardless of what the predicate would have said.

  The predicate is now asked first, so an explicit "keep me open for this element" wins over the automatic dismiss. Returning `false` still lets the click through to the control that was pressed (the resolver only reports "close" when the popover really should close, which is what stops React Aria from swallowing the click), so a guarded button both keeps the popover open and runs its own `onPress`.

  One thing to know when writing the predicate: React Aria passes the element the pointer landed on, which for a `Button` is the label inside it rather than the `<button>` itself. Guard with `contains()`, not an identity check — `(el) => !myRef.current?.UNSAFE_getDOMNode()?.contains(el)`.

  Nothing changes for callers that never passed the prop: without a predicate the resolver behaves exactly as before.

## 0.168.1

### Patch Changes

- [#1355](https://github.com/cube-js/cube-ui-kit/pull/1355) [`207828aa`](https://github.com/cube-js/cube-ui-kit/commit/207828aa0cb4b5dd3c9d33f4ccf6a76027f12ed3) Thanks [@tenphi](https://github.com/tenphi)! - `Board`: document that it measures itself, and pin the no-paint-before-measurement guarantee with a test.

  Two behaviours were already true and nowhere written down, which is enough to make a consumer rebuild both: a board observes its own container and derives the column width from it, and it renders **no widgets at all** until it has a width. The second is what makes the first look unreliable — at width 0 a column works out negative, so a board that painted then would flash every widget at a nonsense size, and a consumer who saw that would reasonably conclude the board cannot size itself.

  The result is a recognisable workaround: measure the box yourself, feed it back in as `width`, and gate your own render on `measured > 0` — a `ResizeObserver` and an extra DOM node reimplementing what the board already does, plus a guaranteed empty first frame from the redundant gate.

  No behaviour change. A new **Sizing** section says what `width` is actually for (SSR, tests, forced-size exports — not everyday use), and a browser test now fails if the gate is removed. It has to be a browser test: jsdom reports every box as 0, so the situation under test cannot arise there.

## 0.168.0

### Minor Changes

- [#1344](https://github.com/cube-js/cube-ui-kit/pull/1344) [`7f786591`](https://github.com/cube-js/cube-ui-kit/commit/7f7865910ae4f9858d5052cd1452cb457530ce92) Thanks [@tenphi](https://github.com/tenphi)! - Collapse the kit's stylesheet writes into one style invalidation per commit.

  Every `insertRule()` on a live stylesheet invalidates style for that sheet's scope. Kit components inject during React's render phase, so when anything else reads layout in the same pass — a tooltip positioning itself, `TextArea` autosizing, a virtualized table measuring rows — the two interleave and the browser is forced to recalculate style between every injection.

  `<Root>` now enables tasty's `batchInjection` and opens a batch window for its own commits. A commit that mounts a portal does not re-render `<Root>`, so windows are opened per portal boundary too: `<Portal>` (tooltips) and `<Overlay>` (popovers, modals and trays — the `Dialog` and `Menu` surfaces). Those are the commits where injection and measurement interleave worst, because react-aria positions the overlay from a layout effect in the same commit that mounts it.

  Writes are queued and applied together, and the flush happens in `useInsertionEffect` — before any `useLayoutEffect` — so nothing can measure an element whose rules have not landed yet. Any commit without a window in it writes straight through exactly as before.

  No API change: no new props, no new setup. SSR is unaffected — styles are collected as text there and the provider is inert without a `document`.

## 0.167.0

### Minor Changes

- [#1350](https://github.com/cube-js/cube-ui-kit/pull/1350) [`ee97f365`](https://github.com/cube-js/cube-ui-kit/commit/ee97f3651bca7c1fd9bcf8201eb2a236a885b6f2) Thanks [@tenphi](https://github.com/tenphi)! - `Board`: corner-anchored widget chrome, app-defined widget modifiers, a reason on `onLayoutChange`, and a real `dragCancel` default.

  - **`dragCancel` now defaults to `BOARD_SELECTION_CANCEL`** instead of no cancel at all. A control inside a widget has to keep its own press whether or not the board happens to support selection — previously that only worked on a _selectable_ board, where `selectionCancel` incidentally doubled as the drag guard, so every other board had to hand-write a selector or a pointer-down on a child's button would drag the widget instead. Pass your own selector to narrow or widen it, or `''` for the old behaviour.
  - **`cornerChrome`** (with **`cornerChromePlacement`**, default `'ne'`) puts a control on a widget's corner, centred on it. It renders in the same layer as the corner resize grips, which is the layer that escapes the widget's own `overflow: hidden` — chrome hung off the corner from inside a widget is cropped in half by that clip, or by an ancestor's scroll container when the widget sits in the first row. Being outside the widget host, it is also outside the drag gesture, so pressing it can never start a drag and it needs no `dragCancel` entry.
  - **`mods`** on `Board.Widget` (and board-wide via `widgetProps`) merges app-defined modifiers into the ones the board sets, so a `styles` map can match on app state (`mods={{ editing: true }}` with `styles={{ shadow: { editing: '…' } }}`) instead of the app swapping whole style objects per state. Board's own modifiers are applied last, so a custom one can never shadow `selected`, `drag` and the rest, which the board's styling and its accessibility wiring both depend on.
  - **`onLayoutChange` now reports why the layout changed** — `'drag'`, `'resize'`, `'transfer'`, or `'normalize'` for the commits no gesture caused (a reflow for a changed column count, an `isAutoHeight` widget growing). An app that persisted every commit had no way to tell a user's edit from the board fitting itself to a constraint that moved, so it wrote the reflow back as an edit and marked a document dirty nobody touched. The argument is additive: existing one-parameter handlers keep working.

  The docs also now explain that widget style maps are **merged**: a map with no `''` entry extends the defaults, while one that sets `''` replaces them and needs `'@inherit'` to keep any. Reaching for `'': false` to switch a single state off is the easy mistake — it silently takes `selected`, `pre-selected` and the drag lift with it.

- [#1351](https://github.com/cube-js/cube-ui-kit/pull/1351) [`2caf1072`](https://github.com/cube-js/cube-ui-kit/commit/2caf1072c29e90098ff387d42329ecf3bed6fdce) Thanks [@tenphi](https://github.com/tenphi)! - New: `resolveTokenValue()`, `resolveTokenValues()` and `resolvePresetValues()`, plus the `useTokenValue()` / `useTokenValues()` / `usePresetValues()` hooks — a supported way to ask the kit for a design token's _resolved_ value, for consumers rendering into a surface our stylesheets do not reach: a third-party iframe (Stripe Elements), a CodeMirror or Monaco theme, a chart spec. Those take colors, lengths and font descriptors as values, and `var(--purple-color)` means nothing to them.

  Reading tokens off `getComputedStyle()` by hand fails silently. `Root` declares the token block on `<body>`, so `<html>`, a detached node, and a tree that has not mounted `Root` yet are all outside it — and a token read from outside does not come back empty, it comes back as tasty's registered `@property` default. Some of those are obvious duds (`rgba(0, 0, 0, 0)`, `0px`), but many are ordinary-looking values that are merely wrong: `--gap` reads `4px` rather than the kit's `8px`, `--transition` reads `80ms`, `--radius` reads `6px`. So the helpers do not inspect the value. They read `$tokens-applied`, a new marker the token block declares alongside the tokens, and use it to answer the only question that settles the matter — are the kit's tokens in effect on this element? Off that surface every read returns `null` (or an explicit `fallback`) and warns once in development; on it, the computed value is the truth, so a token that genuinely is `transparent` or `0px` — `#clear`, `#scrollbar-outline`, `$h2-letter-spacing` — comes through intact. The hooks re-resolve when the palette is re-seeded or the scheme / contrast tier flips, and match the server's markup while hydrating.

  All six take `{ element, fallback }` — pass `element` to resolve against a local override (a subtree with its own `tokens` prop, or one under a differing `data-schema`) instead of the document.

- [#1345](https://github.com/cube-js/cube-ui-kit/pull/1345) [`8fdee382`](https://github.com/cube-js/cube-ui-kit/commit/8fdee38230d0aee519df7db8c6edd5a6951910b7) Thanks [@tenphi](https://github.com/tenphi)! - Update Tasty to 3.3.1 (from 3.1.0). Three things come with it.

  **Color tokens no longer emit companion channel variables, and `colorSpace` is deprecated.** A `#name` token used to declare `--name-color` plus a decomposed companion — `--name-color-rgb` here, since the kit configured `colorSpace: 'rgb'` — and only the companion is gone: `--name-color` is emitted exactly as authored. Opacity has used CSS relative color syntax since 3.1.0, so nothing inside Tasty needed the channels any more. **If your own CSS reads a companion — `rgb(var(--primary-color-rgb) / .2)` and the like — it silently stops resolving.** Rewrite it against the token itself: `oklch(from var(--primary-color) l c h / .2)`, which works on any color, including the ones no build-time conversion could evaluate. `configure({ colorSpace })` now warns in development and does nothing; the kit no longer sets it. One more consequence worth planning for: a token is emitted in the space it was authored in, so `getComputedStyle(el).backgroundColor` now returns `oklch(…)` / `oklab(…)` where it used to return `rgb(…)`. The color is the same, but any test or code that parses those strings by hand has to stop assuming sRGB syntax.

  **The inherited color is now readable as a color, through `$current-color`.** `#current` keeps emitting the `currentcolor` keyword, so it still resolves against the element that reads it — which is what lets a ramp express its disabled state once, in `color`, and have everything painted from `#current` below it fade along. Beside that, every `color` style now publishes `--current-color`, registered with `initial-value: currentcolor`, for the cases the keyword cannot serve: hand-authored CSS, or anywhere the inherited color is needed as a _color_. Read it as `$current-color`. A value that already reads the color it inherits — `#current`, a `#current` fade — is deliberately not published into it, since resolving it again one level down would fade it twice.

  **Opt-in batched style injection** (from 3.2.0): `configure({ batchInjection: true })` plus a `<TastyBatchProvider>` queue a commit's stylesheet writes into one FIFO and apply them together, so the document is style-invalidated once per flush instead of once per component — which matters in a tree that measures layout during render (popovers, autosizing inputs, virtualized lists). The provider flushes in `useInsertionEffect`, before any layout effect, so a queued write can never be observed by a measurement. `flushStyles()`, `hasPendingStyleWrites()` and `resetStyleBatch()` come with it, and all of it is re-exported from `@cube-dev/ui-kit`. Batching stays off unless an app turns it on.

### Patch Changes

- [#1345](https://github.com/cube-js/cube-ui-kit/pull/1345) [`8fdee382`](https://github.com/cube-js/cube-ui-kit/commit/8fdee38230d0aee519df7db8c6edd5a6951910b7) Thanks [@tenphi](https://github.com/tenphi)! - `no-redundant-default-prop` now knows three defaults it used to miss: `ItemTable`'s `size` and `summary`, and `Pagination`'s `summary`. The registry it checks against is parsed line by line out of `*.docs.mdx`, so a documented default whose `(default: …)` annotation had been hard-wrapped onto the next line was invisible to the parser. Unwrapping the documentation surfaced them, and the generator proved each value against the component it belongs to.

- [#1352](https://github.com/cube-js/cube-ui-kit/pull/1352) [`40261f63`](https://github.com/cube-js/cube-ui-kit/commit/40261f631ff684c624f78f4132ab63338da211c7) Thanks [@tenphi](https://github.com/tenphi)! - `useContextMenu` and `useAnchoredMenu` now re-read `defaultMenuProps` on every render instead of snapshotting them when the menu opens. A menu whose content lives in those defaults — the row context menu in `Tree` and the tab context menu in `Tabs` both do — stayed frozen while open, so items appearing, disappearing or flipping `isDisabled` were invisible until it was closed and reopened. Runtime props passed to `open()`/`update()` still take precedence and are unaffected.

## 0.166.0

### Minor Changes

- [#1348](https://github.com/cube-js/cube-ui-kit/pull/1348) [`e0ccb9b0`](https://github.com/cube-js/cube-ui-kit/commit/e0ccb9b022269e45a9c35ebd97c66c7dd7e3c416) Thanks [@tenphi](https://github.com/tenphi)! - `Board`: a fixed `cols × rows` matrix, two exported placement helpers, and a hover-ring opt-out.

  - **`rows`** renders exactly that many rows whatever the content needs — a matrix rather than a grid that hugs its widgets — and implies a `maxRows` of the same value, so `gridBounds` keeps every drag and resize inside it without a per-widget `maxH`.
  - **`rowHeight="stretch"`** divides the board's own measured height into those rows. Together the two express "a grid of a declared size that fills the box it is given": the board takes its parent's height and each cell an equal share, so resizing the container resizes the cells instead of adding or removing them. It engages only with `rows` set and a parent that has a height of its own; otherwise the board keeps its ordinary content-hugging behaviour at the default row height. Previously an app wanting this had to measure the box itself, divide by the row count, and feed the result back in as `rowHeight` — which meant rendering nothing until the first measurement landed.
  - **`placeInFreeSlot(others, item, cols, maxRows?)`** and **`distributeEvenly(layout, { cols, rows })`** are now exported. The first is the rule the board already applies when a dragged widget cannot stay where it was dropped; exporting it means a widget an app adds programmatically lands where a drag would have put it, instead of wherever the app's own re-implementation of the scan decided. The second tiles items evenly across both axes while keeping the row structure the layout already has, and is the one operation that deliberately grows items — which is why it is a call the app makes rather than a mode the board is in.
  - **`hoverRing`** (on `Board.Widget`, or for the whole board via `widgetProps`) turns off the resting ring a widget shows on hover. It is the affordance that says a widget can be picked up, and on scenery — a chromeless layout container, a spacer — it advertises an interaction the widget does not really offer. Turning it off used to mean overriding `styles.shadow`, which replaces the whole modifier map, so the `selected` ring and the drag lift had to be re-authored by hand just to drop the hover state.

### Patch Changes

- [#1346](https://github.com/cube-js/cube-ui-kit/pull/1346) [`3e5e3fee`](https://github.com/cube-js/cube-ui-kit/commit/3e5e3fee2e02a47519a22db35ecad2cf3c74988b) Thanks [@tenphi](https://github.com/tenphi)! - Tooltip: force wrapping of unbreakable content (URLs, tokens, identifiers) so it no longer overflows the tooltip.

## 0.165.0

### Minor Changes

- [#1338](https://github.com/cube-js/cube-ui-kit/pull/1338) [`4ffa6e03`](https://github.com/cube-js/cube-ui-kit/commit/4ffa6e03dc359d4226b2df4002f38a5811d42fdc) Thanks [@tenphi](https://github.com/tenphi)! - Add accessible nested tree rows, expansion state, hierarchy-aware operations, cascading ItemTable selection, grouped DataTable headers for pivoted results, and intrinsic table sizing with `isAutoHeight`.

### Patch Changes

- [#1343](https://github.com/cube-js/cube-ui-kit/pull/1343) [`947bd472`](https://github.com/cube-js/cube-ui-kit/commit/947bd472dc7de93265282eedd950c58c8c4ed386) Thanks [@tenphi](https://github.com/tenphi)! - Make Board's `collisionMode="swap"` source-aware: cross-board drops now insert only at an empty anchor, downscale without moving destination widgets, and cancel invalid transfers.

- [#1341](https://github.com/cube-js/cube-ui-kit/pull/1341) [`7a4b6778`](https://github.com/cube-js/cube-ui-kit/commit/7a4b6778bbc859f04394d7732362413a5436e6c5) Thanks [@tenphi](https://github.com/tenphi)! - Update Tasty to 3.1.0. Colour-token opacity is now applied with CSS relative colour syntax instead of the token's channel components, so every `#token.N` value — `#surface-text.04`, `#purple.10` and the rest — emits `oklch(from var(--surface-text-color) l c h / .04)`. The colours are unchanged, `#current.N` still composes with the alpha it inherits, and the `--*-color-rgb` companion variables are untouched, so raw CSS that reads them directly (`rgb(var(--primary-color-rgb) / .2)` in `GlobalStyles`) keeps working. Tasty also now treats `light-dark()` and `contrast-color()` as colours, alongside `color-mix()` and `color()`.

- [#1337](https://github.com/cube-js/cube-ui-kit/pull/1337) [`4594454b`](https://github.com/cube-js/cube-ui-kit/commit/4594454b8df49978de6a33f489e2871dfbdd5303) Thanks [@tenphi](https://github.com/tenphi)! - `TextArea` / `CommandTextArea`: `autoSize` no longer disturbs the page while typing, and a single line is one row again.

  - **The height is now measured off-screen instead of on the live textarea.** Measuring used to set `height: auto` on the real element, force a layout, then restore it — twice per keystroke. Any ancestor sharing the column re-laid out mid-keystroke, so in a chat layout the transcript's scroll viewport grew by the collapsed rows and its scroll offset moved; the browser's scroll anchoring undid that imperfectly, which reads as the whole conversation bouncing a pixel in the rhythm of typing. A textarea already grown past its `rows` minimum — the everyday state of a chat prompt — lost 40px of scroll offset per keystroke with anchoring out of the way.
  - **Row counting is fixed.** `height: auto` sizes a textarea from its `rows` attribute and the font's own metrics, and that height was being divided by CSS `line-height` to get a row count. Where the line height is tighter than the font's natural line box, one line of text counted as two rows, so an `autoSize` textarea with `rows={1}` rendered a row taller than its content. Row counting now rounds a measured content height that carries no such floor, which also stops a fractional line height (a zoomed page, a percentage preset) from adding a phantom row.

## 0.164.0

### Minor Changes

- [#1314](https://github.com/cube-js/cube-ui-kit/pull/1314) [`781973c9`](https://github.com/cube-js/cube-ui-kit/commit/781973c99eaf5c4598d77bfccefbc4f7db52674c) Thanks [@tenphi](https://github.com/tenphi)! - A `baseColor` now contributes its **saturation** as well as its hue, and `baseSaturation` follows the accent's chroma however that chroma was expressed.

  `baseColor` previously contributed hue only, which left a hole: picking a base color set which way the greys leaned but not how far, so the chrome's chroma still came from the accent seed and had nothing to do with the color chosen. Its **tone** is still discarded — the chrome's own lightness ladder is the design.

  ```ts
  setPaletteConfig({ baseColor: "#6e7076" }); // near-grey in, near-grey chrome out
  setPaletteConfig({ baseColor: "#FFD400" }); // saturation 100 in, clipped to 50
  ```

  The derived saturation is **clipped to `MAX_BASE_SATURATION`** (`50`, newly exported). Naming a base color says "the chrome _is_ this color", so it lands near it rather than at the 12% share `baseSaturation` otherwise inherits — but a fully saturated chrome stops being chrome, and the base colors converge above `25` anyway, so the clip costs nothing that was still moving.

  `baseSaturation`'s default also changes shape. Unset, it takes `0.12` of whatever the **accent zone** carries — the `saturation` seed, or an `accentColor`'s own chroma when one is set:

  ```
  input.baseSaturation
    ?? (baseColor  ? min(baseColor.saturation, 50)
                   : (accentColor?.saturation ?? saturation) * 0.12)
  ```

  Reading the accent color there is the one place a brand color reaches the base zone, and it has to: without it, a near-grey brand left the chrome carrying 12% of a saturation nobody asked for. Nothing here touches the palette-level `saturation`, so the status themes still inherit exactly what they did and the guarantee that a brand color cannot re-chromatise them is intact.

  The shipped palette is unchanged: with no color seed the expression is `saturation × 0.12` as before, and the snapshot is byte-identical.

- [#1333](https://github.com/cube-js/cube-ui-kit/pull/1333) [`cd07258c`](https://github.com/cube-js/cube-ui-kit/commit/cd07258cf9be82dc5139ff8664c69416a733540d) Thanks [@tenphi](https://github.com/tenphi)! - `Board`: scoped drag grid lines, a corner resize-grip placement, and collision modes for the free grid.

  - **`showGridLines="drag"` now scopes the grid to the board taking part in the gesture** — the board owning the drag (its source, or whichever board the widget is currently over) or resizing one of its own widgets. Previously any drag lit up every board sharing a `Board.Provider`, including boards the widget could not land in. The old behaviour is still available, now opt-in, as `showGridLines="any-drag"`, which advertises every board as somewhere to land.
  - **`resizeGripPlacement`** (`'inside' | 'corner'`, default `'inside'`) on `Board` and `Board.Widget` positions the corner resize grips. `'corner'` centres each grip on the widget's corner — drawn outside the widget box, which clips its own content — so it lines up with a control centred on the opposite corner. The grip's hit-zone moves out with it, so the half that overhangs is grabbable and hovering it keeps the grip revealed. Edge grips are unaffected.
  - **`collisionMode`** (`'revert' | 'downscale' | 'swap'`, default `'revert'`) on `Board` resolves a drop the grid would otherwise refuse, where a collision blocks a move (`compact="free"`, or `preventCollision`). `'downscale'` shrinks the widget into the free space at the drop cell; `'swap'` trades places with one widget — the one the drop covers most, which takes the cell the drag began at — each keeping as much of its own size as fits, and falls back to `'downscale'` then `'revert'`. It never displaces more than that one widget, a drop straddling two widgets trades with one rather than refusing, and dragging back retraces the original arrangement. No mode ever grows a widget, and arrow keys honour the mode without ever resizing anything.

- [#1314](https://github.com/cube-js/cube-ui-kit/pull/1314) [`781973c9`](https://github.com/cube-js/cube-ui-kit/commit/781973c99eaf5c4598d77bfccefbc4f7db52674c) Thanks [@tenphi](https://github.com/tenphi)! - `ColorSwatch` is a component of its own, with sizes and automatic fitting.

  It was already exported — as an implementation detail of the color fields, with no size of its own and no docs. It now lives in `src/components/fields/ColorSwatch/`, ships stories and documentation, and takes a `size`:

  ```jsx
  <ColorSwatch color="#7a4dbf" />              // tracks the control around it
  <ColorSwatch color="#7a4dbf" size="large" /> // 28px
  ```

  - **`size`** — `small` / `medium` / `large` = `20px` / `24px` / `28px`.
  - **Left unset, the swatch sizes itself to its host.** `Item`, `Button` and the text inputs publish their height as the `$size` custom property, so a swatch in an `icon`, `rightIcon`, `prefix` or `suffix` slot lands `8px` inside it — `20px` in a `small` control, `24px` in a `medium` one, `32px` in a `large` one — with nothing passed between the two. Outside a control it falls back to `medium`.

  Nothing the kit renders changes size. `ColorInput` and `ColorPicker` keep the fixed `20px` swatch they have always drawn, at every field size: it reads as a value the field is showing rather than as part of the control, and a text input hangs its prefix off the border with no padding of its own, so a tracking swatch in a large field would sit against the edge. Automatic fitting is for a swatch you place yourself, where the host has the padding that makes it work.

  The import path `@cube-dev/ui-kit` is unchanged.

- [#1335](https://github.com/cube-js/cube-ui-kit/pull/1335) [`f777bbb3`](https://github.com/cube-js/cube-ui-kit/commit/f777bbb3c809484932b8cd6c2b9c15857e7ba7a8) Thanks [@solarrust](https://github.com/solarrust)! - `PrismCode` and `CopySnippet` take an `isWrapped` prop that soft-wraps long content instead of scrolling it sideways.

  By default both components keep each line on one line and scroll horizontally, which buries long error messages and logs off to the right. `isWrapped` lays the content out on multiple lines instead: unbreakable runs like URLs, tokens and identifiers break too (`overflow-wrap: anywhere`), not just spaces. On `CopySnippet` the block additionally grows vertically to fit — so even a single very long line is fully readable rather than clamped to the collapsed height — and the prop is forwarded to the inner `PrismCode`, which owns the wrapping itself.

  ```jsx
  <PrismCode code={longErrorMessage} language="bash" isWrapped />
  <CopySnippet code={longErrorMessage} language="bash" isWrapped />
  ```

  On `CopySnippet` it is a different axis from `nowrap` — `nowrap` collapses real newlines into one scrolling line, `isWrapped` breaks long lines — and `nowrap` wins when both are set. The copy button and syntax highlighting are unchanged.

- [#1332](https://github.com/cube-js/cube-ui-kit/pull/1332) [`ac2ec331`](https://github.com/cube-js/cube-ui-kit/commit/ac2ec331a5d5b5d6b7af4849b0870b41f6637324) Thanks [@tenphi](https://github.com/tenphi)! - `current` moves from the `type` axis to the `theme` axis on `Button`, `Item` (and `ItemButton`), `Item.Action` and `ItemBadge`. It was never a shape: it names where the colors come from — the inherited `currentcolor` rather than a brand ramp — which is the question `theme` answers. As a type it occupied the slot that decides emphasis, so picking `current` meant giving up the choice between a filled button, an outlined one and a bare label.

  On the `theme` axis it composes instead, and every type now has a `current` flavour:

  - `item` — the old `Item` shape: no border, nothing painted at rest, the fill stepping in on hover, pressed and selected.
  - `clear` — the same ramp plus the focus ring a standalone control needs. The default for `Item.Action` and `ItemBadge`.
  - `outline` — the old `Button` shape: a resting `#current.03` chip inside a `#current.08` border.
  - `outline-2` — `outline` for a container that is already painting something. The brand themes swap an opaque base (`#surface-3` for `#surface-2`); `current` has no opaque base to swap, so the same intent is carried by roughly doubling the tint at every step.
  - `primary` — the high-emphasis control, and the one flavour that fills opaquely, like every other theme's `primary`: the fill is the inherited color at full opacity and the label is punched out of it with the new `#current-fill` token, which defaults to `#surface` — the page background, which is always the opposite of the text painted on it and so follows the scheme for free. Hover and pressed lay a translucent `#black` over the same base, since an arbitrary color has no lighter or darker sibling to step to the way the brand ramps walk `accent-surface` to `-2` and `-3`. The rim comes from the same token at `.25` — every other `primary` rims its fill with `accent-surface-border`, cr 1.48 against it, and this measures 1.82 in light and 1.55 in dark. Disabled swaps the rim to `#surface-text.2`, which holds against a `.4` chip that a `#surface` rim would wash into. The label is painted with `-webkit-text-fill-color` rather than `color`: `#current` compiles to the literal `currentcolor`, which in `fill` resolves against the element's own `color`, so setting `color` to the label token would make the fill resolve to the label color and paint a white pill with a white label.

    `#current-fill` is a real color token with a default, not a bare custom property, so it takes the alpha suffix (`#current-fill.5` is the disabled label) and a container overrides it with one declaration — `styles={{ '#current-fill': '#fixed-dark' }}` — moving the label, the icon slots and the rim together. It exists for the one container the `#surface` default is wrong for: a container whose own text color IS the page paints `#white`, which IS `#surface` in light mode, so an unaided label measures cr 1.00 against its own chip. Its own fill is the right value there, since it contrasts with its own text by construction. Ordinary containers set nothing.

  - `link` — no chip at all. The brand themes intensify from `accent-text-soft` to `accent-text` on hover; here "soft" is the inherited color at `.8` and "strong" is it at full opacity.
  - `card` — the static panel: a `#current.05` fill inside a `#current.2` border (`Item` only).

  `current.outline` and `current.item` are byte-identical to the old `Button` and `Item` flavours, so nothing that used `type="current"` changes appearance.

  The top step of each ramp stops at `#current.24` in light. The dark counterpart is not authored: each `@dark` step is solved so its OKHST tone delta from the surface matches the light step's, which lands the two schemes on the same chip-vs-page contrast (1.084 / 1.083 at hover, 1.959 / 1.961 at the top step). That works out _lower_ than the light alpha throughout — `.031 / .046 / .13 / .175 / .221` against `.04 / .06 / .18 / .24 / .3` — because near the dark end of the scale a small sRGB move is a large perceptual one, so the same tint reads stronger on a dark surface than on a light page.

  ### Migration

  **`type="current"` is removed with no runtime fallback.** It resolves to no variant and falls back to base styles, the same as any other unknown type — there is no mapping and no deprecation warning. The spelling shipped one release ago and has no consumers outside the kit, so this is a clean break rather than a deprecation:

  | Old                            | New                                                     |
  | ------------------------------ | ------------------------------------------------------- |
  | `<Button type="current">`      | `<Button theme="current">` (type defaults to `outline`) |
  | `<Item type="current">`        | `<Item theme="current">` (type defaults to `item`)      |
  | `<Item.Action type="current">` | drop it — `current` is already the default theme        |
  | `<ItemBadge type="current">`   | drop it — `current` is already the default theme        |

  `Item` accepts `theme="current"` with every type except `header`, which stays theme-agnostic; the warning that fired for `type="current"` with any theme but `default` is gone, since there is no longer such a pair to reject.

  ### `Item.Action` / `ItemBadge` defaults

  `type` now defaults to `clear` and `theme` to `current`, and neither is read from `ItemActionContext` any more — the two axes are independent, so a shape no longer implies a color source and vice versa. Both defaults are plain values the lint registry can prove, which the previous `theme` entry (`skip: 'context'`) was not.

  This changes one case: an action that named a `type` but no `theme` used to inherit the host row's theme, and now takes the host's color through `currentcolor` instead. Inside a themed row the two are close by construction — a `danger` row paints `#danger-accent-text`, which is what the action then mixes from — but the chip is an alpha tint rather than the brand ramp. Pass `theme="default"` (or any other theme) to opt back into a fixed palette.

  `Banner` is the one in-repo consumer that needed a matching edit. Its actions ask for `type="outline"` and then cleared the border, because back then `outline` meant `note.outline` and friends — whose border is the opaque `#note-border`, a pale line built for a `#surface-2` chip on a light page and plainly wrong on a saturated banner. The fill carried the chip on its own there. On the `current` theme the border is `#current.08` mixed from the banner's own white label, and the fill is a 3% tint that cannot carry a chip by itself, so clearing the border left the action invisible. The override is gone and the type renders as designed.

  `ItemActionContext` no longer reaches the DOM at all beyond `isDisabled`. An interim version of this branch published the host theme as a `data-surface` attribute so the `current` ramp could pick per-surface alphas for the `special` theme's fixed dark-purple surface; that is gone, because only `ItemAction` and `ItemBadge` ever set the attribute, so `Button` and `Item` on the same surface silently fell back to the light ramp.

  ### Two nesting fixes

  Both fall out of `current.primary` keeping `color` as the fill rather than the label:

  - The `Actions` slot is recolored to the label, like the icon slots already were — a nested `Item.Action` defaults to `theme="current"` and mixes its own label from the `currentcolor` it inherits, so without this it took the chip color and vanished into it.
  - `ItemButton`'s `ActionsWrapper` reproduces the label rather than the chip, for the same reason on the sibling path.

  ### Also
  - `current` is registered in `TastyThemeNames`, so `theme="current"` autocompletes on every tasty component.
  - New `CurrentStates` stories on `Button` and `Item` sweep every type and state on the theme, inside containers that paint their own text color; the context sweeps are renamed `CurrentTheme`.

- [#1334](https://github.com/cube-js/cube-ui-kit/pull/1334) [`ffd1c7b5`](https://github.com/cube-js/cube-ui-kit/commit/ffd1c7b56ab4f2be9557841f7884c68ace3646ea) Thanks [@tenphi](https://github.com/tenphi)! - `LoadingAnimation` is retuned to sit next to the current monochrome `CubeLogo`, and the empty-crate illustration Cube Cloud has been carrying locally ships as `NoDataIcon`, drawn from the same three tokens.

  **The faces are near-neutral now.** `loading-face-1..3` used to take a fraction of the _brand_ seed saturation (0.3 / 0.62 / 0.66), which put the shadowed face at chroma **0.0676** — eight times `border` — so a spinner rendered as a purple gradient beside a logo drawn in `currentColor`. They now take `baseChroma(0.2)`, the same normalised share the neutral chrome takes (`border`, `placeholder`, the text ramp), landing at **0.0059 / 0.0161 / 0.0248**. The brand hue still carries, as a tint rather than as a color, and still follows a re-seeded palette.

  **Contrast, not tone, is the spec.** A relative tone delta is uniform on the OKHST scale, but the dark scheme resolves it inside the `darkTone` window, which compressed the ramp to ~75% of its light span. Measured against `surface`:

  |               | face-1 | face-2 | face-3    |
  | ------------- | ------ | ------ | --------- |
  | light, before | 1.063  | 1.320  | 1.915     |
  | dark, before  | 1.053  | 1.264  | **1.735** |
  | light, after  | 1.201  | 1.653  | 2.409     |
  | dark, after   | 1.212  | 1.666  | **2.424** |

  Glaze has no per-color `darkTone`, so the intent moves into a WCAG floor against `surface` and each scheme solves for it. The authored `tone: '-2'` is deliberately short of every floor, so all three faces are pinned by the ratio rather than by a delta that means something different in each scheme — light and dark now agree to within 1%, and the whole ramp is roughly a third stronger than it was (Oklab ΔL 0.271 in light, 0.231 in dark, against 0.204 / 0.154).

  WCAG rather than APCA, against the grain of the accent tokens: APCA's low-contrast clamp scores every step of a ramp this subtle as Lc 0, so it cannot express the difference between these three faces at all. Polarity-blindness — the reason APCA wins for text — costs nothing for a decorative fill whose only job is to separate from the page.

  High contrast used to be _identical_ to the normal tier here, because an unconstrained tone delta had nothing to escalate. The `[1.35, 2.1, 3.2]` HC entries roughly double each step's distance from the page.

  **`NoDataIcon`** is the isometric open crate used for empty tables and empty lists, moved out of `cubejs-enterprise` and onto the shared tokens — the local copy hard-coded `#e5e5ec` / `#b4b4c5` / `#69697c` and re-derived a dark variant in JS on every scheme change.

  It ships as an **illustration component** alongside `CubeLogo`, not as a member of the icon set, because it is not an icon in the two ways that matter: it is a three-tone drawing rather than a `currentColor` glyph (so it ignores `color` — flattening the faces to one tone loses the box), and it is drawn full-bleed rather than inset in a 24×24 grid (so it belongs at `size="8x"` and up, not inline with text). It is still built on `Icon`, so sizing and style props behave exactly as they do for one.

  The token names stay `loading-face-*` so Cube Cloud's theme color map keeps resolving; they now cover both pieces of artwork, and the recipe comment says so.

- [#1326](https://github.com/cube-js/cube-ui-kit/pull/1326) [`aa455803`](https://github.com/cube-js/cube-ui-kit/commit/aa4558037e8deceb34694c735c4931772f15e95b) Thanks [@tenphi](https://github.com/tenphi)! - `ItemAction` / `ItemBadge` now default to the inherited-color `current` flavour and stop mirroring the host row's `type` from context. (A later change in this release moves `current` from the `type` axis to the `theme` axis, so the default is spelled `theme="current"` with `type="clear"` — see "`current` moves from the `type` axis to the `theme` axis". The behaviour described here is unchanged by that move.) `current` derives every color from the inherited `currentcolor`, so one type covers every host type × theme combination that the context mapping used to enumerate — and, because `currentcolor` is inherited rather than resolved once, an action also follows its row through hover, selected and disabled instead of holding a fixed palette. The mapping in `ItemActionProvider` that folded `item` / `outline` / `outline-2` / `header` / `card` onto `clear` is gone.

  `ItemActionContext` stays. It still carries `disableActionsFocus`, `isDisabled`, the `theme`, and `type` — the last only for its _presence_, which drives the `context` mod that collapses an action's side margins. The provider's signature is unchanged, so no call site moved.

  Passing an explicit `theme` opts an action out of the inherited color and into that palette.

  Supporting changes:

  - **Selection reads as a filled chip.** Every other type marks `isSelected` with a brand _hue_ — an accent-tinted fill under an accent label — and `current` has one inherited color to work with, so it cannot. Alpha is the only channel left, and the neutral types' `.09` step read as a slightly dirty background rather than an "on" state, so a selected `ItemAction` / `ItemBadge` looked unselected. Selection now jumps clear of the interaction steps (`.18` in light) instead of continuing them, while hover and press stay subtle so a row full of actions is not busy. The dark scheme takes the same jump, scaled by the tone match described below.
  - **A scheme-aware alpha ramp.** Unlike the brand tokens, `#current` alphas do not adapt to the color scheme: the same tint is not the same step in light and dark. Each step therefore carries a base entry for light and an `@dark` counterpart, the dark one _derived_ — solved so its OKHST tone delta from the surface matches the light step's, which is also what puts the chip on the light step's contrast against the page. The direction is counter-intuitive: the dark alphas come out lower, because near the dark end of the scale a small sRGB move is a large perceptual one. Each step lives in its own custom property rather than inline in `fill`, because both ramps in one state-map would put twelve alpha values where Tasty's `mergeEntriesByValue` pass coalesces equal value strings into one OR-entry at the group's max priority and breaks negation against lower-priority rules.
  - **`ItemAction` regains a focus ring.** `CURRENT_ITEM_STYLES` follows the `*_ITEM_STYLES` convention of leaving focus to the collection that owns the row, which is wrong for a focusable action, so the ring came back on the action itself.
  - **`ItemButton` paints its actions' color.** It renders actions as a sibling of the button rather than inside it — deliberately, so they are not nested in a `<button>` — so `currentcolor` reached them from the page instead of the row: a `danger` row handed its actions neutral text, and a `special` row handed them the page's _dark_ text to tint on a dark purple surface. `ActionsWrapper` now carries the row's resting color, derived from the variant map rather than restating the palette.
  - **One variants map.** `Item`'s inline `theme.type` → styles object is now the exported `ITEM_VARIANTS`, shared with the color projection above so the two cannot drift.

  Every clear and trigger button across the field components now relies on that default instead of pinning a `type` or a validation `theme`: `Select`, `Picker`, `FilterPicker`, `ComboBox`, `SearchComboBox` and `SearchInput` clear buttons, `PasswordInput`'s masking toggle, `ColorInput`'s pipette, `DatePicker`'s calendar button and the ComboBox / SearchComboBox triggers. Each one now takes the color of the field it sits in, so it follows a custom theme rather than staying pinned to `default.clear`.

  Where that changes rendering, it changes it toward matching the field's own text:

  - `Picker` / `FilterPicker` clear buttons are unchanged — their trigger text already carries validation state, so the inherited color equals what the explicit theme produced.
  - `ComboBox` / `SearchComboBox` / `SearchInput` clear buttons and the ComboBox trigger move from the fixed `danger.clear` label to the input's own `#danger-accent-text` when invalid. The trigger previously stayed neutral beside red input text.
  - `PasswordInput`'s toggle now tints with the field instead of always rendering neutral.
  - `Select`'s clear button no longer turns red when the field is invalid. Its trigger keeps **neutral** label text in that state, so the button now matches its own field, and the red border still signals invalidity. `Picker` and `FilterPicker` are also `Item`-based but do tint their trigger text — that inconsistency lives in `Select` and is worth fixing there rather than being masked by a themed clear button.

  `ItemAction` / `ItemBadge` `type` therefore returns to a plain default in the lint registry. The `skip: 'context'` classification it was given existed because the prop resolved through `ItemActionProvider`; it no longer does. `isDisabled` is still context-resolved and still skipped.

- [#1327](https://github.com/cube-js/cube-ui-kit/pull/1327) [`5bebe7d1`](https://github.com/cube-js/cube-ui-kit/commit/5bebe7d10fa2d8abc3d80c71c004f74ba970a7f9) Thanks [@tenphi](https://github.com/tenphi)! - `MenuTrigger` / `DialogTrigger`: an action can now hand focus off to the surface it opens. Closing either overlay used to return focus to its trigger unconditionally — an item or button whose action opened a panel, a dialog or an inline editor lost focus to the trigger a tick later, so consumers had to out-race the overlay by re-focusing on every animation frame over a several-hundred-millisecond window. The restore is now skipped whenever focus already sits outside the closing overlay, so a single `focus()` from the opened surface's mount effect holds.

  Nothing changes when the action moves focus nowhere: focus still inside the overlay (the pressed control keeps it through the exit animation) or dropped to `<body>` returns to the trigger as before. A clicked control outside the overlay also keeps focus now instead of having it yanked to the trigger. For `DialogTrigger` this affects the `modal`, `tray`, `fullscreen`, `fullscreenTakeover` and `panel` types; `popover` already restored through `Dialog`'s own `FocusScope`, which declines to restore when focus moved.

  Both triggers also gain a `shouldRestoreFocus` prop (default `true`) for surfaces that claim focus _later_ than the restore — after an async load or an entry animation — where the trigger would otherwise take focus first and flash. It silences every restore path the trigger owns: `MenuTrigger`'s popover `FocusScope` as well as its manual restore, and for `DialogTrigger` the `Dialog`'s own `FocusScope` (reached through `DialogContext`, so a `Dialog` rendered outside a trigger keeps restoring focus as before).

  `Tabs`: the rename-from-menu flow no longer runs a refocus pass. Picking "Rename" used to re-focus the inline-edit input on an animation frame and again at 50/200/400ms purely to survive the closing menu; the input's own `FocusScope autoFocus` is now enough. Behaviour is unchanged — rename still lands in a live editing session, in every context-menu mode.

- [#1314](https://github.com/cube-js/cube-ui-kit/pull/1314) [`781973c9`](https://github.com/cube-js/cube-ui-kit/commit/781973c99eaf5c4598d77bfccefbc4f7db52674c) Thanks [@tenphi](https://github.com/tenphi)! - Add color-valued palette seeds. `accentColor` and `baseColor` accept a real color string — hex, `rgb()`, `hsl()`, `okhsl()`, `okhst()`, `oklch()` — so a brand can be given as the color you have rather than as a hue you had to derive:

  ```ts
  setPaletteConfig({ accentColor: "#2F5BFF", baseColor: "#7A7269" });
  ```

  The two are deliberately asymmetric. `accentColor` contributes hue, saturation and **tone**, and the tone is the point: the brand fill was previously authored as a fixed tone step off white, so every accent hue landed at roughly the same lightness and a yellow brand came out olive. `baseColor` contributes hue and saturation but **not tone**, because the chrome's own lightness ladder is the design — a base color says which way the greys lean and how far, not how dark they are.

  The color is handed to Glaze's `from`, so the **light, normal-contrast** variant reproduces it exactly — the fill, the link and the icon all render the value you passed. Dark and high contrast adapt as every other color does. Two APCA floors apply everywhere, both Lc 45 — one against the page so the button reads as a shape, one against the `#white` label it carries — and both are floors rather than targets: `#7A4DBF` clears them and is emitted untouched, while a light brand darkens only as far as the nearer one requires. They are APCA rather than WCAG deliberately, and the consequence is worth stating: **an emitted fill can sit below WCAG 3:1** (`#0EA5E9` lands at 2.77:1 and is correct there). High contrast escalates the page floor to Lc 60 and stops, because past that the window the two floors share closes and the label disappears off its own fill.

  Because the accent family now carries its own chroma, a brand color no longer raises the palette-level `saturation` to reach it — so it cannot leak into the **status themes**. `#danger-accent-surface` is now identical whatever the brand is. (The neutral chrome is the one deliberate exception: `baseSaturation` takes a 12% share of the brand's own chroma, capped by the seed, so a near-grey brand leaves near-grey chrome. See the base-color changeset.) Status themes also do not inherit the literal itself (`extend()` copies defs, so an inherited `from` would make a danger button the brand color outright); `special` does follow it, being the brand-on-dark CTA.

  `ResolvedPaletteConfig` gains `accentTone`, and `colorSeed()` is exported for reading hue / saturation / tone off a color directly. The shipped palette is unchanged — a config with no color seed resolves bit for bit as before.

  Make `pastel` and `saturation` two explicit paths rather than two knobs that fight. Pastel is one flat chroma ceiling, so a second saturation scale on top of it only undid the evenness it exists for — under `pastel` the seed is now pinned to `100`. Setting a `saturation` therefore **turns pastel off**, since tuning a saturation is the non-pastel path by definition, so `setPaletteConfig({ saturation: 55 })` keeps resolving to 55 exactly as before. An explicit `pastel: true` written next to a saturation wins and the saturation is ignored with a dev warning, but it is kept rather than dropped, so turning pastel back off restores the number.

  Fix the brand fill ramp collapsing in high contrast under a color seed: `accent-surface` and `accent-surface-2` previously solved to the same value there, so the hover step disappeared.

  The `Theme Builder` story gains a **Seeded by** switch that flips the whole palette between numeric seeds and color seeds, and swatches of the two tokens a color seed's tone reaches — `Accent Fill` and `Accent Text` — which is what makes the pastel chroma cap visible rather than mysterious.

- [#1336](https://github.com/cube-js/cube-ui-kit/pull/1336) [`acb9ab59`](https://github.com/cube-js/cube-ui-kit/commit/acb9ab5966499a0b061310b0912de66bac1c1512) Thanks [@tenphi](https://github.com/tenphi)! - Give every palette zone one seed, and let a status theme take a color.

  **BREAKING (`setPaletteConfig` / `<Root palette>` / `renderColorTokens` / `renderPaletteTokens`).** The six flat seed fields collapse into one `PaletteSeed` per zone — a color string, or `{ hue?, saturation? }`:

  | was                                      | is                                                  |
  | ---------------------------------------- | --------------------------------------------------- |
  | `hue`, `saturation`                      | `accent: { hue?, saturation? }`                     |
  | `accentColor`                            | `accent: '#…'`                                      |
  | `baseHue`, `baseSaturation`              | `base: { hue?, saturation? }`                       |
  | `baseColor`                              | `base: '#…'`                                        |
  | `themes.<status>: { hue?, saturation? }` | unchanged, and now also `themes.<status>: '#…'`     |
  | `themes.code: { saturation? }`           | unchanged — it takes no hue and no color, by design |

  ```ts
  setPaletteConfig({
    accent: "#2F5BFF",
    base: "#7A7269",
    themes: { danger: "#b91c1c", success: { hue: 150 } },
  });
  ```

  The union **is** the exclusivity. A zone was always seeded either by a color or by numbers, but the old shape let you write both and needed a precedence rule to settle it (`hue` outranked `accentColor`). Now it cannot be written, so there is no rule to learn — and a patch that switches form replaces rather than merges. The one capability this removes is the hybrid that precedence allowed: `resolvePaletteConfig({ hue: 30 })` over a stored brand color previewed "this brand, rotated, tone intact". A numeric seed now takes the zone over outright.

  `ResolvedPaletteConfig` keeps its flat shape — `hue`, `baseHue`, `saturation`, `baseSaturation`, `accentColor`, `accentTone`, `accentSaturation` — so anything reading the resolved config is unaffected. Its four status entries gain `color` and `colorTone`. `PaletteThemeSeed` is replaced by `PaletteSeed`; `PaletteNumericSeed` and `ResolvedThemeSeed` are new.

  **Status themes can now be seeded by a color**, which is what the union was blocking. `themes.danger: '#b91c1c'` renders that red on `#danger-accent-surface` — reproduced in light at normal contrast, adapting in dark and high contrast — and reaches `#danger-accent-text`, `-text-soft` and `-icon`. It inherits the brand path's softened APCA floors (Lc 45 against the white label, Lc 25 against the page) in place of the white-anchored ladder's `['AA','AAA']`, and the same tone cap, so a pale status color is pulled down rather than shipped as a white `type="primary"` label on white.

  One rule differs from the accent's, deliberately: **a status color's chroma becomes that theme's seed.** An accent color's does not, because all four status themes inherit the accent's saturation and raising it would re-chromatise every one of them; nothing inherits from a status theme, so there is nothing to protect. Moving the seed is also what holds the theme together — its tinted banner surface, border and text ramp are authored as factors of the seed (`0.2`, `0.3`, `0.25`), so leaving it at `100` beside a muted fill would give a fully tinted banner under a washed-out button. Moving it keeps the shipped `1.0 : 0.2 : 0.3 : 0.25` ratio exactly.

  Two consequences worth stating. A muted `saturation` _beside_ an accent color is no longer expressible — a color leaves the inherited seed at its default, so mute the status themes individually if you want that. And the legacy `#danger` / `#success` / `#warning` / `#note` aliases resolve to `#<theme>-accent-surface`, so a status color moves every one of them across a consuming app; that is the point, but it is the blast radius.

  The Theme Builder's **Color** tab now covers all six zones: each status chip opens on a color field with its hue and saturation sliders gone, entering the tab converts the four status themes to the fill each is already emitting rather than to a sample hex, and leaving it pins their hues back. The shipped palette is unchanged — a config with no color seed resolves bit for bit as before.

- [#1314](https://github.com/cube-js/cube-ui-kit/pull/1314) [`781973c9`](https://github.com/cube-js/cube-ui-kit/commit/781973c99eaf5c4598d77bfccefbc4f7db52674c) Thanks [@tenphi](https://github.com/tenphi)! - Add `surfaceMode: 'neutral' | 'tinted'` and a separate `baseSaturation` seed.

  A neutral `surface` sits at the extreme of the tone scale — pure white in light — and chroma needs distance from the extreme to exist at all, so on a light page the surface was white whatever saturation the palette carried. `surfaceMode: 'tinted'` moves the whole surface ramp two tones inward, which is the room the base hue needs to land on the page itself:

  ```ts
  setPaletteConfig({ surfaceMode: "tinted", baseSaturation: 25 });
  ```

  Everything below `surface` is positioned relative to it, so the ladder, the borders and the text ramp follow, and the text's `['AA','AAA']` floors re-solve against the new background rather than drifting. The `code-*` family's mirrored surface tracks it too — it exists to be the page.

  The **tinted** surfaces move with it as well. A status theme's `surface`, and a runtime tint's from `getColorTheme()`, is an offset from the page's rather than an absolute tone — and that offset is exactly the two tones `tinted` shifts by, so anchored absolutely they would land on the page's own new tone and a `note` banner would stop reading as a banner. They keep their separation in both schemes, and pick up a little more chroma for being further from the extreme.

  `baseSaturation` is the base zone's own saturation seed, opening the same seam `baseHue` already opens: the chrome is the one family whose job is _not_ to look like the brand. It is on the same 0–100 scale as `saturation`, and **the shipped chrome is `12`**, so the interesting range is the low end; the base colors keep their proportions to one another until the highest of them saturates around `25`.

  - Left unset it is `0.12` — `surface`'s own factor — of whatever the accent zone carries, so an untouched palette resolves exactly as before and a muted `saturation` still mutes the chrome.
  - Unlike `saturation`, writing it does **not** turn `pastel` off: how much hue the chrome carries says nothing about which chroma space the palette is in.

  Both are shipped defaults-off: `surfaceMode` defaults to `'neutral'` — the surface at the end of the tone scale, which is exactly what a neutral one is — and the resolved palette is unchanged token for token.

### Patch Changes

- [#1314](https://github.com/cube-js/cube-ui-kit/pull/1314) [`781973c9`](https://github.com/cube-js/cube-ui-kit/commit/781973c99eaf5c4598d77bfccefbc4f7db52674c) Thanks [@tenphi](https://github.com/tenphi)! - A pinned brand color is held to an APCA floor instead of a WCAG ratio, which softens the constraint where it was over-tight.

  Custom color mode only. The shipped palette is untouched — it runs the `null` accent arrangement, whose `['AA','AAA']` floors are unchanged and still snapshotted.

  WCAG 2.x is polarity-blind, so the old `[3, 7]` meant two very different things depending on the scheme. Measured with Glaze's own `apcaContrast` across 12 hues at 30° steps, the fill sitting exactly at the old floor comes out at **Lc 56.2 in light** (55.8–56.5) but only **Lc 23.3 in dark** (22.7–24.4). Hue is not a factor — the spread is under 2 Lc across the whole wheel — polarity is. One number was therefore 2.4× stricter in light than in dark, which is why light brands kept getting crushed while dark ones sailed through, and it left dark-mode fills below APCA's own `non-text` floor of 30.

  - `accent-surface` → `{ apca: [45, 85] }`. Lc 45 is APCA's `large` tier. The base stays `surface`, so with the `bg` polarity Glaze solves `apcaContrast(surface, fill)` — in light, where `surface` is `oklch(1 0 0)`, that is white-on-fill, the pair every `type="primary"` label rides on.
  - `accent-text-soft` → `{ apca: [60, 85] }` and `accent-text` → `{ apca: [75, 92] }`, APCA's `content` and `body` tiers, one step apart so the rest→hover intensify cannot collapse onto one color.

  In light this is a real relaxation: the floor drops from ~WCAG 3.0 to ~WCAG 2.3, giving a brand about 8 tone points more headroom before it is darkened. `#0EA5E9` now renders at 2.77 against the page instead of being pushed to 3.0.

  Two things worth knowing. The high-contrast tier can no longer say "AAA in both schemes": WCAG 7 is Lc 83.5 in light but Lc 54.4 in dark, so no single Lc restates it. `85` is the closest — ~6.1 in light, a shade under AAA, and ~15 in dark. And the tier has to be APCA at all because Glaze rejects a `contrast` pair that switches metric between its normal and high-contrast entries, which is a fair guard rather than something to work around.

  Anchoring the fill to `accent-surface-text` to make "from white" literal in both schemes was tried and rejected: in dark the label root is near-white while the page is not, so the floor stopped constraining the fill against the page and `#111827` came out at WCAG 1.16 against the dark surface — invisible.

  The fill carries **two** floors, not one, because in dark they pull opposite ways and dropping either produces the mirror image of the other's failure.

  Glaze takes one `base` per color, so only the page floor can be expressed as a `contrast`; the label floor is a cap on the seed tone, searched against Glaze's own fixed-mode resolution rather than a reimplementation of the dark tone window. It only ever lowers, so a brand that was already dark enough is emitted unchanged.

  - **Page floor** (`contrast` against `surface`) — the button has to be a visible shape. Without it `#111827` puts the fill at **Lc 0.0 against the dark page**: a blazing white label on a shape that is not there. The border does not stand in for it, being deliberately low-contrast.
  - **Label floor** (the seed cap) — the `#white` that every `type="primary"` item paints has to be readable. Without it `#FFFFFF` clears the page floor in dark at WCAG 14.4 while the label lands on **Lc 0** — the label is exactly its own fill.

  In light the page IS white, so the two collapse into the single measurement Glaze already makes and the cap never fires.

  This also reaches the `special` theme, whose `SPECIAL_PRIMARY_STYLES` paints `#white` on the same brand fill. `#FFD400` is one of the colors the cap moves — white on it untouched is Lc 28 — so the brand's hue carries into the hero button but its tone is capped. The test that asserted the literal survived unchanged now asserts the hue arrived, since exact equality there was a demand that the button's own label be unreadable.

- [#1336](https://github.com/cube-js/cube-ui-kit/pull/1336) [`acb9ab59`](https://github.com/cube-js/cube-ui-kit/commit/acb9ab5966499a0b061310b0912de66bac1c1512) Thanks [@tenphi](https://github.com/tenphi)! - Fix a color-seeded accent fill collapsing to one value across the dark tone range.

  The brand fill answers to two APCA constraints, and they were sized the same. The `#white` label it carries needs Lc 45 — text strength, because it is text. The page it sits on was asked for Lc 45 too, escalating to Lc 60 in high contrast, which is a demand that a filled shape reach text-grade contrast against the background.

  Nothing in the palette meets that. Measured on the emitted tokens, the **shipped** `accent-surface` — the white-anchored ladder every primary button used before color seeds existed — sits at **Lc 25.5** off the dark page and **Lc 19.3** in dark high contrast, where the ladder darkens the fill toward its label. So a color-seeded fill was being held to 1.8x and 3.1x what the design system's own button achieves.

  The two look identical in light, which is how it went unnoticed: there `surface` **is** white, so one measurement is both constraints at once and Lc 45 is right for the pair. In dark the page is near-black, and because a floor can only lighten, the surplus flattened the tone axis: every seed below the floor solved to the same fill. Measured across the axis at one hue, the dark fill was pinned at tone 66 for every seed from 5 to 65 — a brand's whole dark half collapsing onto one lavender — while light passed the same seeds through untouched. In dark high contrast the floor met the label cap and left a window of a single value.

  The page floor is now **Lc 25 in both tiers**, calibrated to the shipped fill rather than to a text threshold. The same sweep now tracks the seed from tone 47 up, and 47 is where the shipped fill sits in dark, so the dark range went from 7.7 tones to ~27 against light's ~45. The pair is written with both entries equal in order to suppress APCA's automatic +15 Lc enhancement in high contrast: that tier is a request for separation over brand, but not for separation from the page — the same fill carries the label, and driving it off the page drives the label off it.

  The white label is unaffected. It never depended on this number: it is guaranteed by the tone cap on the seed, which searches all four variants against pure white. A lower page floor lightens less, so it makes that guarantee safer rather than weaker.

  Light mode is unchanged — a dark brand on a white page measures Lc 100+, so this floor never bound there. Palettes with no color seed are untouched: the white-anchored ladder keeps its `['AA','AAA']` floors.

- [#1314](https://github.com/cube-js/cube-ui-kit/pull/1314) [`781973c9`](https://github.com/cube-js/cube-ui-kit/commit/781973c99eaf5c4598d77bfccefbc4f7db52674c) Thanks [@tenphi](https://github.com/tenphi)! - Four fixes to the pinned-brand accent path, from review.

  **An explicit `hue` now rotates the whole accent ramp.** `resolveConfig` ranks a numeric `hue` above the one an `accentColor` carries, but `buildPalette` handed Glaze the original literal — so `accent-surface` kept the color's hue while `-2`, `-3` and `hover` followed the theme's. A primary button changed hue on hover. The seed is now built from the resolved hue, chroma and tone rather than the string, and the regression test asserts on emitted tokens rather than on `getPaletteConfig().hue`, which was already correct while the ramp was split.

  **The white-label floor now holds on the emitted fill.** The ceiling was computed on the bare seed, but what ships is the fill after the page floor has had its turn — and that floor can only lighten, which is what weakens a white label. A 3072-case sweep over hue, chroma, tone, scheme and tier found 720 failures, the worst putting the label at Lc 20.7. Three things fixed it: the ceiling is now a property of the hue/chroma pair rather than of the tone asked for (it previously only searched when the requested tone already failed, so a dark tone probed first let every later light tone escape), it searches to a measured +3 Lc margin so the page floor cannot eat back through 45, and the high-contrast page floor drops from Lc 85 to 60.

  That last one is geometry, not preference. The two floors pull opposite ways in dark: the page wants a lighter fill, the label a darker one. The window they share is `L ∈ [0.605, 0.735]`, and asking 85 of the page empties it outright — 60 is the largest value that keeps it open, with 65 reopening 768 failures. High contrast escalates the fill only as far as its own label can follow.

  **The accent-cap cache is versioned.** It resolves through Glaze's global settings, including the dark tone window, so a caller running `glaze.configure(...)` then `invalidatePaletteTokens()` had changed the answer without changing the seed. Keyed on the palette version now, which is what makes that API mean what it says.

  **Replacing one unparseable color with another registers.** Both resolve to `null`, and the pin signature recorded only whether the field was present, so `setPaletteConfig({ accentColor: 'bad-two' })` after `'bad-one'` returned early — input kept the first string and no subscriber heard. The signature carries the two color values now.

  Documentation across the JSDoc, the Theme Builder tooltip, `Theming.docs.mdx` and the earlier changeset no longer promises WCAG 3:1. The floors are APCA Lc 45, and an emitted fill can legitimately sit under 3:1 — `#0EA5E9` renders at 2.77:1 and is correct there.

- [#1314](https://github.com/cube-js/cube-ui-kit/pull/1314) [`781973c9`](https://github.com/cube-js/cube-ui-kit/commit/781973c99eaf5c4598d77bfccefbc4f7db52674c) Thanks [@tenphi](https://github.com/tenphi)! - The accent label cap hands Glaze its probe seed as an `OkhstColor` instead of a formatted string.

  `from` accepts `string | OkhslColor | OkhstColor | RgbColor | OklchColor`, so the seed never needed to become text. Dropping `formatOkhst` removes the writers' scale question from this path entirely — and with it the two decimal places `okhst()` rounds to. `#7A4DBF` round-tripped through a string came back `0.450200` against a true `0.450191`.

  No Glaze change: `OkhstColor` is existing 2.0.0 API.

  One test moves with it. The cap's floor is measured on the emitted token, whose `oklch()` string carries four decimals, so `#FFD400` now reads Lc 44.9925 where it used to read a hair over 45 — the string round-trip had been rounding it up. The assertion takes the same epsilon treatment the high-contrast one already had (`84.9` for an 85 target). The shortfall is 0.0075 Lc, three orders of magnitude below anything visible, and the change is in the direction of accuracy.

- [#1314](https://github.com/cube-js/cube-ui-kit/pull/1314) [`781973c9`](https://github.com/cube-js/cube-ui-kit/commit/781973c99eaf5c4598d77bfccefbc4f7db52674c) Thanks [@tenphi](https://github.com/tenphi)! - `ColorInput` and `ColorPicker` keep the `20px` swatch they have always drawn.

  Giving `ColorSwatch` a size of its own changed both of them by accident. `ColorInput` passed the field's size straight through, so a `medium` field's swatch went `20px → 24px` and a `large` one `20px → 28px`; the `ColorPicker` trigger was left to track its button and moved `20px → 24px` the same way. Measured in a real browser against `main`, at every field size.

  Neither was a size anyone asked for. The swatch in a color field reads as a value the field is showing, not as part of the control, so it is now pinned at `20px` in both — identical to `main` at `small`, `medium` and `large`.

  The `size` prop and the automatic fitting are unchanged and remain the right thing for a swatch you place yourself in a `Button` or an `Item`, where the host has the padding that makes it work. A text input hangs its prefix off the border with none of its own, which is why the fields opt out.

  Also corrects the docs, which gave the automatic fit in a `large` control as `32px` where it is `28px`.

- [#1314](https://github.com/cube-js/cube-ui-kit/pull/1314) [`781973c9`](https://github.com/cube-js/cube-ui-kit/commit/781973c99eaf5c4598d77bfccefbc4f7db52674c) Thanks [@tenphi](https://github.com/tenphi)! - A manual `contrastLevel` no longer suppresses the high-contrast tier (via `@tenphi/glaze` 1.5.0).

  The level now does one thing: it positions the **normal** colors on the 0–100 slider. The high-contrast tier stays the true high-contrast resolution — identical to what `contrastLevel: 'auto'` emits — at every level, so the two **compose** rather than replace each other: a product's own contrast slider raises the baseline while `<html data-contrast="high">` / `prefers-contrast: more` still escalates on top of it.

  Two consequences for anyone who had set a level:

  - `contrastLevel: 0` now reproduces `'auto'` output exactly, high-contrast tier included. Shipping the slider and defaulting it off therefore costs nothing — previously it silently dropped the tier, so `data-contrast="high"` stopped working the moment a level was set.
  - At `contrastLevel: 100` the normal colors already _are_ the high-contrast ones, so a separate tier would only duplicate them: a single light/dark set is emitted. That is now the only level at which the tier is absent.

  `renderColorTokens()` / `renderPaletteTokens()` follow the same rule — `highContrast: true` returns the genuine escalated variant at any level below 100.

  The shipped palette is unaffected: it runs at `contrastLevel: 'auto'`, and the default-palette snapshot is unchanged.

- [#1332](https://github.com/cube-js/cube-ui-kit/pull/1332) [`ac2ec331`](https://github.com/cube-js/cube-ui-kit/commit/ac2ec331a5d5b5d6b7af4849b0870b41f6637324) Thanks [@tenphi](https://github.com/tenphi)! - Fix the `current` theme fading a disabled label twice.

  `current.item` and `current.clear` already suppressed their own `.4` label fade when the disabled state was inherited from a host that had faded `currentcolor` already, but `current.outline`, `current.outline-2`, `current.primary` and `current.link` stated it as a bare `disabled`. Two of those — `outline` and `primary` — are reachable `Item.Action` types, so an action inside a disabled row (including `Banner`'s outline actions) multiplied the two fades and rendered at `.16` of the row's color, washing out both the label and the alpha chip.

  Every `current` flavour now gates the fade on `disabled & !inherit-disabled & !inside-wrapper`. The second mod closes the other half of the same hole: `ItemButton` renders its actions as siblings of the row inside a wrapper, and the wrapper reproduces the row's disabled color so those siblings inherit a faded `currentcolor`. It previously could not, because the gated key was skipped when deriving the wrapper's colors — so a disabled `ItemButton` on the `current` theme sat next to full-strength actions. The wrapper now reads the gated value, and the row suppresses its own fade under `inside-wrapper`, leaving exactly one `.4` on every path.

- [#1314](https://github.com/cube-js/cube-ui-kit/pull/1314) [`781973c9`](https://github.com/cube-js/cube-ui-kit/commit/781973c99eaf5c4598d77bfccefbc4f7db52674c) Thanks [@tenphi](https://github.com/tenphi)! - `@tenphi/glaze` 2.0.0, whose one breaking change is the `format*` scale fix ([tenphi/glaze#93](https://github.com/tenphi/glaze/issues/93), [#94](https://github.com/tenphi/glaze/pull/94)).

  `formatOkhsl` / `formatOkhst` / `formatRgb` / `formatHsl` / `formatOklch` took `s` / `l` / `t` as 0–100 percentages while every producer — `resolve()`, `variantToOkhsl`, `srgbToOkhsl`, `oklabToOkhsl`, `okhslToSrgb` — returns them on 0–1. Composing the two was off by 100× and failed silently, since `0.7` is a legal percentage and the result was a valid CSS string naming a near-black color. Glaze now speaks one scale end to end, and a leftover `* 100` warns instead of shifting the color quietly.

  Every affected call site drops its scaling: `formatColor` in the color field (five notations, whose tests assert exact strings like `okhst(29.23 100% 58.59%)`) and the accent label cap in the palette. Output is unchanged — the palette's four-variant token values are byte-identical before and after, and Glaze's own export methods were compensating internally.

  The tone axis is the exception the release notes call out: `toTone` / `fromTone` still speak the authoring API's 0–100, so a tone is divided by 100 on its way into `formatOkhst` while a saturation read off `resolve()` is passed straight through.

- [#1314](https://github.com/cube-js/cube-ui-kit/pull/1314) [`781973c9`](https://github.com/cube-js/cube-ui-kit/commit/781973c99eaf5c4598d77bfccefbc4f7db52674c) Thanks [@tenphi](https://github.com/tenphi)! - `HueSlider` prints its value in degrees.

  A hue is an angle, and the slider already renders its value beside the label — so a caller who wanted the unit had to put it in the label instead, which then repeated the number the slider was showing anyway. It now defaults `formatOptions` to `{ style: 'unit', unit: 'degree', unitDisplay: 'narrow' }`, giving `280°`. Pass your own `formatOptions` to override it.

- [#1314](https://github.com/cube-js/cube-ui-kit/pull/1314) [`781973c9`](https://github.com/cube-js/cube-ui-kit/commit/781973c99eaf5c4598d77bfccefbc4f7db52674c) Thanks [@tenphi](https://github.com/tenphi)! - `RadioGroup` is `border-box`, so an explicit width means the box you can see.

  The `tabs` layout is the one with padding of its own, and it was laid out as `content-box`: `<Radio.Tabs styles={{ width: '100%' }} />` came out `1x` wider than its container and overhung the right edge. The color popover's space switcher (HST / LCH / RGB) was the visible case — it touched the popover border while everything above and below it sat inside the padding.

  Groups without an explicit width are unaffected: they size to `max-content`, which measures the same either way.

- [#1332](https://github.com/cube-js/cube-ui-kit/pull/1332) [`ac2ec331`](https://github.com/cube-js/cube-ui-kit/commit/ac2ec331a5d5b5d6b7af4849b0870b41f6637324) Thanks [@tenphi](https://github.com/tenphi)! - Fix the `selected & disabled` state on the `outline`, `outline-2` and `clear` types across the `default`, `danger`, `success`, `warning` and `note` themes: it was heavier than the enabled state it is supposed to mute.

  The state borrowed `accent-disabled-surface` / `accent-disabled-surface-text` — the pair built for a PRIMARY button, whose enabled state is already an opaque brand fill under a `#white` label, so a mid-tone chip is a step _down_ there. On a non-solid type it is a step _up_: against a 9% brand tint under soft accent text, the `-13` chip read as a filled pill, and its `tone: 'max'` label resolved to literal white in light mode. A disabled segmented control therefore drew more attention than a live one, and the selected option looked like the only enabled one.

  It now keeps the enabled selected chip and fades only the label. The chip is the thing that says "this one is on", so it does not change weight at all when the control goes disabled; the label drops to a new `accent-disabled-text` token — the neutral `disabled-surface-text` geometry (the same `-23` tone delta against `surface`, adaptive, so it reads exactly as disabled as every other disabled label in light, dark and high contrast) carrying brand chroma instead of neutral, at roughly 2× `disabled-surface-text` and comfortably under `accent-text-soft`. Selection survives as a hue on a label of unchanged paleness, which is what CUB-3912 asked for: a disabled segmented control still shows which option is active.

  The chip's tint tracks whatever token that theme's `selected` state uses — `accent-surface` for the outline types and for `default.clear`, `accent-text` for the four status themes' `clear`, which do not share `default`'s token. It is written as `.08` rather than reusing `selected`'s own `.09`, and the difference is deliberately imperceptible. The two entries must not serialize to the same string: Tasty's `mergeEntriesByValue` pass coalesces equal values into one OR-entry at the group's max priority, so a literal reuse would merge `selected` into `selected & disabled` and then negate against `selected & (hovered | focused)` — the "selected-hover stays dark" bug that `SPECIAL_CLEAR_STYLES` documents and escapes the same way.

  No existing token changed value — the palette addition is `accent-disabled-text` and nothing else. `primary` keeps `accent-disabled-surface`, which is correct for a solid fill; the `special` and `current` themes keep their own white-alpha and `currentcolor` registers.

  A unit test pins both halves of the invariant across all fifteen brand-theme x non-solid-type variants: the disabled selected fill must equal the enabled one modulo that alpha, and the label must be the `accent-disabled-text` of its theme.

  The `special` theme gets the same treatment, plus a correction its non-selected disabled state needed on its own. Every disabled label there sat far above the house figure for a dead control: measured against the chip it sits on, `outline` disabled came out at cr 3.24 and `outline` selected + disabled at 4.21 — not only too legible, but the wrong way round, since the selected one out-read the plain one. For scale, `disabled-surface-text` measures ~2.02 against `surface` and this theme's own `primary` disabled pair measures 1.73. The white-alpha labels are now solved for cr ~2.0 against whatever each one sits on: `#white.23` for the plain disabled states across `outline`, `clear`, `item` and `link`, `#white.28` for `outline` selected + disabled on its `.17` chip. `outline` selected + disabled keeps the enabled selected chip like the colored themes (`.17` against its `.18`), and `clear` — whose selected state flips to a solid white pill — keeps that pill and fades its DARK label instead, to `#special-accent-text.45`, cr 1.95 against the pill.

  The `current` theme's `clear` flavour gains the same state, which it was missing entirely: a disabled selected `clear` fell through to the item ramp's bare `transparent` and rendered no chip at all, so it was indistinguishable from an unselected one. It now carries `#current.18` — `current.outline`'s own disabled selected chip, so the two differ by exactly the border. This is the same split the colored themes already make between `*_ITEM_STYLES` and `*_CLEAR_STYLES`.

- [#1328](https://github.com/cube-js/cube-ui-kit/pull/1328) [`cfa6fb6e`](https://github.com/cube-js/cube-ui-kit/commit/cfa6fb6edb665959ad206829a2fa34ffefc7b97c) Thanks [@tenphi](https://github.com/tenphi)! - Update `@tenphi/tasty` to `3.0.2`. A patch release with no public API change — the export surface is byte-for-byte the same set of names as `3.0.1` — so nothing in the UI Kit needed migrating and the full suite passes unchanged.

  Two clarifications in Tasty's docs are worth knowing if you write custom tokens: token names are case-sensitive and should start lowercase (a leading capital folds, so `$Foo` resolves to `--foo`), and `preset` / `transition` take token _names_ rather than values, so a bare `$name` there warns in dev and is ignored. Neither affects this package — no capitalized token name is used anywhere in `src`.

  The tree-shaking size budget goes from 123 kB to 124 kB. Tasty's core grew ~0.56 kB in this release, which put the old budget 31 bytes over; the `All` entry moved by the same amount and stays inside its 501 kB budget.

## 0.163.0

### Minor Changes

- [#1323](https://github.com/cube-js/cube-ui-kit/pull/1323) [`82616524`](https://github.com/cube-js/cube-ui-kit/commit/826165244c923627a036a66af386f5a8478986bb) Thanks [@tenphi](https://github.com/tenphi)! - `Radio` / `Radio.Button`: a button- or tabs-type radio now accepts the full content API of the `Item` it renders, matching `ItemButton`. Newly forwarded: `descriptionPlacement`, `descriptionProps`, `keyboardShortcutProps`, `isLoading`, `loadingSlot`, `highlight`, `highlightCaseSensitive`, `highlightStyles`, `level` and `labelRef`. `description` now has a grid area to land in, so it renders in both `inline` and `block` placement, and container style props (`padding`, `gap`, `fill`, `preset`, …) apply to button-type radios instead of being dropped. A loading button radio is also disabled, so it no longer takes clicks or arrow-key selection — pass an explicit `isDisabled={false}` to opt out.

- [#1319](https://github.com/cube-js/cube-ui-kit/pull/1319) [`2a8d0b4a`](https://github.com/cube-js/cube-ui-kit/commit/2a8d0b4ad6e05b913a7aa6ca0eade56ff5e151ff) Thanks [@tenphi](https://github.com/tenphi)! - Lint ui-kit's own source with the `no-redundant-default-prop` rule it ships, and fix four registry entries that autofixing would have broken.

  The plugin was never applied to this repo. Two things prevented it, and the second was silent: nothing loaded the plugin, and provenance is gated on the import specifier literally matching `@cube-dev/ui-kit`, which no file in `src/` uses — every component import here is relative, across 210 distinct specifiers that share no usable prefix. So even once loaded, the rule reported nothing.

  - New `relativeImports` rule option, which also accepts relative specifiers as ui-kit provenance. It exists for linting this repository and must not be enabled in a consumer project, where a relative import is the consumer's own component. Shadowing still bails either way — resolution requires an `ImportBinding`, so a local `const Badge = tasty({})` is never matched.
  - `configs.recommended` now sets stories and `.docs.mdx` to `warn` instead of `off`. Stories are the code people copy, so redundant props there travel outward and are worth surfacing; a deliberate side-by-side contrast still has a real reason to name a default, so it warns rather than failing a build.

  Four props were classified as plain defaults when they are actually inherited overrides, so the rule would have offered — and `--fix` would have taken — an autofix that changed behaviour. Each is now `skip: 'context'`:

  - `ItemAction` `isDisabled` and `type`. `<Item isDisabled>` renders its `actions` inside `ItemActionProvider`, and `isDisabled = isDisabledProp ?? contextIsDisabled`, so `<ItemAction isDisabled={false}>` is the documented way to keep one action live inside a disabled item. Stripping it silently disabled that action.
  - `ItemBadge` `type` and `theme`, which read the same context and had no conditions on their fixture at all.
  - `Dialog` `isDismissable`, resolved as `contextProps.isDismissable` with no literal fallback while `DialogContainer` and `DialogTrigger` default that context value to `true`, so a nested `<Dialog isDismissable={false}>` is an override. Three call sites in shipped source relied on it.

  The cause is general: a prop resolved as `prop ?? context ?? literal` probes as a plain default in a bare tree, because the literal wins when nothing supplies the context. Only `ItemAction`'s `theme` was classified correctly, and only because it happened to be the one prop with a matching condition. The fixtures now supply a differing value for each such prop, so the prover derives these skips itself and the sync guard re-proves them on every test run rather than trusting a hand-written note. A repo-wide audit for the pattern found no other affected component.

### Patch Changes

- [#1323](https://github.com/cube-js/cube-ui-kit/pull/1323) [`82616524`](https://github.com/cube-js/cube-ui-kit/commit/826165244c923627a036a66af386f5a8478986bb) Thanks [@tenphi](https://github.com/tenphi)! - `Item` themes: a disabled item now keeps showing whether it is selected. The `disabled` entry in every `outline`, `outline-2` and `clear` variant used to override `selected` outright, so a disabled segmented control — `RadioGroup type="button"` most visibly — rendered every option identically with no sign of which one was active. Each of those variants gains a `selected & disabled` state that paints the brand-tinted `accent-disabled-surface` chip and its paired label instead of the neutral one, across all six themes (`special` and `current` stay in their own white-alpha / `currentcolor` registers). `type="item"` rows are unchanged — they already keep brand identity in their disabled label and pair selection with a checkmark.

- [#1322](https://github.com/cube-js/cube-ui-kit/pull/1322) [`b56c0073`](https://github.com/cube-js/cube-ui-kit/commit/b56c0073e6eeb622f458cb017cf8c202c9e638d9) Thanks [@tenphi](https://github.com/tenphi)! - Make `no-redundant-default-prop` fire on compound aliases such as `<Radio.Group>`, which it silently ignored.

  The registry is keyed on the name each render fixture carries — the flat `RadioGroup` — while the rule resolves a JSX tag to its dotted path, `Radio.Group`. The lookup missed, so the entry only ever fired on the form nobody writes: every example in `RadioGroup.docs.mdx` uses `<Radio.Group>` / `<Radio.Tabs>`, and two genuinely redundant props in `RadioGroup.stories.tsx` went unreported. `Button.Split`, `Item.Action`, `Menu.Trigger` and `Input` had the same gap.

  `DefaultsRegistry` now carries an `aliases` map from alias path to canonical key, generated by walking the package exports and recording every path whose value **is the same object** as a covered component. Fixtures still name one export each; the 27 alias paths are derived, so adding a fixture needs no alias bookkeeping.

  Identity, not name shape, is what makes this safe. `Radio.Group` is `RadioGroup` itself and cannot behave differently, but `Radio.ButtonGroup` is `tasty(RadioGroup, { type: 'button' })` and `Radio.Tabs` is `tasty(RadioGroup, { type: 'tabs' })` — different objects with a different effective `type` default. A rule that normalised the dotted path by concatenating it would hand those two RadioGroup's entry and offer to strip a `type` that is not their default; identity skips them. Each alias is re-checked against the live exports on every test run, so a refactor that turns an alias into a wrapper fails instead of shipping a wrong entry.

  This is a missed-cleanup fix, not a correctness one — the rule was silent, never wrong. Unrelated to `VerifiedDefault.aliases`, which lists alternate spellings of a prop _value_ and stays hand-curated.

- [#1319](https://github.com/cube-js/cube-ui-kit/pull/1319) [`2a8d0b4a`](https://github.com/cube-js/cube-ui-kit/commit/2a8d0b4ad6e05b913a7aa6ca0eade56ff5e151ff) Thanks [@tenphi](https://github.com/tenphi)! - Fix `RadioGroup`'s documented `size` default, which was wrong in a way the lint rule acted on.

  `RadioGroup.docs.mdx` contradicted both itself and the implementation: the `## Properties` bullet said `(default: xsmall)` while its own prose said `medium`, and `Radio.tsx` resolves `size ?? contextSize ?? 'medium'`. The default is `medium`.

  That annotation is what seeds the `no-redundant-default-prop` registry, so the shipped rule claimed `<RadioGroup size="xsmall">` was redundant and offered to delete it — which silently resized the radios to `medium`. The prover could not catch the drift because `size` only reaches the DOM through the radios and a plain `type="radio"` radio renders identically at every size, so any documented value verified. The fixture now probes under `type="button"` and `type="tabs"` as well, which is what makes a wrong `size` value fail: restoring `xsmall` under the new conditions correctly downgrades the prop to `skip: 'conditional'` instead of passing as a verified default.

  Also corrects the tabs-mode size mapping table. It claimed `xlarge` maps to `large` and listed `xsmall` as passing through, but `Radio.tsx` maps only `large`, funnelling every other size through `RADIO_SIZE_MAP.medium` — so `xsmall`, `small`, `medium` and `xlarge` all collapse to `xsmall`.

## 0.162.0

### Minor Changes

- [#1317](https://github.com/cube-js/cube-ui-kit/pull/1317) [`1394b033`](https://github.com/cube-js/cube-ui-kit/commit/1394b033603366f4e5ebf372e8585462944276df) Thanks [@tenphi](https://github.com/tenphi)! - Calendar: pick a month or a year from a list instead of paging with arrows.

  - `Calendar` / `RangeCalendar` (and therefore `DatePicker`, `DateRangePicker`
    and `DateRangeSeparatedPicker`) now render the header month and year as
    buttons that open a month list and a year list. Opt out with
    `hasMonthYearNavigation={false}`.
  - `MonthPicker` and `QuarterPicker` gained the same year list behind the year in
    their header.
  - The period panels are now proper ARIA grids with full keyboard support: arrow
    keys roll over into the neighbouring year or decade, `PageUp`/`PageDown` page
    by year or decade, `Home`/`End` jump to the first or last selectable period,
    and `Escape` steps back one panel instead of closing the popover.
  - Day and period cells mark the cell containing today with a `current` modifier,
    and periods are disabled only when the whole period falls outside
    `minValue`/`maxValue`.
  - `PeriodPicker` no longer duplicates the field's label props onto its value
    text, describes its trigger with the selected value, honours `isReadOnly`, and
    truncates overlong custom `formatValue` output. Its placeholders and the new
    calendar labels are translated in all twelve locales.
  - `Calendar` passed its ref through without attaching it to the DOM; it now does.
  - `Popover` (every `DialogTrigger type="popover"`, so also `Select`-style
    fields, menus and the date pickers) only became keyboard-dismissable once its
    enter animation had settled, because it registered with React Aria's
    visible-overlay stack on the transition's `isOpen` rather than the trigger's.
    `Escape` pressed in the first frames after opening did nothing; it now closes
    the popover immediately.

## 0.161.0

### Minor Changes

- [#1315](https://github.com/cube-js/cube-ui-kit/pull/1315) [`d4c9691e`](https://github.com/cube-js/cube-ui-kit/commit/d4c9691ed41ecd0e3bc587a59c96356b78247a0a) Thanks [@tenphi](https://github.com/tenphi)! - Add `@cube-dev/ui-kit/probe` — DOM-pure helpers for tooling that inspects what a render produced.

  Answering "what HTML and CSS did this component tree actually generate?" is a recurring need for agents and dev tooling, and the pieces to do it correctly were either unreachable or easy to get subtly wrong.

  - `canonicalizeIds` / `canonicalizeClassNames` / `canonicalize` — normalise React and react-aria element IDs and tasty class-name hashes so two renders can be compared byte-for-byte. These already existed in `src/eslint-plugin/probe.tsx`, which is not part of the `./eslint-plugin` entry, so nothing outside this repo could import them. They now live in `src/probe/` and are re-exported from their old home.
  - `captureCss` / `splitRules` / `diffRules` — read the CSS a subtree caused, by capturing the empty harness, mounting, capturing again and subtracting. Scoping `getCSSTextForNode` to an inner wrapper is the obvious approach and is wrong: `<Root>` is the `PortalProvider` target, so Dialog / Menu / Tooltip / Select popups mount as its _siblings_ and drop out of the result entirely.
  - `captureCss` also collects the rules the CSS engine refused instead of suppressing them. jsdom _discards_ `@container style()` and `@property` rules rather than degrading them, so a jsdom-derived dump is incomplete — not merely unresolved — for components that use them, and a caller needs to be told.

  The entry is deliberately DOM-pure: it operates on an already-rendered node, so it adds no test-renderer dependency and carries no opinion about the provider stack, which is the part that genuinely differs per consumer.

  Also fixes the jsdom test setup's tasty warning filter, which matched `[tasty]` against tasty's `[Tasty]` and so had never suppressed anything.

## 0.160.0

### Minor Changes

- [#1313](https://github.com/cube-js/cube-ui-kit/pull/1313) [`773cb5b0`](https://github.com/cube-js/cube-ui-kit/commit/773cb5b090caeb2c7099f788b5ab3dd5aabba12f) Thanks [@tenphi](https://github.com/tenphi)! - Add a `current` type to `Item` (plus `Item.Action`, and by inheritance `ItemButton`) and to `Button`. Fill, border and label are derived from the inherited text color, so the element adopts the color of whatever container it sits in — alerts, banners, dark overlays, tooltips — with no `theme` to pick. The label stays fully opaque, and the type is theme-agnostic.

  The two components take the shape their neutral types take: on `Item` it matches the `item` type (no border, nothing painted at rest, the fill stepping in on hover/pressed/selected), while on `Button` it is a standalone chip (a resting `#current.03` fill inside a `#current.08` border).

### Patch Changes

- [#1310](https://github.com/cube-js/cube-ui-kit/pull/1310) [`264dca74`](https://github.com/cube-js/cube-ui-kit/commit/264dca74787640b449f9b30b493af5e35284212a) Thanks [@tenphi](https://github.com/tenphi)! - Fix `Disclosure` trigger corners in the `card` shape: the trigger now matches the card's inner radius while collapsed and rounds only its top corners while expanded, and the change is animated. The animation follows `transitionDuration` so the corners stay in step with the panel.

  Fix `Disclosure` overflowing a flex or grid parent. The root now opts out of the automatic minimum size, so wide panel content (a code block, a table) is clipped by the panel rather than stretching the whole disclosure past its parent — `width="max 100%"` is no longer needed at the call site. Growing to fill a row flex parent remains the caller's decision via `flexGrow`.

- [#1311](https://github.com/cube-js/cube-ui-kit/pull/1311) [`aa3fd0b8`](https://github.com/cube-js/cube-ui-kit/commit/aa3fd0b8ad0ec5eed7c3e516cb6a4c8fca4e7a36) Thanks [@tenphi](https://github.com/tenphi)! - `Board`: a marquee (lasso) drag no longer selects text under it. Dragging a band across widgets used to paint a native text selection and leave stray highlighted text behind once the band was gone. The board carries a `marquee` modifier (`data-marquee`) for the length of the gesture.

- [#1311](https://github.com/cube-js/cube-ui-kit/pull/1311) [`aa3fd0b8`](https://github.com/cube-js/cube-ui-kit/commit/aa3fd0b8ad0ec5eed7c3e516cb6a4c8fca4e7a36) Thanks [@tenphi](https://github.com/tenphi)! - `Board`: widgets a marquee (lasso) currently covers now preview the selection while the pointer is still down, instead of only lighting up on release. They carry a new `pre-selected` modifier (`data-pre-selected`) — the selected edge with its ring dimmed — which is restylable exactly like `selected` and is never set on a widget that is already selected.

- [#1311](https://github.com/cube-js/cube-ui-kit/pull/1311) [`aa3fd0b8`](https://github.com/cube-js/cube-ui-kit/commit/aa3fd0b8ad0ec5eed7c3e516cb6a4c8fca4e7a36) Thanks [@tenphi](https://github.com/tenphi)! - `Board`: a multi-widget selection now moves as one rigid block for the whole drag, and displaces the widgets standing wherever it lands instead of being pushed around by them. Previously, dragging a group **up** could leave it where it was while only some of the widgets above it slid down, and members with different neighbours above them ended up on different rows — letting an unrelated widget (a full-width divider, for example) land between them. Dragging a group **sideways** was worse: the group itself sank below the widgets it was supposed to move aside, which made those widgets look pinned in place. Members keep their exact offsets until the drag ends, at which point the board compacts as usual.

## 0.159.0

### Minor Changes

- [#1305](https://github.com/cube-js/cube-ui-kit/pull/1305) [`74630ba1`](https://github.com/cube-js/cube-ui-kit/commit/74630ba166fa4e052a41964bb4fe08731f2c05a1) Thanks [@tenphi](https://github.com/tenphi)! - **DataTable**: column reordering. `isColumnReorderable` lets a user drag a header
  sideways or move the focused column with `Alt`+`←` / `→`; clicking still sorts
  and the resize handle still resizes. `columnOrder` / `defaultColumnOrder` /
  `onColumnOrderChange` work with or without dragging, so a column manager
  elsewhere in the page can drive the order on its own, and `storageKey` now
  persists the order alongside the widths.

  Structural and pinned columns stay put — `pin` is already the ordering authority
  for a pinned column — and a single column opts out with `isReorderable: false`.
  A stale order is safe: unknown keys are ignored, and a column missing from the
  list lands after the neighbour it had in `columns` rather than at the end.

- [#1305](https://github.com/cube-js/cube-ui-kit/pull/1305) [`74630ba1`](https://github.com/cube-js/cube-ui-kit/commit/74630ba166fa4e052a41964bb4fe08731f2c05a1) Thanks [@tenphi](https://github.com/tenphi)! - **DataTable**: `rowSize` sets the row height to a named step — `small` 28px,
  `medium` 32px, `large` 40px. It moves the rows only: the header keeps answering
  to `size`, so a denser body no longer means reaching for `size` and dragging the
  header down with it.

  Unset, the height comes from `size` exactly as before, so nothing changes for
  existing tables. `rowHeight` still wins when an exact pixel value is needed.

- [#1305](https://github.com/cube-js/cube-ui-kit/pull/1305) [`74630ba1`](https://github.com/cube-js/cube-ui-kit/commit/74630ba166fa4e052a41964bb4fe08731f2c05a1) Thanks [@tenphi](https://github.com/tenphi)! - **DataTable, ItemTable**: add a built-in column menu. A column exposes one
  through `header.menu`, opened from a `⋮` trigger in the header, by right-click,
  or with Shift+F10 — `columnContextMenu` picks which of those surfaces are live.
  The pressed key comes back through `header.onMenuAction` and then
  `onColumnMenuAction(action, columnKey)`, as written and without React's `.# @cube-dev/ui-kit
  prefix, so the menu's contents stay entirely the consumer's.

  Sorting is the one thing the table knows how to do itself, so the reserved keys
  `sort-asc`, `sort-desc` and `clear-sort` are labelled, disabled when they would
  do nothing, and applied before the consumer hears about them. `columnSortMenu()`
  returns those items ready to drop into `header.menu`.

  Also fixes `isMenuEmpty` so an empty fragment counts as an empty menu, which is
  the shape a conditionally-assembled `rowMenu` or `header.menu` produces — such a
  menu now renders no trigger instead of one that opens nothing.

- [#1305](https://github.com/cube-js/cube-ui-kit/pull/1305) [`74630ba1`](https://github.com/cube-js/cube-ui-kit/commit/74630ba166fa4e052a41964bb4fe08731f2c05a1) Thanks [@tenphi](https://github.com/tenphi)! - **DataTable, ItemTable**: per-column adaptive colors. `column.color` takes a
  palette theme name (`'success'`), any CSS color, a `{ hue, saturation }` seed, or
  a `{ fill, text }` pair for full manual control. Everything but the last is
  _derived_: only the hue and saturation are kept, and the tone ramp plus an
  `AA`/`AAA` text floor are re-solved per color scheme — so a tinted column stays
  readable in light, dark and high contrast without the caller checking.
  `column.colorScope` narrows it to any of `header` / `body` / `totals`.

  Row banding survives inside a tinted column: the tint carries its own band one
  tone step away, so the stripe still reads down the column instead of being
  painted over.

  **New**: `useColorTheme(config)` / `getColorTheme(config)` build an adaptive
  mini-theme from a hue at runtime and name it by a hash of its config, so every
  component asking for the same color shares one global token injection. Also
  exports `colorThemeSeed(color)` for the hue/saturation of a color.

- [#1305](https://github.com/cube-js/cube-ui-kit/pull/1305) [`74630ba1`](https://github.com/cube-js/cube-ui-kit/commit/74630ba166fa4e052a41964bb4fe08731f2c05a1) Thanks [@tenphi](https://github.com/tenphi)! - **DataTable, ItemTable**: the sort indicator is now Tabler's narrow arrow rather
  than a chevron — `ArrowNarrowUpIcon` for ascending, `ArrowNarrowDownIcon` for
  descending. Both are also exported for use elsewhere.

  The descending state renders the real down arrow instead of flipping the up one
  with a transform, so the glyph is always the one Tabler drew.

### Patch Changes

- [#1305](https://github.com/cube-js/cube-ui-kit/pull/1305) [`74630ba1`](https://github.com/cube-js/cube-ui-kit/commit/74630ba166fa4e052a41964bb4fe08731f2c05a1) Thanks [@tenphi](https://github.com/tenphi)! - **DataTable, ItemTable**: a sortable header now previews its sort arrow. Hovering
  or keyboard-focusing a sortable column fades the arrow in at 40%, pointing the
  way a press would sort it; pressing it makes the arrow solid, and it stays solid
  once the pointer leaves. Previously a sortable column looked identical to a
  non-sortable one until it was already sorted.

  The arrow keeps its slot throughout, so nothing shifts, and a non-sortable column
  still has no arrow.

- [#1305](https://github.com/cube-js/cube-ui-kit/pull/1305) [`74630ba1`](https://github.com/cube-js/cube-ui-kit/commit/74630ba166fa4e052a41964bb4fe08731f2c05a1) Thanks [@tenphi](https://github.com/tenphi)! - **ItemTable, DataTable**: stories no longer turn sorting on behind your back.

  Both shared story fixtures marked every column `isSortable: true`, so all 15
  `DataTable` stories and every `ItemTable` story rendered clickable headers with
  hover affordances — including `Default`, which is where people go to learn what
  the component does without configuration. Sorting is opt in per column, so those
  stories were showing the opposite of the default.

  The fixtures are now plain, and the stories that are actually about sorting use
  an explicit `SORTABLE_COLUMNS`.

- [#1305](https://github.com/cube-js/cube-ui-kit/pull/1305) [`74630ba1`](https://github.com/cube-js/cube-ui-kit/commit/74630ba166fa4e052a41964bb4fe08731f2c05a1) Thanks [@tenphi](https://github.com/tenphi)! - **ItemTable, DataTable**: correct the `isSortable` documentation. It read
  `@default true`, which was never what the code did — `TableView` requires
  `isSortable === true` before a header becomes a control at all, so sorting is
  opt in per column and a table with no sortable column has inert headers.

  Adds the pattern most lists actually want, which had no story: a fixed order the
  user cannot change, via `sortMode="client"` with a `sort` and no sortable
  column. `sortMode` has to be explicit there — left to default it resolves to
  `'off'` when nothing is sortable, and a `sort` prop alone sorts nothing.

  Also documents `ItemTable`'s column-menu props, and adds a `DataTable` story for
  the query-results layout: pagination off, footer slots in its place, and a
  tighter `.5x` footer.

- [#1305](https://github.com/cube-js/cube-ui-kit/pull/1305) [`74630ba1`](https://github.com/cube-js/cube-ui-kit/commit/74630ba166fa4e052a41964bb4fe08731f2c05a1) Thanks [@tenphi](https://github.com/tenphi)! - **DataTable, ItemTable**: resizing a column no longer moves its neighbours.

  A column with no explicit width is `flex: 1` and shares the leftover space.
  Resizing made only the dragged column fixed, leaving every other one in the flex
  pool to re-split a leftover that had just changed — so dragging one divider
  resized all of them, including columns to the _left_ of the handle. Dragging a
  column by +8px measurably took 3px off each of the other three.

  Every column is now frozen at its current width when a drag starts, so the drag
  changes exactly one. Columns after it are pushed along and the table grows or
  shrinks, rather than the neighbours absorbing the difference.

- [#1308](https://github.com/cube-js/cube-ui-kit/pull/1308) [`82306d62`](https://github.com/cube-js/cube-ui-kit/commit/82306d62cf6c5264566a11fd4b03ab34978070a4) Thanks [@tenphi](https://github.com/tenphi)! - `Item`, `Button`: show the tooltip while the element is disabled, and stop putting the native
  `disabled` attribute on elements that cannot carry it.

  A tooltip on a disabled control is usually where the reason for being unavailable is written, but
  browsers do not dispatch mouse events on elements carrying the native `disabled` attribute, so the
  hover that opens the tooltip never arrived. What a disabled `Button` did instead was rely on a
  quirk: Chromium still delivers _pointer_ events to a natively disabled control, so the tooltip
  opened there and nowhere else — not on a fallback to mouse events, and not under test. `Item` had
  it worse, since it also set the attribute on whatever it rendered — a `div` or an `li` in most
  cases, where it is invalid markup that only got in the way. When such an element has a tooltip that
  can open, the disabled state now reaches the DOM as
  `aria-disabled="true"` instead, and the element is kept inert by hand: activation handlers are
  dropped and clicks (including the ones Enter and Space produce) do nothing, so `onPress` / `onClick`
  stay silent and a `submit` button no longer submits its form. Such an element stays in the tab
  order, so keyboard users can focus it and read the tooltip too.

  Nothing changes for a disabled element without a tooltip: a `Button`, `ItemButton`, or `Item`
  rendered as a form control keeps the native attribute. A disabled `Item` that is not a form control
  does become inert, though — until now the attribute it carried did nothing there, so handlers passed
  to it still ran.

  Three related fixes come with it: a `Button` rendered as a link (`to`) is now announced as disabled
  through `aria-disabled` — it previously had no accessible disabled state at all, only an invalid
  `disabled` attribute on the anchor; `Item` now treats a `disabled` prop as an alias of `isDisabled`
  rather than letting it overwrite what the component decided; and `ItemTable`'s `disabledTooltip` for
  a bulk action reaches the user, which it could not while the button was natively disabled.

## 0.158.0

### Minor Changes

- [#1229](https://github.com/cube-js/cube-ui-kit/pull/1229) [`c80f22b3`](https://github.com/cube-js/cube-ui-kit/commit/c80f22b3a33698cf4a67f7545145caa5f89a0a88) Thanks [@tenphi](https://github.com/tenphi)! - Make the pastel palette the default: the app seed moves to saturation 100 with
  `pastel: true`, producing a softer, more even spread across hues.

  Both are `PaletteConfig` defaults rather than a rewritten recipe, so anything that
  already tunes the palette at runtime keeps working and can opt back out with
  `{ saturation: 80, pastel: false }`.

  The `code-*` syntax family is unaffected. It answers to its own seed, which now
  reads a separate `DEFAULT_CODE_SATURATION` (still 80) instead of sharing
  `DEFAULT_SATURATION`; sharing it would have pulled syntax colors to 100 as a side
  effect of moving the app seed. `pastel` was already held off the code theme.

## 0.157.3

### Patch Changes

- [#1304](https://github.com/cube-js/cube-ui-kit/pull/1304) [`79cef50c`](https://github.com/cube-js/cube-ui-kit/commit/79cef50cbf3dd2b30e24de28b917a3b328b3f770) Thanks [@tenphi](https://github.com/tenphi)! - `no-redundant-default-prop`: cover the defaults components set as styles.

  `<Space gap="1x">` restates what `Space` already does, and the rule did not notice. Two
  independent gaps had to line up for that, and both are fixed here — the registry grows from
  401 proven defaults to 441.

  **The docs parser only read one of the two default sections.** A component's tasty style
  defaults are documented under `### Style Defaults` as `` - `gap` — `1x` ``, not as a
  `## Properties` bullet with a `(default: …)` annotation, so all 30 components with such a
  section contributed nothing. Those styles are defaults in every sense that matters here:
  ui-kit components forward style props, so passing one restates the component's own value.
  Bullets carrying a conditional note — `` `flow` — `row` (switches to `column` when
`direction="vertical"`) `` — are skipped rather than probed, since the note is an explicit
  statement that the value depends on something the probe may not vary.

  **The probe compared class names it should have ignored.** Tasty derives its class hash from
  the _input_ style object rather than the CSS it produces, so `gap: true` (what `Space` sets)
  and `gap: '1x'` (what the prop passes) emit byte-identical rules under different class names.
  The differential render therefore reported a genuine redundancy as "differs", and the prop
  was recorded as unverified instead of becoming a candidate. Class names are now canonicalised
  the same way React's generated IDs already were: positional placeholders assigned in order of
  first appearance, so an extra, missing or reordered class still compares unequal and only the
  arbitrary hash is normalised away.

  Every new entry is a style prop, so all of them are optional — this cannot repeat the
  `ResizablePanel.direction` problem, where the rule removed a prop that was typed required.

- [#1304](https://github.com/cube-js/cube-ui-kit/pull/1304) [`79cef50c`](https://github.com/cube-js/cube-ui-kit/commit/79cef50cbf3dd2b30e24de28b917a3b328b3f770) Thanks [@tenphi](https://github.com/tenphi)! - Ship `tasty.config.ts` to consumers, and stop `no-redundant-default-prop` breaking `ResizablePanel` call sites.

  `tasty.config.ts` was missing from the package's `files` list, so it never reached the tarball and
  `extends: '@cube-dev/ui-kit'` in a consumer's own tasty config silently resolved to nothing. The
  ESLint plugin's token-existence rules then reported every real token (`#border`, `#surface`,
  `#dark`) as unknown — around 660 phantom findings in one downstream app alone. The config also now
  declares `importSources`, since consumers import `tasty` from this package rather than from
  `@tenphi/tasty` and the plugin only inspects calls it can trace to a tracked import. It unions with
  the parent config's list, so this package's own `@tenphi/tasty` imports stay covered.

  `CubeResizablePanelProps.direction` is now optional. It was typed required even though both
  `ResizablePanel` and `Handler` destructure it as `direction = 'right'`, so the defaults registry
  recorded that runtime default and the rule removed explicit `direction="right"` from consumer call
  sites, which then failed to typecheck. The type now agrees with the implementation and the rule's
  advice is actionable.

  The lint fixture is why this was not caught here: it rendered
  `<ResizablePanel direction="right" {...props} />`, hardcoding the prop purely to satisfy the
  required type. The probe proves a default by rendering with and without the prop, so a hardcoded
  value sits in both renders, they match, and the prop is recorded as defaulted whether it is or not.

  A new `fixture-hygiene` test now fails on that shape anywhere in the fixture list. It caught two
  more: `FilterPicker` hardcoded `selectionMode="single"` and `GridProvider` hardcoded `columns={2}`.
  Both happened to be correct, but neither was proven. All three render bare now, and the registry
  output is unchanged — so those defaults are proven rather than assumed.

## 0.157.2

### Patch Changes

- [#1302](https://github.com/cube-js/cube-ui-kit/pull/1302) [`a850f19c`](https://github.com/cube-js/cube-ui-kit/commit/a850f19cf757fd0c2a3c0ddfc55e9631b7456c89) Thanks [@tenphi](https://github.com/tenphi)! - `DisplayTransition`: finish the collapse when the flow is interrupted one frame before it starts,
  so `Disclosure` can no longer render an open panel under a collapsed header.

  Hiding is a two-step flow: the main effect sets the internal `exit-pending` phase, and the
  `[phase]` effect then schedules the double-rAF that advances it to `exit` and on to `unmounted`.
  Anything that re-ran the main effect while `exit-pending` was still on screen cancelled that rAF
  — and because `phase` had not changed, the `[phase]` effect never re-ran to replace it. The
  component was stranded in `exit-pending`, which reports as `entered`: the content stayed at full
  height indefinitely while `isShown` was already `false`, recovering only on the next toggle. The
  pending exit is now re-armed by whoever cancels it, mirroring how the enter flow already behaved.

  `Disclosure` is the one consumer that changes `transitionDuration` at runtime, so it is where this
  surfaced: a caller that disables the animation on the same event that collapses the panel — for
  example `transitionDuration={isBusy ? 0 : undefined}` — hit it whenever the two landed in separate
  renders. The trigger read as collapsed while the panel below it stayed fully expanded.

  Also adds a browser test tier for `DisplayTransition` and `Disclosure`. The
  `duration === undefined` path, which times the exit off the element's own `transitionend` and is
  what most consumers use, could not be tested under jsdom — with no layout, transition events never
  fire and the fallback timer always won — and `Disclosure`'s `height: 0 → max-content` animation has
  no measurable height there either.

## 0.157.1

### Patch Changes

- [#1299](https://github.com/cube-js/cube-ui-kit/pull/1299) [`53164987`](https://github.com/cube-js/cube-ui-kit/commit/531649877a058a8d07a0f4f4d6ffc520f1ed62d9) Thanks [@tenphi](https://github.com/tenphi)! - `Board`: keep a multi-select group contiguous when compaction reorders it, and add `extraRows`.

  Dragging a selected group past other widgets on a compacting board could split it — the widgets
  it passed were packed _between_ the group's members, because compaction sorts every item by
  `(y, x)` and packs each one independently. The group is now compacted as a single consecutive
  run, with the displaced widgets landing past it. Gravity still wins: the block is never held in
  mid-air, and the result is unchanged for every layout that was already correct.

  The new `extraRows` prop keeps N empty grid rows below the content. A board hugs its content, so
  once the grid fills up there is no empty space left to start a marquee selection in — and none to
  drop a widget past the end of the board either. `extraRows` reserves a band for both; grid lines
  paint over it so it reads as board rather than page background.

## 0.157.0

### Minor Changes

- [#1296](https://github.com/cube-js/cube-ui-kit/pull/1296) [`4fc58aec`](https://github.com/cube-js/cube-ui-kit/commit/4fc58aecc896f39a3caecd673f35650d8f4ce391) Thanks [@tenphi](https://github.com/tenphi)! - Keep the caret in place in `TextInput`, `TextArea`, `PasswordInput` and `SearchInput` when the
  controlled value comes back late.

  A controlled `<input>` renders whatever string its parent hands it. If the parent hands back the
  pre-keystroke string — because its state arrives through a store that publishes a render late, a
  debounce, or a deferred update — React writes that stale string into the DOM node, and a native
  `value` assignment collapses the selection. Typing in the middle of a field threw the caret to the
  end. The text still landed a render later, so it read as a caret bug rather than a data-flow one.

  These four fields now hold the typed text locally until the parent catches up. `onChange` still
  fires once per keystroke with the full value, so nothing downstream changes: no debouncing, no
  commit-on-blur, no coalesced calls. An incoming `value` is adopted whenever it is a genuine change
  from the parent — an undo, a reset, a transformed string, another record — and on blur the parent's
  value takes over again.

  Components that already own their typed text are untouched: `NumberInput`, `ComboBox`,
  `SearchComboBox`, `FilterListBox`, `CommandMenu`, `CommandTextArea`, `ColorPicker` and
  `InlineInput`.

  Two additions to the public API:

  - `useBufferedValue(value, onChange, options)` — the hook behind it, exported for controls that
    own their own input. It is generic, and `options.getKey` lets non-string values (an array of
    colour stops rebuilt on every emit) be matched by signature rather than identity.
  - `isBuffered` on the four fields — set it to `false` for a caller that must see the field snap
    back to its own `value` the instant it declines a keystroke.

  ```tsx
  // A parent whose state arrives a render late no longer fights the caret.
  <TextInput value={spec.title} onChange={(title) => updateSpec({ title })} />
  ```

- [#1293](https://github.com/cube-js/cube-ui-kit/pull/1293) [`6696d7fe`](https://github.com/cube-js/cube-ui-kit/commit/6696d7feb6cccdb2cab9fc4c7cdaae7ab0da9d6d) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** rename `ColorPicker` to `ColorInput`, and give the `ColorPicker` name to a new trigger-only component.

  The component released in 0.156.0 as `ColorPicker` is a text field — a swatch, an editable color string, and a popover trigger. That is an input, and it is now called `ColorInput`. Its API is unchanged: rename the import and the `CubeColorPickerProps` type (now `CubeColorInputProps`), and everything else works as before.

  ```diff
  -import { ColorPicker } from '@cube-dev/ui-kit';
  -<ColorPicker label="Brand" format="oklch" formatMode="derive" />
  +import { ColorInput } from '@cube-dev/ui-kit';
  +<ColorInput label="Brand" format="oklch" formatMode="derive" />
  ```

  Note that this is a silent break rather than a type error: `<ColorPicker value onChange label />` still compiles, but now renders a button instead of a text field.

  `ColorPicker` is now a swatch button that opens the same popover, matching what `Picker` means elsewhere in the kit — a trigger plus an overlay, with no text entry. It shows the color as a swatch and spells it out beside it; `children` replaces that label, and `children={null}` leaves the swatch on its own for toolbars and dense tables. It has no `formatMode`, since there is no text to reconcile.

  ```jsx
  <ColorPicker label="Series color" value={color} onChange={setColor} />
  <ColorPicker aria-label="Series color" value={color} onChange={setColor}>{null}</ColorPicker>
  ```

  The color model, the three editing spaces and the popover are shared by both, so `format`, `defaultSpace`, and every notation they read behave identically. `COLOR_FORMATS`, `COLOR_SPACES`, `ColorPickerFormat` and `ColorPickerSpace` keep their names.

- [#1293](https://github.com/cube-js/cube-ui-kit/pull/1293) [`6696d7fe`](https://github.com/cube-js/cube-ui-kit/commit/6696d7feb6cccdb2cab9fc4c7cdaae7ab0da9d6d) Thanks [@tenphi](https://github.com/tenphi)! - Add `ColorSwatchGroup` — a grid of color swatches, one of which can be selected. It is the palette half of choosing a color, where `ColorPicker` is the freeform half.

  Colors go in as data rather than as children, so the API reads like `Picker` rather than `RadioGroup`, though a radio group is what it is underneath: one tab stop, arrow keys between swatches.

  ```jsx
  <ColorSwatchGroup
    label="Brand color"
    colors={["#7a4dbf", "#26fcb2", { color: "#ff0000", label: "Danger" }]}
    columns={4}
    value={color}
    onChange={setColor}
  />
  ```

  Swatches are keyed by their canonical hex, so the same color written two ways collapses into one entry — equivalent colors would otherwise make selection ambiguous. That same matching decides which swatch a value selects, so `value` need not use the notation the swatch was written in.

  `allowCustom` appends a `ColorPicker` for colors outside the set, showing the current color whenever it is not one of the swatches.

  `ColorSwatch` is exported too, for showing a color without a control around it. It takes direct style props, so `<ColorSwatch color="#7a4dbf" radius="round" />` works. `ColorSwatchGroup` and `ColorPicker` both accept the outer and block style props, so `radius`, `border`, `padding` and `shadow` apply directly.

  The selected swatch is marked the way React Aria marks it: two rings drawn _inside_ the swatch, one in `#surface-text` and one in `#surface`. A single ring in one color vanishes against a swatch of that color — an accent ring on an accent-colored swatch — while two tones that flip with the color scheme contrast against anything, and drawing them inset keeps the swatch's footprint fixed.

  `ColorPicker` gains `swatches` and `swatchColumns`, which put a palette under the editor in its popover. The group drops `allowCustom` there — the escape hatch is itself a `ColorPicker`, so offering it inside one would nest popovers without end. That is enforced through context rather than documented, so the recursion cannot be written by hand either.

- [#1289](https://github.com/cube-js/cube-ui-kit/pull/1289) [`c7c85799`](https://github.com/cube-js/cube-ui-kit/commit/c7c8579958fc683f8b69b0c2b10f71953efdcd1c) Thanks [@tenphi](https://github.com/tenphi)! - Remove `FileTabs`. Use `Tabs` instead.

  `FileTabs` was an editor-style tab bar with close buttons and dirty-state dots.
  Its `FileTabProps` has carried `@deprecated consider using <Tabs /> instead`
  since before the Glaze migration. Cube Cloud — the component's only known
  consumer — moved `FilesEditor` onto `Tabs` in October 2025 and has had no
  reference to it since.

  Removed from the public API: the `FileTabs` component (with its
  `FileTabs.TabPane` subcomponent) and the `CubeFileTabProps` type.

  ```diff
  -<FileTabs defaultActiveKey="1" onTabClose={(key) => removeTab(key)}>
  -  <FileTabs.TabPane id="1" title="index.ts" />
  -  <FileTabs.TabPane id="2" title="styles.css" />
  -</FileTabs>
  +<Tabs defaultActiveKey="1" onDelete={(key) => removeTab(key)}>
  +  <Tabs.Panel key="1" title="index.ts" />
  +  <Tabs.Panel key="2" title="styles.css" />
  +</Tabs>
  ```

  The close button is the main behaviour to port: on `Tabs` it is `onDelete`, and
  passing it is what makes the buttons appear (`onTabClose` on `FileTabs`).
  `Tabs` has no built-in equivalent of `isDirty` — render the unsaved indicator
  into the tab's `title` or `actions`, which is what Cube Cloud's `FilesEditor`
  does.

- [#1295](https://github.com/cube-js/cube-ui-kit/pull/1295) [`0bc4113d`](https://github.com/cube-js/cube-ui-kit/commit/0bc4113dde86bba41b6fdc57190f3511b8a8d4f3) Thanks [@tenphi](https://github.com/tenphi)! - Add the `c3` typography preset.

  `c3` extends the uppercase caption scale one step below `c2`: 11px / 16px line
  height, 600 weight, `0.02em` tracking, uppercase. It is the size used for table
  column headers, where `c2` is a touch heavy against 14px body text.

  The caption scale now reads `c1` (14px) → `c2` (12px) → `c3` (11px).

- [#1295](https://github.com/cube-js/cube-ui-kit/pull/1295) [`0bc4113d`](https://github.com/cube-js/cube-ui-kit/commit/0bc4113dde86bba41b6fdc57190f3511b8a8d4f3) Thanks [@tenphi](https://github.com/tenphi)! - Add `ItemTable`, `DataTable` and `Pagination`.

  Two tables over one shared engine, replacing the ag-grid wrappers Cube Cloud
  carries today. They keep the same names, so migration is mechanical, and drop
  the `Omit<AgGridReactProps, …>` intersection that made every ag-grid option
  public API.

  **`ItemTable`** — lists of records that get acted on. Sorting, row selection
  with a bulk action bar, row links and a row menu, a toolbar with client or
  server search, client/server pagination or infinite scroll, column resize and
  pinning, row reordering and drop-onto-row, virtualization, and per-row visuals
  through `getRowProps`.

  **`DataTable`** — query results. The same engine with an analytical grid's
  defaults rather than a list's: `t4` type, `small` density, banded rows,
  resizable columns and column rules, all on by default. What is genuinely
  different is multi-column sorting whose array order is the precedence, pinned
  totals that sit outside sorting and paging, continuous row numbers, and
  rectangular cell selection with `⌘/Ctrl+C` copying the block as TSV and as an
  HTML table so spreadsheets keep the cell boundaries.

  **`Pagination`** and `usePagination`, which the kit did not have. `type="numbers"`
  is the default deliberately: Cloud's builds a `Select` of every page, which is a
  thousand collection items per render at 100k rows.

  Neither table knows anything about Cube. Measures, dimensions, pivots and
  drill-downs arrive as ordinary columns, `render` output and
  `column.header.menu` content, which is what keeps Cloud's column-header menu in
  Cloud.

  Built on a native `<table>`: sticky pinned columns need a cell's containing
  block to be the scrollport, and a grid item's is its own grid area — which is
  why a div-and-CSS-grid design cannot have them without ag-grid-style flex lanes.
  Header and body then agree through `<colgroup>` with nothing to sync.

  Some behaviour worth knowing without reading the source:

  - A refresh fades the table, header included, and sweeps a band of lower
    opacity across it rather than covering the rows with a spinner — the previous
    result stays readable, which is the point of keeping it on screen.
  - A sort slides rows to their new positions over 120ms, so a row can be followed
    to where it went. Only a reorder animates: if the rows keep their relative
    order the table never moves, however much the layout shifts underneath them —
    so mounting, resizing and filtering are all silent.
  - Infinite scroll starts fetching a screen before the end and holds the scroll
    height with a batch-sized run of skeleton rows, so scrolling is not
    interrupted and nothing lurches when the rows land.
  - Both animations respect `prefers-reduced-motion`.
  - Selection survives sorting and paging: it is keyed, and a cell range is stored
    as two corners re-resolved against the current order.

  `DraggableCollection` gains `onItemDrop`, `shouldAcceptItemDrop` and
  `renderPreview`, so a drag preview can be a React node instead of markup written
  into `innerHTML`.

- [#1291](https://github.com/cube-js/cube-ui-kit/pull/1291) [`90e86d48`](https://github.com/cube-js/cube-ui-kit/commit/90e86d483825bb2ba64da9cb5c258f14a10efa74) Thanks [@tenphi](https://github.com/tenphi)! - Export `IconSwitch` (and its `CubeIconSwitchProps` type) from the package root.

  `IconSwitch` cross-fades between icons when its children change — the animated
  icon swap used inside buttons and items. It already had a stories file and a
  published docs page under `Helpers/IconSwitch`, and `src/components/helpers/index.ts`
  exported it, but that barrel is not re-exported from `src/index.ts` — only
  `DisplayTransition` was pulled through. So the component was publicly documented
  while being impossible to import.

  ```tsx
  import { IconSwitch } from "@cube-dev/ui-kit";

  <IconSwitch>{isLoading ? <LoaderIcon /> : <CheckIcon />}</IconSwitch>;
  ```

### Patch Changes

- [#1297](https://github.com/cube-js/cube-ui-kit/pull/1297) [`39c49438`](https://github.com/cube-js/cube-ui-kit/commit/39c494383cf55a0e9201489b7deb01712a67f63a) Thanks [@tenphi](https://github.com/tenphi)! - Declare `isBuffered` on the four fields that implement it rather than on the shared
  `CubeTextInputBaseProps`.

  `TextInput`, `TextArea`, `PasswordInput` and `SearchInput` buffer their value; `NumberInput` and
  `CommandTextArea` are built on the same base type but keep their own text and never read the prop.
  Declaring it on the base put it in their declared surface too. It now comes from a
  `CubeBufferedValueProps` mixin, exported alongside the base props, so a field built on that base in
  future doesn't inherit a flag it ignores.

  Type-level only — no runtime change, and no behaviour change for the four fields.

- [#1298](https://github.com/cube-js/cube-ui-kit/pull/1298) [`e2c583dc`](https://github.com/cube-js/cube-ui-kit/commit/e2c583dc02d74fc265299920eaef170e985a0b41) Thanks [@solarrust](https://github.com/solarrust)! - Fixed `Picker` and `FilterPicker` with `disallowEmptySelection` in single selection mode: re-selecting the already-selected item (by click or Enter) now closes the popover without firing `onSelectionChange`, matching the react-aria Select behavior. Previously the popover stayed open and no event fired at all.

  Without `disallowEmptySelection` the behavior is unchanged: re-selecting the current item still deselects it and fires `onSelectionChange(null)`.

  `ListBox` and `FilterListBox` now expose the `allowDuplicateSelectionEvents` prop (React Stately pass-through) that the fix is built on.

- [#1295](https://github.com/cube-js/cube-ui-kit/pull/1295) [`0bc4113d`](https://github.com/cube-js/cube-ui-kit/commit/0bc4113dde86bba41b6fdc57190f3511b8a8d4f3) Thanks [@tenphi](https://github.com/tenphi)! - Fix `useContextMenu` opening its popover far from the pointer.

  The hook positions an invisible anchor at the click coordinates, but rendered it
  wherever the consumer placed `rendered` — so those coordinates resolved against
  whichever positioned ancestor happened to enclose it, and the menu opened one
  ancestor-origin away from the click. `Tree` showed this too.

  The anchor now sits in a zero-size `position: fixed` host portalled to `body`.
  `fixed` makes the containing block's origin the viewport, and the portal keeps
  it clear of transformed ancestors, which capture `fixed` — a virtualized row is
  usually translated, so the fixed host alone would still be anchored to the row.
  Coordinates are now computed in viewport space to match.

## 0.156.0

### Minor Changes

- [#1287](https://github.com/cube-js/cube-ui-kit/pull/1287) [`946f6b85`](https://github.com/cube-js/cube-ui-kit/commit/946f6b8570acd63d97d9e9ba8ebf91459e315e48) Thanks [@tenphi](https://github.com/tenphi)! - Add `ColorPicker` — a form-attachable color input. The field shows the current color as a swatch, accepts hex, `rgb()`, `hsl()`, `okhsl()`, `okhst()` and `oklch()` text, and opens a popover where the color can be tuned on three axes: HST (OKHST hue/saturation/tone), LCH (OKLCH lightness/chroma/hue) or RGB. Every conversion runs through Glaze, so the value is always a real, in-gamut color.

  `formatMode` controls how the text relates to the value: `forced` (default) rewrites the text in `format`, `derive` keeps the notation the user typed but normalizes the value, and `free` passes the text through verbatim after verifying it parses. Also adds a `PipetteIcon`.

- [#1286](https://github.com/cube-js/cube-ui-kit/pull/1286) [`272a9e9b`](https://github.com/cube-js/cube-ui-kit/commit/272a9e9bc424b8b09be268640ff81be016540c9a) Thanks [@tenphi](https://github.com/tenphi)! - Add widget selection and rigid group movement to `Board`.

  Set `selectionMode="single" | "multiple"` and read the selection with
  `selectedKeys` / `defaultSelectedKeys` / `onSelectionChange` (keys are layout item
  ids, always returned in layout order).

  Pressing a widget selects it on pointer-down and arms a drag of the selection —
  selecting and grabbing are one gesture, so move the pointer and it drags, stay
  still and it was only a selection. <kbd>Shift</kbd> (or <kbd>Cmd</kbd>/
  <kbd>Ctrl</kbd>) toggles membership, dragging from empty canvas lassos
  (`allowMarqueeSelection`), <kbd>Space</kbd> toggles the focused widget, and
  <kbd>Escape</kbd> clears.

  Selection behaves like focus: it tracks what the user is working with and moves on
  as soon as they touch something else — pressing another widget makes that the
  selection, and pressing an interactive control inside a widget or moving focus off
  the board drops it entirely.

  With `"multiple"`, dragging any selected widget moves the whole selection as a
  rigid block that reflows by the board's own rules — the same compaction a single
  widget gets, so a group can never be parked in empty space on a `vertical` board
  and the widgets around it close the gap in the same frame. Every widget travels by the same delta, the group clamps against the
  grid edge as a unit instead of collapsing into it, a frame that cannot be placed
  is rejected outright rather than partially applied, and the move commits through a
  single `onLayoutChange`. Arrow keys move the group too. `BoardInteractionInfo`
  gains `items`, `oldItems` and `placeholders` describing the whole gesture; the
  existing `item` / `oldItem` / `placeholder` fields are unchanged, and a board with
  no selection behaves exactly as before.

  The `selectionCancel` selector (board- or widget-level, defaulting to the exported
  `BOARD_SELECTION_CANCEL`) marks interactive descendants; `[data-no-select]` opts
  out a custom control. On a selectable board it also gates dragging, which fixes a
  long-standing trap: `useMove`'s pointer-down calls `preventDefault()`, so without
  a `dragCancel` an `input` inside a widget could not be focused or typed into.
  Selected widgets are drawn with a `#primary-border` border and a `#primary` ring —
  an edge treatment rather than a fill, since selection reads as a focus-like state;
  `outline` stays reserved for the real focus ring. Widgets get a `selected`
  modifier you can restyle through `widgetProps.styles`.

  `onWidgetsDelete` reports a <kbd>Delete</kbd>/<kbd>Backspace</kbd> press with a
  non-empty selection. Board never mutates the layout itself, so removal stays
  yours to implement and to make undoable.

  Accessibility: widget hosts are now `role="group"` with an accessible name from
  the new `Board.Widget` `aria-label` prop (falling back to `qa`, then the layout
  id). `aria-roledescription` is now localized rather than hardcoded English — it
  was previously also invalid, sitting on a role-less element. Selected widgets are
  described as "Selected", and selection changes are announced through a polite live
  region.

  Widget hosts also expose `data-board-widget-id` and `data-selected`.

### Patch Changes

- [#1284](https://github.com/cube-js/cube-ui-kit/pull/1284) [`fc517477`](https://github.com/cube-js/cube-ui-kit/commit/fc5174777e4d330d5d4be98cf5547daa038dc9f0) Thanks [@tenphi](https://github.com/tenphi)! - Fix the types of `FilterListBox.Item` and `CommandMenu.Item`. Both were declared as React Stately's bare `Item`, so `Item` props such as `icon`, `rightIcon`, `description`, `hotkeys` and `actions` were rejected by TypeScript even though they worked at runtime. They now use `CollectionItem`, matching `ListBox.Item`, `Menu.Item` and the other collection components.

## 0.155.0

### Minor Changes

- [#1275](https://github.com/cube-js/cube-ui-kit/pull/1275) [`2bfe3a80`](https://github.com/cube-js/cube-ui-kit/commit/2bfe3a80f3febeebdaa7f01fe8ae73ac0c3ca5fb) Thanks [@tenphi](https://github.com/tenphi)! - Remove the `block` prop from `Text` and the `inline` prop from `Title`. Use `display` instead:

  ```diff
  - <Text block>…</Text>
  + <Text display="block">…</Text>

  - <Title inline>…</Title>
  + <Title display="inline">…</Title>
  ```

  Both were inherited from Tasty's `BaseProps` until v3 dropped them, at which point the UI Kit re-declared them locally. `display` already covers the use case on every Tasty component, so a bespoke boolean per component is redundant.

  `inline` on `Title` was already inert — it was destructured and discarded, and `TitleElement` hardcodes `display: 'block'`. Removing it changes nothing at runtime.

  `block` on `Text` was real: it drove a `block` mod feeding the `'ellipsis | block'` display branch. That branch is now just `ellipsis`, so `<Text ellipsis>` still renders as a block. Note that passing `display` replaces the whole default state map, so `<Text ellipsis display="inline">` will not force block — the explicit value wins, which is the intent.

  Proper `isBlock` / `isInline` props may follow later where they earn their place; this is deliberately not that.

- [#1275](https://github.com/cube-js/cube-ui-kit/pull/1275) [`2bfe3a80`](https://github.com/cube-js/cube-ui-kit/commit/2bfe3a80f3febeebdaa7f01fe8ae73ac0c3ca5fb) Thanks [@tenphi](https://github.com/tenphi)! - Upgrade to Tasty v3 (`@tenphi/tasty` `^3.0.0`) and `@tenphi/eslint-plugin-tasty` `^1.0.0`, applying the required migration.

  - `getCssTextForNode` -> `getCSSTextForNode` (test helpers and the ESLint-plugin probe).
  - `Props` is no longer exported by Tasty — it was never a Tasty concept, just `Record<string, any>`. Declared locally in `src/props.ts` and still re-exported from the package root, so the UI Kit's own public API is unchanged.

  One style value needed changing: `Styles.stories.tsx` had `inset: '2x bottom 4x left'`, the positional form v3 removed, now `inset: '2x bottom, 4x left'`. Verified against the v3 runtime that the comma form reproduces what v2 rendered (`auto auto 16px 32px`) — the old form now drops the `4x` and renders `auto auto 16px 16px`.

  Also adds 12 color tokens to `tasty.config.ts` that were declared in `src/tasty-augment.d.ts` but missing from the config the ESLint plugin reads, so they were reported as unknown.

  The ESLint plugin's v1 lints Storybook `args.styles` and `styles={{…}}` JSX props for the first time. That is how the `inset` violation above was found — story files had been silently unchecked.

  Both size budgets are raised: `All` from 460 kB to 462 kB (it went over by 161 B) and tree-shaking from 118 kB to 123 kB. Tasty v3 costs +3.77 kB on that entry — its new dev diagnostics ship in every bundle, since `isDevEnv()` is evaluated at runtime so one build serves both modes — and the entry only had ~370 B of headroom.

## 0.154.1

### Patch Changes

- [#1281](https://github.com/cube-js/cube-ui-kit/pull/1281) [`64896a7e`](https://github.com/cube-js/cube-ui-kit/commit/64896a7eb9ee46244b7b0955344adc59e13fff0e) Thanks [@tenphi](https://github.com/tenphi)! - Fix `setPaletteConfig({ pastel: true })` washing out the `code-*` syntax tokens. `pastel` was threaded into every theme including the standalone code one, and it lowers the chroma ceiling hard enough to take `code-keyword` from ~0.19 to ~0.07 — every syntax hue collapsing toward the same grey, which is the difference between readable syntax highlighting and mud.

  The code theme is now built with `pastel` pinned off whatever the palette does, so the emitted `code-*` values are a function of `themes.code.saturation` alone — the same isolation its fixed hues and non-inheriting saturation already gave it. To soften a code block, lower that seed instead:

  ```ts
  setPaletteConfig({ pastel: true, themes: { code: { saturation: 50 } } });
  ```

  The mirrored `surface` the code theme anchors its `['AA','AAA']` floors to goes non-pastel with it. That costs nothing measurable: `surface` sits at saturation factor 0.12, where the pastel ceiling moves chroma only and leaves the tone the floors are actually solved against bit-identical — pinned by a new spec.

  Default output is unchanged; `pastel` ships off.

  The Theme Builder presets now re-seed the **status hues** alongside the brand, which they should have from the start: moving `hue` alone left the shipped statuses behind, and `Forest` at 150° landed 7° off the shipped `success` (156.9°) — a success banner and the brand accent resolving to the same green. Every preset now keeps ≥38° between any two of its five hues, and `Slate` demonstrates `pastel` (plus its own `themes.code.saturation`, since pastel no longer reaches the syntax palette).

## 0.154.0

### Minor Changes

- [#1279](https://github.com/cube-js/cube-ui-kit/pull/1279) [`296e8ae8`](https://github.com/cube-js/cube-ui-kit/commit/296e8ae8c16e7b162b37ec680028d575bb8d018a) Thanks [@tenphi](https://github.com/tenphi)! - Add period pickers — `WeekPicker`, `MonthPicker`, `QuarterPicker`, and `YearPicker` — mirroring Ant Design's `DatePicker picker="week|month|quarter|year"` feature. Each selects a whole calendar period rather than a specific day and is exposed as its own component, all sharing one internal `PeriodPicker` base.

  The value is always a single `CalendarDate` (from `@internationalized/date`) snapped to the start of the period: week → first day of the week (locale-aware), month → the 1st, quarter → the 1st of the quarter's first month, year → January 1st. The field renders a compact label (`2026-W33`, `2026-08`, `2026-Q3`, `2026`), overridable via the `formatValue` prop.

  ```tsx
  import { MonthPicker, QuarterPicker, WeekPicker, YearPicker } from '@cube-dev/ui-kit';

  <MonthPicker onChange={onChange} />
  <QuarterPicker onChange={onChange} minValue={min} maxValue={max} />
  ```

  Built on the existing DatePicker chrome (`DateInputBase` + `DialogTrigger`/`Dialog`), so they inherit field labeling, validation, sizes, and the mobile tray. React Aria has no month/quarter/year/week panels, so those are custom, while the week panel reuses the React Aria day grid with an added week-number column and full-week highlight (behind a new, additive `pickerMode` on the internal `Calendar`/`CalendarGrid`, leaving existing `DatePicker`/`RangeCalendar` behavior unchanged).

## 0.153.0

### Minor Changes

- [#1277](https://github.com/cube-js/cube-ui-kit/pull/1277) [`1de5e56f`](https://github.com/cube-js/cube-ui-kit/commit/1de5e56f179a9fda4ff9dffbfb5c3c5aaee0d41f) Thanks [@tenphi](https://github.com/tenphi)! - Make the color palette tunable at runtime.

  ```ts
  setPaletteConfig({
    hue: 210, // accent hue — the brand
    baseHue: 60, // neutral chrome hue; inherits `hue` when unset
    saturation: 72,
    themes: { danger: { hue: 12 }, code: { saturation: 60 } },
    pastel: false,
    contrastLevel: "auto",
  });
  ```

  Hue is split into two zones: `hue` drives the **accent** zone (the `accent-*` family, `primary` / `purple` / `special`, plus `focus`, the loading faces and the disabled chip) and `baseHue` drives the **base** zone (the neutral chrome — `surface` and its ladder, the `surface-text*` ramp, `border`, `placeholder`). `baseHue` inherits `hue`, so the chrome keeps its faint brand tint unless you decouple it. Only the `default` theme is affected; a colored theme's tinted `surface` deliberately follows its own hue, because a danger banner should read as red.

  Saturation is deliberately _not_ split: it is one seed per theme, and each color's `saturation` is a 0–1 factor of it, so moving it rescales the palette while keeping the designed proportions between a subtle surface tint and a saturated accent.

  Each status theme (`success` / `danger` / `warning` / `note`) re-seeds hue and saturation independently. `pastel` and `contrastLevel` are global.

  `setPaletteConfig()` **replaces**, like `useState` — the config you pass is the config, resolved against the shipped defaults. Nothing accumulates, so removing a customization means removing it from the object, re-applying the same config twice does the same thing as once, and `<Root palette>` can un-set a field by no longer passing it. To change one field of the config already in place, pass an updater; it receives the config as written, sparse, so spreading it preserves what inherits:

  ```ts
  setPaletteConfig((config) => ({ ...config, hue: 235 }));
  ```

  New exports: `setPaletteConfig`, `getPaletteConfig`, `getPaletteConfigInput`, `resolvePaletteConfig`, `resetPaletteConfig`, `subscribePaletteConfig`, `invalidatePaletteTokens`, `usePaletteConfig`, `usePaletteVersion`, `getPalette`, `DEFAULT_PALETTE_CONFIG`, and the types `PaletteConfig` / `ResolvedPaletteConfig` / `PaletteThemeSeed` / `PaletteCodeSeed` / `PaletteThemeName`, plus `getCodeTheme`. `<Root>` gains an equivalent `palette` prop, applied during render so the first paint is already correct.

  **Inherited vs pinned.** Unset fields inherit, so `baseHue` tracks `hue` and `themes.<status>.saturation` tracks `saturation` until something writes them — they are not linked, they just have no value of their own yet. Writing the field pins it; leaving it out unpins it. `getPaletteConfig()` resolves everything and so cannot tell you which is which; `getPaletteConfigInput()` returns the sparse config as set, for settings UIs that need to show an inherited value as inherited — and it is what a `setPaletteConfig` updater is handed.

  **Region previews.** `renderColorTokens({ …config, scheme, highContrast })` resolves the palette for one config and one scheme into flat literal values, ready to apply to a subtree through a tasty `tokens` prop:

  ```tsx
  <Block
    tokens={renderColorTokens({ hue: 210, scheme: "dark" })}
    fill="#surface"
  >
    …renders in that theme, inside a light page…
  </Block>
  ```

  The document palette emits state maps (`@dark` / `@hc`), so a page can only ever show one scheme at a time; collapsing it to a chosen scheme is what lets several themes coexist — a theme picker, or a dark panel in a light page. Config fields layer over the current config — the one place that differs from `setPaletteConfig` — so `{ scheme: 'dark' }` previews the active theme in dark. A preview means "the theme in use, but in dark", so the fields it does not mention come from the live palette rather than from the defaults. `resolvePaletteConfig()` layers the same way. Nothing is applied globally. Aliases, shadow tokens and scrollbar colors ride along by reference so they re-resolve against the region rather than freezing to the outer theme. `renderPaletteTokens` is the same without those, and `resolvePaletteConfig` resolves a partial without applying it.

  A mounted `<Root>` re-injects the token block automatically when the config changes — no component re-render is involved, since every color compiles to a CSS custom property.

  **This refactor changes no colors.** Turning the palette into a function of its seeds is output-neutral: with no config set, every token resolves exactly as it did, and a new snapshot test (156 tokens × 4 scheme variants) enforces it. The surface-ladder and themed-border retune in this release is the only intentional color movement.

  Notes:

  - The palette is process-global (Glaze's own config is, and the tokens live in a single `body` rule), so `<Root palette>` is a convenience wrapper over `setPaletteConfig()`, not a per-tree scope. Under SSR, apply it in code that runs on both server and client — per-request palettes are not supported.
  - The `code-*` syntax family is now its own Glaze theme with its own seed, so neither the brand hue nor the palette saturation reaches it. Every `code-*` hue is absolute (a re-seeded brand can no longer collide string literals with `#code-number` at 156°), and the saturation is fixed at `80` rather than inheriting `saturation`, so muting the palette cannot wash out a code block. Tune it with `themes.code.saturation`; the tokens stay adaptive, keeping their `['AA','AAA']` floor against the real surface in every scheme. Resolved values at the default config are unchanged.
  - A numeric `contrastLevel` removes the high-contrast tier entirely, so `<html data-contrast="high">` and `prefers-contrast: more` stop having an effect while one is set. `pastel: true` changes every resolved color by design. Both are documented in the new `Getting Started/Theming` page.

### Patch Changes

- [#1277](https://github.com/cube-js/cube-ui-kit/pull/1277) [`1de5e56f`](https://github.com/cube-js/cube-ui-kit/commit/1de5e56f179a9fda4ff9dffbfb5c3c5aaee0d41f) Thanks [@tenphi](https://github.com/tenphi)! - Update `@tenphi/glaze` 1.2.0 → 1.3.0. **Resolved colors are unchanged**: every token was dumped in all four scheme variants (`''`, `@dark`, `@hc`, `@dark & @hc`) and diffed against 1.2.0 — byte-identical.

  1.3.0 adds the `contrastLevel` config field (a manual 0–100 contrast level replacing the two-tier high-contrast model, where levels 0 and 100 reproduce the normal and high-contrast output exactly), the `resolveContrastForLevel()` export, and the `preferInitial` contrast-solver option. Nothing existing changed behavior.

  A new snapshot spec (`src/tokens/palette.test.ts`) pins the resolved palette — 156 tokens across four scheme variants — so a future Glaze bump or seed retune cannot move colors silently.

- [#1277](https://github.com/cube-js/cube-ui-kit/pull/1277) [`1de5e56f`](https://github.com/cube-js/cube-ui-kit/commit/1de5e56f179a9fda4ff9dffbfb5c3c5aaee0d41f) Thanks [@tenphi](https://github.com/tenphi)! - Update `@tenphi/tasty` 2.11.0 → 2.11.2, which fixes global-style hook behavior. `useGlobalStyles` now keys its injection slots per root instead of in one module-level map, and the SSR / RSC collectors treat an `id`-keyed entry as replaceable rather than deduplicating it by content.

  That matters for the runtime-tunable palette: `<Root>` injects the token block as `useGlobalStyles('body', …, { id: 'cube-ui-kit-tokens' })`, so re-seeding the palette now replaces the previous block correctly on the server and in shadow roots, not just on the client.

  The bump adds ~400 B to the tree-shaken `Button` entry, so its `size-limit` budget moved 118 kB → 119 kB.

- [#1277](https://github.com/cube-js/cube-ui-kit/pull/1277) [`1de5e56f`](https://github.com/cube-js/cube-ui-kit/commit/1de5e56f179a9fda4ff9dffbfb5c3c5aaee0d41f) Thanks [@tenphi](https://github.com/tenphi)! - Add an optional `scheme` prop to `CubeLogo` / `CubeFullLogo`.

  The mark is two drawings swapped by the `@dark` state, which is resolved against the document. `scheme="light" | "dark"` pins one of them for cases where the background is known but the document scheme does not describe it — a fixed-dark panel in a light app, an exported image, or a region themed through `tokens` (which overrides token _values_, and so cannot reach a state). Omitting it keeps today's behaviour: the CSS swap, with no re-render and correct SSR.

- [#1277](https://github.com/cube-js/cube-ui-kit/pull/1277) [`1de5e56f`](https://github.com/cube-js/cube-ui-kit/commit/1de5e56f179a9fda4ff9dffbfb5c3c5aaee0d41f) Thanks [@tenphi](https://github.com/tenphi)! - Retune the surface ladder, the themed borders and the radio mark.

  - `#surface-2`, `#surface-3` and `#surface-4` gain wider high-contrast tone pairs (`['-2','-4']`, `['-4','-8']`, `['-6','-12']`), so nested panels stay distinguishable when a user asks for more contrast. The tinted `<theme>-surface` widens the same way.
  - `#border` deepens in high contrast too (`['-10','-30']`).
  - The tinted `<theme>-border` used by OUTLINE-variant items drops from `saturation: 0.5` to `0.3` and takes the same wider HC pair, so a themed border reads as a border rather than a second accent.
  - The checked `Radio` mark moves from `#primary` to `#primary-text`, matching the `#danger-text` / `#success-text` its own invalid and valid states already used. `#primary` is a fixed brand fill that barely moves between schemes; `#primary-text` is contrast-solved against the surface, so the dot lightens in dark (L 0.54 → 0.76) and in high contrast instead of staying a mid-tone purple.
  - `Alert` borders now use `#<theme>-border` instead of a 20%-alpha accent fill, which is what makes the themed borders consistent between alerts and outline items. The `special` alert border moves to `#primary-border` for the same reason.

  Scope, measured across all 156 tokens in all four scheme variants: **68 tokens moved** — 68 in `@dark & @hc` and 62 in `@hc`. Only **six** move in the normal and dark schemes, and they are exactly the themed borders (`#primary-border`, `#purple-border`, `#success-border`, `#danger-border`, `#warning-border`, `#note-border`), from the saturation change. Everything else is high-contrast only. No token was added or removed, and the `code-*` family does not move at all.

- [#1277](https://github.com/cube-js/cube-ui-kit/pull/1277) [`1de5e56f`](https://github.com/cube-js/cube-ui-kit/commit/1de5e56f179a9fda4ff9dffbfb5c3c5aaee0d41f) Thanks [@tenphi](https://github.com/tenphi)! - Fix `onChange` on `Switch` and `Checkbox` not typechecking in controlled mode.

  `CubeSwitchProps` / `CubeCheckboxProps` were missing `onChange`, `isSelected` and `defaultSelected` entirely, so every controlled call site needed a `@ts-expect-error`. Root cause: `tsconfig.json` sets `preserveSymlinks: true`, so TypeScript resolves `react-aria`'s type re-exports from the symlink path and never finds the `@react-aria/*` subpackages (they are not direct dependencies); `skipLibCheck` then hides the failure and every `Aria*Props` silently becomes `any`. Extending an `any` base contributes no members, which is why exactly these props vanished.

  The selection contract is now declared explicitly as `ToggleSelectionProps` (`src/shared/form.ts`) and mixed into both components, restoring real type checking — a wrong handler signature now fails again. Four `@ts-expect-error` suppressions were removed (`Disclosure` and `Tree` internals plus the theming stories), and `Checkbox` no longer types its non-DOM `onChange` onto the `<label>` element it spreads props onto.

  `Radio` deliberately keeps no `onChange`: in React Aria a single radio has none — selection is owned by `Radio.Group`.

  Removing `preserveSymlinks` is the real fix, but it surfaces ~320 previously-hidden type errors across ~60 files, so it needs its own migration. The cause is documented in `AGENTS.md` and `tsconfig.json` so the next person does not re-diagnose it.

## 0.152.0

### Minor Changes

- [#1273](https://github.com/cube-js/cube-ui-kit/pull/1273) [`21367384`](https://github.com/cube-js/cube-ui-kit/commit/21367384906d0a0dcac35402627c76be30c18832) Thanks [@tenphi](https://github.com/tenphi)! - Add an ESLint plugin at `@cube-dev/ui-kit/eslint-plugin` with a new autofixable rule, `no-redundant-default-prop`, that flags props explicitly set to the value the component already defaults to (`<Button type="outline">`, `<Select size="medium">`).

  The rule only reports components it can prove were imported from `@cube-dev/ui-kit`, so a local or third-party component sharing a name with a ui-kit export is never touched. Use the `packages` option to opt in an internal barrel that re-exports ui-kit.

  ```js
  // eslint.config.js
  import uiKit from "@cube-dev/ui-kit/eslint-plugin";

  export default [...uiKit.configs.recommended];
  ```

  The defaults it checks against are pregenerated by rendering each component twice — with and without the prop — and comparing markup and tasty CSS, so props whose default is conditional, context-derived, or reflected onto the DOM are excluded rather than incorrectly flagged. 72 components and 346 defaults are covered.

  Also corrects six documented defaults that had drifted from the implementation:

  - `Dialog` `size`: `S` → `M`
  - `Switch` `size`: `large` → `medium`
  - `Tabs` `size`: `'small'` → `'medium'`
  - `DialogContainer` `isDismissable`: `false` → `true`
  - `RadioGroup` `orientation`: `auto` was not a valid value; the default is derived from `type`
  - `DatePicker` `useLocale`: documented as `false`, but leaving it unset is a third mode distinct from `false` — unset applies the kit's own segment order, `false` forces `en-US`

## 0.151.0

### Minor Changes

- [#1270](https://github.com/cube-js/cube-ui-kit/pull/1270) [`65bf3bc1`](https://github.com/cube-js/cube-ui-kit/commit/65bf3bc1272d8cda386eb712cf682fc94e469f3e) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** remove `CloudLogo`. It shipped the previous brand artwork with hard-coded hexes (`#ff6492`, `#141446`, `#7a77ff`, `#a14474`) and the retired "Cube Cloud" wordmark, so it could neither adapt to a colour scheme nor be recoloured.

  Replaced by two `Icon`-based marks:

  - **`CubeLogo`** — the square cube mark. `size` drives both axes, like any other icon.
  - **`CubeFullLogo`** — mark plus wordmark on one canvas. `size` sets the **height only**; the width follows the artwork's `98 / 28` ratio via `aspect-ratio`, so the wordmark is never squashed. Do not set an explicit `width`.

  Both draw every path with `currentColor`, so they inherit the surrounding text colour or take an explicit `color`, and both fall back to `$icon-size` when no `size` is given.

  The mark is two different drawings rather than one recoloured — the dark variant is filled differently to hold its weight on a dark surface — and the `@dark` state swaps them in CSS. That costs no re-render, needs no scheme prop, and is correct during SSR. Both paths are always present in the DOM, so assert on `[data-element="LightMark"]` / `[data-element="DarkMark"]` rather than a single `path`.

  Migrating: `<CloudLogo to="/" />` became a logo _inside_ an interactive element rather than being one itself, since the old component was a `Button`. Wrap it yourself and keep the accessible name on the control:

  ```jsx
  <Button aria-label="Cube home" to="/">
    <CubeFullLogo aria-hidden />
  </Button>
  ```

## 0.150.0

### Minor Changes

- [#1267](https://github.com/cube-js/cube-ui-kit/pull/1267) [`f9d7ebdc`](https://github.com/cube-js/cube-ui-kit/commit/f9d7ebdc1cb15df73eb3cbbd4fe1db45f2c1f319) Thanks [@tenphi](https://github.com/tenphi)! - Add `s2`, `s3`, and `s4` monospace typography presets for code and snippet text (sized to match `t2`–`t4`, using `--font-mono`). `PrismCode` and `CopySnippet` now use `s3` by default.

- [#1267](https://github.com/cube-js/cube-ui-kit/pull/1267) [`f9d7ebdc`](https://github.com/cube-js/cube-ui-kit/commit/f9d7ebdc1cb15df73eb3cbbd4fe1db45f2c1f319) Thanks [@tenphi](https://github.com/tenphi)! - Update `@tenphi/glaze` 0.13.0 → 1.2.0 and migrate the palette from the `lightness` axis to the contrast-shaped `tone` axis.

  **This changes resolved colors.** Glaze 1.x removed `lightness` as a color-def input, so the upgrade and the axis migration are the same change — all 54 palette declarations are re-authored against `tone`. Because `tone` is contrast-shaped rather than lightness-shaped, tokens do not land on their previous values. Measured per-channel RGB delta against the previous release, across every token in all four scheme variants: core surfaces/text mean ~13 (max 51), accent mean ~13 (max 48). Seed hue and saturation are unchanged, so hue relationships and relative ramps are preserved — the shift is in tone placement, not in the palette's structure.

  Also newly available from Glaze 1.2.0: `tone: 'max'` / `'min'` on colors that declare a `base` (the extreme is no longer re-mapped through the dark tone window, which used to compress the base-to-extreme span and lower contrast in dark), and `darkHue` / `darkSaturation` for seeding the dark schemes independently of the flat `darkDesaturation` haircut.

- [#1267](https://github.com/cube-js/cube-ui-kit/pull/1267) [`f9d7ebdc`](https://github.com/cube-js/cube-ui-kit/commit/f9d7ebdc1cb15df73eb3cbbd4fe1db45f2c1f319) Thanks [@tenphi](https://github.com/tenphi)! - Defer Glaze color token resolution until first access (`getPaletteTokens` / `getColorTokens` / `getTokens`) so host apps can call `glaze.configure(...)` after importing the kit and still affect UI Kit tokens. Existing `PALETTE_TOKENS` / `COLOR_TOKENS` / `TOKENS` exports remain as lazy proxies.

### Patch Changes

- [#1267](https://github.com/cube-js/cube-ui-kit/pull/1267) [`f9d7ebdc`](https://github.com/cube-js/cube-ui-kit/commit/f9d7ebdc1cb15df73eb3cbbd4fe1db45f2c1f319) Thanks [@tenphi](https://github.com/tenphi)! - Fix primary (and other solid accent) disabled button labels — `#*-accent-disabled-surface-text` rides the extreme away from its disabled chip (`tone: 'max'`), so the label stays deliberately faint (~cr 1.7, reading as disabled rather than as live text) while keeping a consistent separation from the chip in light, dark, and high-contrast schemes.

  Previously this was a contrast-driven relative step (`lightness: '+1'` with `contrast: 1.51`). Authoring it as an extreme is only viable from `@tenphi/glaze` 1.2.0, which no longer re-maps a based extreme through the dark tone window — that compressed the base-to-extreme span and lowered the dark label's contrast.

- [#1267](https://github.com/cube-js/cube-ui-kit/pull/1267) [`f9d7ebdc`](https://github.com/cube-js/cube-ui-kit/commit/f9d7ebdc1cb15df73eb3cbbd4fe1db45f2c1f319) Thanks [@tenphi](https://github.com/tenphi)! - Keep `#pink` resolving. The legacy alias was dropped while `tasty.config.ts`, `Usage.docs.mdx` and the `pink` key in the Tasty token augmentation all still advertised it, so consumer styles using it would have silently stopped resolving with types still reporting the token as valid. Restored as the same scheme-static literal.

  Fix `CopySnippet`'s `serif` variant rendering monospace. Moving the code element to the `s3` / `t3` presets lost the font family: `s3` carries `fontFamily: var(--font-mono)` but `t3` sets no family at all, so `serif` fell back to the `<code>` element's UA monospace default. The family is explicit again — monospace by default, the design system's default stack under `serif`.

- [#1267](https://github.com/cube-js/cube-ui-kit/pull/1267) [`f9d7ebdc`](https://github.com/cube-js/cube-ui-kit/commit/f9d7ebdc1cb15df73eb3cbbd4fe1db45f2c1f319) Thanks [@tenphi](https://github.com/tenphi)! - Ensure HTML syntax highlighting works in `PrismCode` and `CopySnippet`, including JavaScript inside `<script>` tags. Differentiate tag names, attributes, values, and punctuation so markup is not a single color wash.

- [#1267](https://github.com/cube-js/cube-ui-kit/pull/1267) [`f9d7ebdc`](https://github.com/cube-js/cube-ui-kit/commit/f9d7ebdc1cb15df73eb3cbbd4fe1db45f2c1f319) Thanks [@tenphi](https://github.com/tenphi)! - Selected outline/clear Item labels now use the softer `#primary-accent-text-soft` at rest and intensify to `#primary-accent-text` on hover (mirroring links). Both brand-text tokens are solved for AA against the selected fill, keeping labels readable and saturated.

## 0.149.2

### Patch Changes

- [#1261](https://github.com/cube-js/cube-ui-kit/pull/1261) [`ce4664ac`](https://github.com/cube-js/cube-ui-kit/commit/ce4664ac7ed71c487cb1e89ab85ab00f26e5b24e) Thanks [@solarrust](https://github.com/solarrust)! - `DialogTrigger`'s `mobileType` now defaults to the same value as `type` instead of silently converting `type="popover"` to a full-screen modal under the 700px breakpoint. That auto-conversion was never an intentional per-consumer choice — `FilterPicker` and `Picker` both inherited it by omission, giving them an unrequested full-screen modal (with a close button) on narrow viewports like the Excel/Google Sheets add-in task pane. Consumers that want a different mobile presentation (e.g. `DatePicker`'s `mobileType="tray"`) are unaffected, since they already set it explicitly.

  `FilterPicker` additionally no longer shows a close button in its popover at all (`isDismissable={false}` on its own Dialog) — it read as a duplicate of the existing "Clear" action in the header.

## 0.149.1

### Patch Changes

- [#1264](https://github.com/cube-js/cube-ui-kit/pull/1264) [`351a1758`](https://github.com/cube-js/cube-ui-kit/commit/351a1758b7dd27d81680aeb0fb59f2292e4b339b) Thanks [@tenphi](https://github.com/tenphi)! - Release-pipeline maintenance, no runtime changes: the `Build & canary release` check is no longer reported twice by two different workflows, and the Version Packages PR no longer publishes a redundant canary or leaves a stale `pr_*` dist-tag behind.

## 0.149.0

### Minor Changes

- [#1257](https://github.com/cube-js/cube-ui-kit/pull/1257) [`ad7190c7`](https://github.com/cube-js/cube-ui-kit/commit/ad7190c7be84654799aad1c9b72c2f4447ccbcee) Thanks [@tenphi](https://github.com/tenphi)! - Added the `InfoBadge` component — an informational icon with a tooltip. It renders as a plain `ItemBadge` by default and upgrades to an `ItemAction` link/button as soon as `to` or `onPress` is provided, so the same icon can point at the docs. The badge contains its own press events (including `preventDefault` on click), which lets it sit inside a bigger click target — a field `<label>`, a switch row, a table header — without activating it. When interactive, the tooltip gets a localized `Click to learn more.` suffix, which `tooltipSuffix` overrides or removes.

  `size` is `small` | `medium` | `large` (default `medium`). Every size contributes exactly one line to the text around it, so the badge stays vertically aligned with adjacent text — in a field label, a table header, or mid-paragraph — whichever size you pick.

  The info icon that fields render for their `tooltip` prop is now an `InfoBadge`, so clicking it no longer activates the field it labels.

  `tooltip={{ title }}` on `ItemAction` and `ItemBadge` now accepts any `ReactNode` as the title. Rich titles are no longer used as the `aria-label` (previously they were stringified into it) — pass `aria-label` for those.

  `ItemAction` and `ItemBadge` now treat an explicit `aria-label` as higher priority than the accessible name inferred from a string `tooltip`. Previously `ItemAction` let the tooltip win, so an `aria-label` passed alongside a string tooltip was silently dropped.

### Patch Changes

- [#1260](https://github.com/cube-js/cube-ui-kit/pull/1260) [`07914318`](https://github.com/cube-js/cube-ui-kit/commit/0791431810ae3c9f663ccbf457fdc3c6c7cfe4fa) Thanks [@tenphi](https://github.com/tenphi)! - Update `@tenphi/tasty` to 2.11.0 and `@tenphi/eslint-plugin-tasty` to 0.11.2, and reformat the styles the new lint rules cover. No public API or rendering change — every rewrite was verified to emit identical CSS, and Chromatic reports all 905 stories unchanged.

## 0.148.0

### Minor Changes

- [#1255](https://github.com/cube-js/cube-ui-kit/pull/1255) [`c5a1eee4`](https://github.com/cube-js/cube-ui-kit/commit/c5a1eee476071df152ac6b5e0f122bebc15aad4f) Thanks [@tenphi](https://github.com/tenphi)! - Align the API of all form input components around `isInvalid` / `isValid`.

  - Every input component now accepts `isInvalid` and `isValid` booleans instead of `validationState`. `Form`, `DialogForm` and the legacy `Field` accept them too.
  - `validationState` still works but is deprecated. It is normalized into `isInvalid` / `isValid` at the edge and logs a deprecation warning in development.
  - Explicit validation props now take precedence over the state derived from the form. Previously form-derived state could override an explicitly passed prop.
  - `useFieldProps` is now the single entry point for input components — it applies `useProviderProps` and `useFormProps` internally. Calling them explicitly is still supported but no longer necessary.
  - `TextInputBase` became purely presentational, which removes a duplicate field registration in the text input family. As a result `SearchInput` no longer registers with a surrounding `Form` — like `SearchComboBox`, it is a standalone control rather than a form field. Use `TextInput` or `ComboBox` when you need a form-attached field.
  - Fixed `DateInput` never rendering the valid state. It forwarded only the invalid state to its input chrome, so neither an explicit valid prop nor a form-derived valid state (`showValid`) produced the valid styling or the check icon.
  - Every input component now renders the valid state, not just the invalid one. `Checkbox`, `Switch` and `Radio` gained valid fill and border styling (`Switch` also gained the matching invalid fill when checked), `Picker` and `FilterPicker` gained the validation suffix icon that `Select` already had, and `FileInput`, `Slider`, `RangeSlider` and `TextInputMapper` render validation state at all for the first time — they previously accepted `isInvalid` / `isValid` and ignored them.
  - New exports for building input components: `resolveValidationProps`, `useValidationProps`, `getValidationMods`, `getValidationTheme`, `getValidationIcon`, `hasValidationIndicator` and `<ValidationIndicator>`.
  - Removed the unused `extractFieldWrapperProps` helper.

## 0.147.3

### Patch Changes

- [#1251](https://github.com/cube-js/cube-ui-kit/pull/1251) [`b8388790`](https://github.com/cube-js/cube-ui-kit/commit/b83887900ad95737181268cf113d29165fa760cd) Thanks [@tenphi](https://github.com/tenphi)! - Ensure HTML syntax highlighting works in `PrismCode` and `CopySnippet`, including JavaScript inside `<script>` tags. Differentiate tag names, attributes, values, and punctuation so markup is not a single color wash.

## 0.147.2

### Patch Changes

- [#1249](https://github.com/cube-js/cube-ui-kit/pull/1249) [`e695981e`](https://github.com/cube-js/cube-ui-kit/commit/e695981e518a59205ef8d9b9768dcbf9804ada4e) Thanks [@tenphi](https://github.com/tenphi)! - Fix Disclosure content panel occasionally measuring to 0 height when expanding (content-visibility: auto interacted badly with the height 0 → max-content transition).

## 0.147.1

### Patch Changes

- [#1247](https://github.com/cube-js/cube-ui-kit/pull/1247) [`2c071cc1`](https://github.com/cube-js/cube-ui-kit/commit/2c071cc104f8be599e89a1d6f597beecc0021dcf) Thanks [@tenphi](https://github.com/tenphi)! - Clarify when to use selection, search, command, and menu components.

## 0.147.0

### Minor Changes

- [#1245](https://github.com/cube-js/cube-ui-kit/pull/1245) [`e1f53628`](https://github.com/cube-js/cube-ui-kit/commit/e1f5362810d152b9e1427397d1b43704b083286f) Thanks [@tenphi](https://github.com/tenphi)! - Add `SearchComboBox` — a search-styled combobox for "search and act" flows. It fires `onSelect`/`onSubmit` and clears the input after each action, supports external (server-side) filtering with `filter={false}`, delays the loading indicator (via `loadingDelay`, default 1s) to avoid flicker on fast responses, and accepts a custom `emptyLabel`.

### Patch Changes

- [#1245](https://github.com/cube-js/cube-ui-kit/pull/1245) [`e1f53628`](https://github.com/cube-js/cube-ui-kit/commit/e1f5362810d152b9e1427397d1b43704b083286f) Thanks [@tenphi](https://github.com/tenphi)! - Fix ComboBox clear button requiring two clicks to clear the value while the options popover is open. The clear button now dismisses the popover and clears the value in a single click.

- [#1245](https://github.com/cube-js/cube-ui-kit/pull/1245) [`e1f53628`](https://github.com/cube-js/cube-ui-kit/commit/e1f5362810d152b9e1427397d1b43704b083286f) Thanks [@tenphi](https://github.com/tenphi)! - Fix ComboBox loading icon alignment so it occupies the same square slot as the left icon.

## 0.146.1

### Patch Changes

- [#1243](https://github.com/cube-js/cube-ui-kit/pull/1243) [`d7c67aee`](https://github.com/cube-js/cube-ui-kit/commit/d7c67aee9e0e8f7f4008e5a857f1ed65f4ad5747) Thanks [@tenphi](https://github.com/tenphi)! - `Board`: stop arrow keys from moving a widget when focus is inside nested controls (e.g. `input` / `textarea`). Keyboard moves only run when the widget host itself is focused.

## 0.146.0

### Minor Changes

- [#1232](https://github.com/cube-js/cube-ui-kit/pull/1232) [`76e1f991`](https://github.com/cube-js/cube-ui-kit/commit/76e1f991e7490bb8c0131ce302e1d479e2511b4b) Thanks [@tenphi](https://github.com/tenphi)! - Add built-in i18n: a default i18next instance (read via `getI18n()`), request-local instances from `createUIKitI18n(locale)`, 12 locale bundles, an `I18nProvider` wired into `Root`, locale-aware formatters (`useFormatter` and `createFormatter(locale)`), and translated defaults across UI Kit components. Re-export `i18next` and `react-i18next` so hosts import a single copy from `@cube-dev/ui-kit`.

## 0.145.4

### Patch Changes

- [#1240](https://github.com/cube-js/cube-ui-kit/pull/1240) [`6f0cbd7d`](https://github.com/cube-js/cube-ui-kit/commit/6f0cbd7d25f5663d59c31cccfc0039f184de1376) Thanks [@tenphi](https://github.com/tenphi)! - `Board`: fix drags creating overlapping widgets in non-compacting modes (`compact={null}` or `preventCollision`). Moving a widget so it pushed a neighbour could stack that neighbour on top of another widget. Both keyboard and pointer moves now reject any step whose resulting layout has overlapping widgets — keyboard scans further for a clear slot, pointer keeps the widget at its last valid arrangement — so the two inputs behave consistently and neither ever stacks widgets (unless `allowOverlap` is set). Widgets still push/swap neighbours whenever the move resolves without an overlap.

## 0.145.3

### Patch Changes

- [#1238](https://github.com/cube-js/cube-ui-kit/pull/1238) [`18befae9`](https://github.com/cube-js/cube-ui-kit/commit/18befae913ab33a34054a880125ae2aae0691994) Thanks [@tenphi](https://github.com/tenphi)! - `Board`: improve keyboard and focus behavior for draggable widgets. Clicking an eligible drag zone now focuses the widget; keyboard focus shows an adaptive focus ring (`:focus-visible`). Arrow-key moves respect layout constraints, scan past blocked cells to the next valid slot, and reflow neighbours without overlap where the board mode allows. Widget position transitions now include `width` and `height`.

## 0.145.2

### Patch Changes

- [#1236](https://github.com/cube-js/cube-ui-kit/pull/1236) [`cf45199b`](https://github.com/cube-js/cube-ui-kit/commit/cf45199b23d6f4b385607448fe9feb779adb0588) Thanks [@tenphi](https://github.com/tenphi)! - `Board`: a board now becomes the drop target when the dragged widget's center enters it, instead of only once its top-left corner is inside. Empty boards open (expand to preview the drop) as soon as the widget's center touches them. The landing/placeholder stays anchored to the grabbed point, so it keeps tracking the floating widget.

- [#1236](https://github.com/cube-js/cube-ui-kit/pull/1236) [`cf45199b`](https://github.com/cube-js/cube-ui-kit/commit/cf45199b23d6f4b385607448fe9feb779adb0588) Thanks [@tenphi](https://github.com/tenphi)! - `Board`: widgets no longer animate (`inset` transition) on initial render. The board now waits for widgets to paint at their first measured positions before activating position transitions, so they settle into place instead of sliding in from their default spot. Transitions still apply to subsequent reflows (drag/resize of neighbours, compaction, aligned-column changes).

## 0.145.1

### Patch Changes

- [`75485638`](https://github.com/cube-js/cube-ui-kit/commit/75485638fa25b93f07ae1c14c96ab03d377188f0) Thanks [@tenphi](https://github.com/tenphi)! - Lowered the `engines.node` requirement from `>=24.0.0` to `>=22.0.0` so the package installs cleanly into projects on Node 22 (e.g. Cube Cloud, which runs Node 22.14). No runtime code changes; CI non-publish jobs now run on Node 22 too. The npm publish jobs remain on Node 24 because OIDC trusted publishing requires npm ≥ 11.5.1+, which Node 24 ships natively (Node 22 ships npm 10.x).

## 0.145.0

### Minor Changes

- [#1233](https://github.com/cube-js/cube-ui-kit/pull/1233) [`3a2d553e`](https://github.com/cube-js/cube-ui-kit/commit/3a2d553e970062080a04d1120cca77192981d4cb) Thanks [@tenphi](https://github.com/tenphi)! - Enhance `Board` with widget defaults, card styling, and aligned nested-board improvements:

  - Add `widgetProps` on `Board` to set default props for every hosted widget (e.g. `widgetProps={{ isCard: true }}`).
  - Add `isCard` on `Board.Widget` for optional card borders; widgets are filled (`#surface-2`) and rounded by default.
  - Add per-widget `minW`/`maxW`/`minH`/`maxH` bounds on `Board.Widget` (used when layout items omit them).
  - Accept container style props directly on `Board.Widget` (merged into `styles`).
  - Aligned nested boards (`isAligned`) now use the parent's row height verbatim (no shrinking to fit) and default `containerPadding` to `[0, 0]` so columns line up with the ancestor grid.
  - Nested boards inherit an ancestor's `showGridLines` while dragging when they do not set their own.

## 0.144.0

### Minor Changes

- [#1228](https://github.com/cube-js/cube-ui-kit/pull/1228) [`e5a3b853`](https://github.com/cube-js/cube-ui-kit/commit/e5a3b853a01d3b063242043606d9f11803b326e4) Thanks [@tenphi](https://github.com/tenphi)! - Add new `Board` component: a draggable and resizable widget grid for dashboards with layout compaction, cross-board dragging via `Board.Provider`, nested boards, and keyboard accessibility via React Aria.

## 0.143.1

### Patch Changes

- [#1226](https://github.com/cube-js/cube-ui-kit/pull/1226) [`8c2a36e8`](https://github.com/cube-js/cube-ui-kit/commit/8c2a36e803c50ea7153b2ab88c9fdec2d94ab262) Thanks [@solarrust](https://github.com/solarrust)! - Fix `Layout.Header` title and breadcrumb text clipping by using normal line height instead of the tight heading preset.

## 0.143.0

### Minor Changes

- [`2528e514`](https://github.com/cube-js/cube-ui-kit/commit/2528e51491afdb563e7ab4b1a2da4f85d5dfd318) Thanks [@tenphi](https://github.com/tenphi)! - Add new `CommandTextArea` component: a textarea-based command input with token-triggered autocomplete, virtual focus management, and form system integration.

### Patch Changes

- [#1222](https://github.com/cube-js/cube-ui-kit/pull/1222) [`4232aad3`](https://github.com/cube-js/cube-ui-kit/commit/4232aad3d7910632e6c99e5ab985b572c5272824) Thanks [@tenphi](https://github.com/tenphi)! - Fix several `CommandTextArea` issues and a related `ComboBox` filtering regression:

  - **Stale virtual focus / commit**: As the typed token narrows, virtual focus now moves to the first still-visible option when the previously highlighted option is filtered out, and `Enter`/`Tab` can no longer commit a hidden command (e.g. typing `/` then `h` no longer inserts `/clear`). Visible options are derived from the component's own filtered collection instead of the ListBox state ref, which can lag by one render.
  - **Conditional Hook**: `listStateRef` no longer calls `useRef` conditionally, preventing the Hook-order changes that could occur when the optional `listStateRef` prop was added or removed.
  - **Stale caret after external value updates**: When the textarea value changes from outside (controlled updates, form reset, or a seeded `defaultValue`), the caret is now resynced from the DOM selection so trigger parsing uses a valid index.
  - **`defaultValue` ignored**: An uncontrolled `CommandTextArea` now seeds its text (and trigger parsing) from `defaultValue`.
  - **`ComboBox` filtering**: `ComboBox` again filters on `textValue` only, as documented. The shared `filterCollectionNodes` helper now matches plain-text `children`/`description` only when a component opts in via `matchExtraFields` (used by `CommandTextArea`).

- [#1224](https://github.com/cube-js/cube-ui-kit/pull/1224) [`5acb166c`](https://github.com/cube-js/cube-ui-kit/commit/5acb166c961d394043f83d254ac4625127a41d85) Thanks [@tenphi](https://github.com/tenphi)! - Fix Notification rendering a duplicate "Dismiss" button when a custom `NotificationAction` with `isDismiss` is provided. Replaced the render-phase ref-mutation detection with deterministic static inspection of the `actions` tree, so the auto-appended "Dismiss" is reliably suppressed regardless of render order or concurrent rendering timing.

## 0.142.10

### Patch Changes

- [#1220](https://github.com/cube-js/cube-ui-kit/pull/1220) [`916384db`](https://github.com/cube-js/cube-ui-kit/commit/916384db2715be63e7d07342da28ca74b6d9f88e) Thanks [@tenphi](https://github.com/tenphi)! - Fix checkbox click area regressions in checkable ListBox and Tree.

  - **ListBox:** The `IconSwitch` slot now stretches to fill its parent grid cell, restoring the full-cell click target for checkable multiple-selection options.
  - **Tree:** The checkbox wrapper now stretches to the full row height and toggles on click across the entire wrapper area (not just the inner checkbox box).

- [#1215](https://github.com/cube-js/cube-ui-kit/pull/1215) [`03c1c58e`](https://github.com/cube-js/cube-ui-kit/commit/03c1c58eb7c41e9d628057b3e7cc0b654105491b) Thanks [@tenphi](https://github.com/tenphi)! - Update tasty to the latest version.

## 0.142.9

### Patch Changes

- [#1217](https://github.com/cube-js/cube-ui-kit/pull/1217) [`6d690d93`](https://github.com/cube-js/cube-ui-kit/commit/6d690d937ec80a70ffe3ffb1e956a9dba7033497) Thanks [@tenphi](https://github.com/tenphi)! - Fix LayoutHeader inner layout.

## 0.142.8

### Patch Changes

- [#1212](https://github.com/cube-js/cube-ui-kit/pull/1212) [`fc4d6cca`](https://github.com/cube-js/cube-ui-kit/commit/fc4d6ccac63c54b71fdc8441f606a4e1b18a7c31) Thanks [@tenphi](https://github.com/tenphi)! - Update tasty to the latest version.

- [#1213](https://github.com/cube-js/cube-ui-kit/pull/1213) [`cc725703`](https://github.com/cube-js/cube-ui-kit/commit/cc7257038d6ad302d793bea1fd035803e36b4260) Thanks [@tenphi](https://github.com/tenphi)! - Fix default typography values to fallback to the existing t3 preset.

## 0.142.7

### Patch Changes

- [#1209](https://github.com/cube-js/cube-ui-kit/pull/1209) [`a56c4e04`](https://github.com/cube-js/cube-ui-kit/commit/a56c4e043bc63c3426a1dde9857c6c592357a70b) Thanks [@tenphi](https://github.com/tenphi)! - Fix Disclosure.Content collapsing to 0px height when content-visibility skips the panel.

## 0.142.6

### Patch Changes

- [#1207](https://github.com/cube-js/cube-ui-kit/pull/1207) [`bea79e74`](https://github.com/cube-js/cube-ui-kit/commit/bea79e749d42b4feb1d4e2d158920b1752583730) Thanks [@tenphi](https://github.com/tenphi)! - One more fix to Calendar popover.

## 0.142.5

### Patch Changes

- [#1206](https://github.com/cube-js/cube-ui-kit/pull/1206) [`68b25b38`](https://github.com/cube-js/cube-ui-kit/commit/68b25b383e46f6cce952efbf06c0f38ba719fe8c) Thanks [@tenphi](https://github.com/tenphi)! - Update glaze to the latest version.

- [#1204](https://github.com/cube-js/cube-ui-kit/pull/1204) [`1bfb2cb7`](https://github.com/cube-js/cube-ui-kit/commit/1bfb2cb7376ebfaa47482b1566712d7aaa31f0a5) Thanks [@tenphi](https://github.com/tenphi)! - Prevent the parent popover closing for calendar buttons.

## 0.142.4

### Patch Changes

- [`c70c2004`](https://github.com/cube-js/cube-ui-kit/commit/c70c2004076c7abf8aa5a9bacb76de744fadd2a7) Thanks [@tenphi](https://github.com/tenphi)! - Improve InlineInput focus management.

## 0.142.3

### Patch Changes

- [#1199](https://github.com/cube-js/cube-ui-kit/pull/1199) [`310031c3`](https://github.com/cube-js/cube-ui-kit/commit/310031c3e43899eba0230b542e158790eb2ceb82) Thanks [@tenphi](https://github.com/tenphi)! - Improve border styling for buttons.

- [#1200](https://github.com/cube-js/cube-ui-kit/pull/1200) [`dc847c41`](https://github.com/cube-js/cube-ui-kit/commit/dc847c41a8a58e0efbc618b1f06e9c6b163eaa23) Thanks [@tenphi](https://github.com/tenphi)! - Update tasty to the latest version.

- [#1197](https://github.com/cube-js/cube-ui-kit/pull/1197) [`146e5cff`](https://github.com/cube-js/cube-ui-kit/commit/146e5cff4bff6a5490c2238a0bd9c4a03bad0317) Thanks [@tenphi](https://github.com/tenphi)! - Fix the input autofill text and caret color.

## 0.142.2

### Patch Changes

- [#1194](https://github.com/cube-js/cube-ui-kit/pull/1194) [`7f721bf8`](https://github.com/cube-js/cube-ui-kit/commit/7f721bf8aba4505df5c386b2496e7472f860cf2d) Thanks [@tenphi](https://github.com/tenphi)! - Prevent Disclosure.Trigger closing the parent popover.

- [#1195](https://github.com/cube-js/cube-ui-kit/pull/1195) [`a84ac7f4`](https://github.com/cube-js/cube-ui-kit/commit/a84ac7f4dcb734bc2de4bc5308fc3b2c04456f6d) Thanks [@tenphi](https://github.com/tenphi)! - Fix submenu trigger behavior inside menus triggered by useAnchoredMenu and useContextMenu.

## 0.142.1

### Patch Changes

- [#1192](https://github.com/cube-js/cube-ui-kit/pull/1192) [`33d633ef`](https://github.com/cube-js/cube-ui-kit/commit/33d633efc2c958c8e4bbfde77dfb8c76f769db13) Thanks [@tenphi](https://github.com/tenphi)! - **Fix:** A `DialogTrigger type="popover"` no longer swallows the outside click
  that opens another popover. Previously, while a popover Dialog was open, a
  single click on a sibling popover trigger was consumed and that trigger's
  popover would not open. The popover branch now uses the same
  `shouldCloseOnInteractOutside` predicate as `Select`, `ComboBox`, and
  `MenuTrigger`, letting clicks on other popover triggers (and
  `data-popover-dismiss` controls) through so `usePopoverSync` can hand off
  between popovers correctly.

## 0.142.0

### Minor Changes

- [#1188](https://github.com/cube-js/cube-ui-kit/pull/1188) [`dd3419ce`](https://github.com/cube-js/cube-ui-kit/commit/dd3419ce0a91e9f747c1ed78175e94c557b8c810) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** Refs forwarded to `Modal`, `Tray`, `Dialog`, `Form`, `MenuTrigger`, `Menu`, `CommandMenu`, `RadioGroup`, `CheckboxGroup`, and `Label` now resolve to the underlying DOM element directly. The previous `@react-spectrum/utils` `{ UNSAFE_getDOMNode() }` wrapper (`DOMRefValue`) has been removed. Migrate by reading `ref.current` instead of calling `ref.current?.UNSAFE_getDOMNode()` on these components.

  Internally, these components now use `useObjectRef` from `@react-aria/utils` in place of `useDOMRef` from `@react-spectrum/utils`. Refs into focusable wrappers like `Button` (which still use `useFocusableRef`) are unaffected and continue to expose `UNSAFE_getDOMNode()` plus `focus()`.

- [#1188](https://github.com/cube-js/cube-ui-kit/pull/1188) [`dd3419ce`](https://github.com/cube-js/cube-ui-kit/commit/dd3419ce0a91e9f747c1ed78175e94c557b8c810) Thanks [@tenphi](https://github.com/tenphi)! - **New:** Pressing a `Button` or `ItemButton` inside an open popover now
  **dismisses that popover by default**. This covers every overlay that uses
  `usePopoverSync` — `FilterPicker`, `Picker`, `ComboBox`, `Select`,
  `MenuTrigger`, `SubMenuTrigger`, `DialogTrigger type="popover"`,
  `use-anchored-menu`, and `use-context-menu`. Modal/tray/fullscreen Dialogs
  are **not** affected — a Button inside a modal Dialog still does not
  auto-close it.

  The dismiss event is dispatched through the EventBus and deferred via
  `setTimeout(0)`, so synchronous `onPress` handlers (and any React state
  updates they trigger) flush BEFORE the popover closes. This makes the
  common "open a hoisted modal from a popover footer" flow work without
  flicker: the modal mounts first, then the popover closes.

  ### Opt-outs
  - **Automatic** — Buttons that act as popover triggers (`MenuTrigger`
    children, `DialogTrigger type="popover"` children, picker trigger
    ItemButtons) already carry `data-popover-trigger` and skip the dismiss.
    Modal-type `DialogTrigger` children stay unmarked so they correctly
    dismiss the parent popover and let the modal take over.
  - **Manual** — Add `data-popover-keep` to a Button (toggle case) or any
    ancestor element (subtree case):

    ```jsx
    <Button data-popover-keep onPress={() => setMode((m) => !m)}>
      Toggle
    </Button>

    <div data-popover-keep>{/* every Button inside opts out */}</div>
    ```

  - **Custom non-Cube triggers** — call the newly exported
    `useDismissParentPopover()` to wire the same behaviour into your own
    interactive controls.

  ### Migration

  Existing Buttons / ItemButtons inside popovers that were expected to **keep
  the popover open** on press (toggles, inline editors, mode switches, etc.)
  need `data-popover-keep`. Popover triggers wrapped by `MenuTrigger`,
  `DialogTrigger type="popover"`, `FilterPicker`, `Picker`, `ComboBox`, or
  `Select` need no change — they're auto-skipped.

  ### Internals
  - `usePopoverSync` gained a `dismissOnInnerButtonPress` option (default
    `true`). `DialogTrigger` passes `false` for modal/tray/fullscreen types
    so buttons inside those dialogs don't subscribe to the new dismiss
    event. The `popover:dismiss-ancestor` EventBus event carries the
    originating DOM element so each popover host can do a `container.contains()`
    check before closing.
  - `usePopoverSync` gained a `closeOnPeerOpen` option (default `true`).
    `DialogTrigger` passes `false` for modal/tray/fullscreen/panel types so
    a peer popover opening (e.g. via `useDialogContainer` or
    `useAnchoredMenu`) cannot bypass the dialog's `isDismissable` /
    `onClose` handling and call `state.close()` directly. The host still
    EMITS `popover:open`, so opening a modal correctly dismisses peer
    popovers — only the listener side is gated.
  - `DialogTrigger` now applies `data-popover-trigger` to its child press
    responder **only when `type === 'popover'`**. This is the critical
    correctness piece for the original bug — when a `DialogTrigger type="modal"`
    lives inside a `FilterPicker` footer, pressing its trigger now correctly
    dismisses the FilterPicker, and the modal takes over.
  - `EventBusProvider` is now a no-op when nested inside another
    `EventBusProvider`. The internal `Provider` from `provider.tsx` wraps
    overlay content with its own `EventBusProvider`, which used to silently
    shadow the global `<Root>` bus and prevent cross-overlay events from
    reaching the host.
  - `usePopoverSync`'s nested-popover guard now walks the **logical**
    popover chain via a module-level registry of open overlays, rather than
    relying solely on a direct `container.contains(triggerEl)` DOM check.
    Popover content is portaled to a shared overlay root, so a grandchild
    popover's trigger lives in a sibling portal — not inside its
    grandparent's DOM. Without the chain walk, opening a third+ level
    `SubMenuTrigger` (or any equivalent nested popover) closed every
    ancestor.

### Patch Changes

- [#1189](https://github.com/cube-js/cube-ui-kit/pull/1189) [`cb9c0635`](https://github.com/cube-js/cube-ui-kit/commit/cb9c0635e6b060e473b38faab7fdef2c4cdad496) Thanks [@solarrust](https://github.com/solarrust)! - `ListBox`: fix missing bottom spacing for the last item in `isReorderable` mode.

## 0.141.0

### Minor Changes

- [#1186](https://github.com/cube-js/cube-ui-kit/pull/1186) [`e0afa6be`](https://github.com/cube-js/cube-ui-kit/commit/e0afa6be9ae9a706329342980b3caf8271f7fbf8) Thanks [@tenphi](https://github.com/tenphi)! - **Tabs**: `Tab`'s `title` prop is now optional, enabling icon-only tabs via the `icon` / `rightIcon` slots. When `title` is omitted, supply an `aria-label` (and typically a `tooltip`) so the tab retains an accessible name. Added a `VerticalIconOnly` story demonstrating this with `placement="left"` and `tabListPadding="1x"`.

## 0.140.1

### Patch Changes

- [#1184](https://github.com/cube-js/cube-ui-kit/pull/1184) [`c44ee3bb`](https://github.com/cube-js/cube-ui-kit/commit/c44ee3bb075d7b9ebbe8105cd3c5d005e2505bf8) Thanks [@tenphi](https://github.com/tenphi)! - `Tabs`: when there are no panels (no `Tab` content, no `Tabs.Panel` children, no `renderPanel`), the outer wrapper no longer grows or shrinks within its parent flex container — it now locks to the tab bar's intrinsic size, matching the pre-wrapper behavior of a panel-less `<Tabs>`. With panels, the wrapper still participates in parent flex layouts as before.

## 0.140.0

### Minor Changes

- [#1181](https://github.com/cube-js/cube-ui-kit/pull/1181) [`1c2b901e`](https://github.com/cube-js/cube-ui-kit/commit/1c2b901e329c39b61f9d5dd9d1aba31d1a55912e) Thanks [@tenphi](https://github.com/tenphi)! - `Tabs`: add `placement` prop (`'top' | 'bottom' | 'left' | 'right'`, default `'top'`) for vertical and bottom tab strips. The selection indicator, scrolling, fade gradients, scroll arrows, drag-and-drop reorder visuals, `TabPicker` popover placement, and per-type visuals (radius, file-style shadow, dividers) all adapt automatically to the chosen axis.

  The root `<TabsElement>` is now a flex wrapper holding the tab bar and the panels; the tab bar is available as the new `Bar` sub-element (use the `barStyles` prop or `styles={{ Bar: { ... } }}` to target it). DOM order stays "bar then panels" — visual order is controlled internally with `flex-direction` / `*-reverse`.

  `FilterPicker`: add a `placement?: Placement` prop (default `'bottom start'`) forwarded to its `DialogTrigger`, so consumers can position the popover (used by `TabPicker` to render above / to the side of the strip based on the parent `Tabs` placement).

  Breaking notes:

  - `styles` prop on `Tabs` now targets the new outer flex wrapper. Use `barStyles` or the `Bar` sub-element selector to style the tab strip itself.
  - Fade modifiers and CSS custom properties were renamed for axis neutrality: `fade-left` / `fade-right` → `fade-start` / `fade-end`; `--tabs-fade-left-color` / `--tabs-fade-right-color` → `--tabs-fade-start-color` / `--tabs-fade-end-color`. No back-compat aliases.
  - The horizontal scrollbar sub-element `ScrollbarH` was renamed to the axis-neutral `Scrollbar` (it now drives the horizontal scrollbar for `top` / `bottom` placements and the vertical scrollbar for `left` / `right`).
  - `type="narrow"` is coerced to `type="default"` when `placement` is `'left'` or `'right'` — its denser horizontal padding has no meaning in a vertical strip. For `default` / `narrow` types laid out vertically, the gap between tabs collapses to `1bw` so the strip reads as a single column.
  - `tabListPadding` now controls all four sides of the tab list in vertical placements (`left` / `right`); horizontal placements still receive it only on the start/end edges as before. Default values: `1x` for horizontal `default` / `narrow`, `.5x` for vertical `default` / `narrow`.

### Patch Changes

- [#1182](https://github.com/cube-js/cube-ui-kit/pull/1182) [`9c2cd134`](https://github.com/cube-js/cube-ui-kit/commit/9c2cd134a7d71d254b9b6ac063dc459c52d70cd3) Thanks [@tenphi](https://github.com/tenphi)! - Fix clear button styling on `FilterPicker`, `Picker`, and `Select` so it inherits the trigger `type` and `theme` (including `special` and validation error state) instead of defaulting to neutral action colors.

## 0.139.0

### Minor Changes

- [#1179](https://github.com/cube-js/cube-ui-kit/pull/1179) [`658f0b94`](https://github.com/cube-js/cube-ui-kit/commit/658f0b947ab942ba69db64fbdc9991c695d28425) Thanks [@tenphi](https://github.com/tenphi)! - Added a new `outline-2` type. It mirrors `outline` but paints over `#surface-3` instead of `#surface-2`, so the component stays visually distinct when placed inside a `#surface-2` container. The matching theme constants (`DEFAULT_OUTLINE_2_STYLES`, `DANGER_OUTLINE_2_STYLES`, `SUCCESS_OUTLINE_2_STYLES`, `WARNING_OUTLINE_2_STYLES`, `NOTE_OUTLINE_2_STYLES`) are exported from `data/item-themes`. `outline-2` is wired into `Button`, `Item` (and every component that goes through `Item` — `ItemButton`, `ItemAction`, `ItemBadge`, `Select`, `FilterPicker`, `Picker`, `Menu`, etc.). The `special` theme intentionally has no `outline-2` variant (it paints over `#special-surface`); pairing `theme="special"` with `type="outline-2"` falls back to `outline`.

- [#1179](https://github.com/cube-js/cube-ui-kit/pull/1179) [`658f0b94`](https://github.com/cube-js/cube-ui-kit/commit/658f0b947ab942ba69db64fbdc9991c695d28425) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** Removed the `neutral` and `secondary` values from the `type` prop on `Button`, `ButtonSplit`, `Item`, `ItemAction`, `ItemBadge`, and `ItemButton`, and from `buttonType` on `RadioGroup`. Their visuals are now expressed through the existing `clear` and `outline` types combined with `isSelected`:

  - `type="neutral"` → `type="clear"`
  - `type="clear"` (selected look) → `type="clear" isSelected`
  - `type="secondary"` → `type="outline" isSelected`

  Default `type` for `ItemAction`, `ItemBadge`, and `ItemButton` changed from `neutral` to `clear`. `ItemBadge` now accepts the full `'primary' | 'outline' | 'clear' | 'link'` union and supports `isSelected`.

- [#1179](https://github.com/cube-js/cube-ui-kit/pull/1179) [`658f0b94`](https://github.com/cube-js/cube-ui-kit/commit/658f0b947ab942ba69db64fbdc9991c695d28425) Thanks [@tenphi](https://github.com/tenphi)! - `RadioGroup` with `type="button"` now groups its buttons like `ButtonSplit`: zero gap, shared corner radius (only the first/last items keep their outer-side radius), overlapping borders, and the selected button is lifted via `z-index` so its brand-tinted border is visible from all four sides. Hover / focus-visible bump higher still so they always read on top.

  Outline-style selected borders no longer use the alpha-blended `#<theme>-text.15` (which doubled up at every overlap into a darker stripe) — they now use the new opaque `#<theme>-border` token. The token comes from the existing neutral `border` ramp re-resolved per colored theme at `saturation: 0.5`, giving each theme a subtly hue-tinted border with no extra palette bookkeeping. This affects `DEFAULT_OUTLINE_STYLES`, `DANGER_OUTLINE_STYLES`, `SUCCESS_OUTLINE_STYLES`, `WARNING_OUTLINE_STYLES`, and `NOTE_OUTLINE_STYLES`.

- [#1179](https://github.com/cube-js/cube-ui-kit/pull/1179) [`658f0b94`](https://github.com/cube-js/cube-ui-kit/commit/658f0b947ab942ba69db64fbdc9991c695d28425) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** Renamed the special `icon` string from `'checkbox'` to `'checkmark'` on `Item`, `ItemAction`, and `ItemBadge` since the rendered glyph is a checkmark, not a checkbox. Replace `icon="checkbox"` with `icon="checkmark"`. The associated `checkbox` style modifier was renamed to `checkmark` accordingly.

### Patch Changes

- [#1179](https://github.com/cube-js/cube-ui-kit/pull/1179) [`658f0b94`](https://github.com/cube-js/cube-ui-kit/commit/658f0b947ab942ba69db64fbdc9991c695d28425) Thanks [@tenphi](https://github.com/tenphi)! - Fixed `special` theme `outline` and `clear` fills resolving to the wrong layer for `selected & hovered`, `selected & focused` and `selected & hovered & pressed` states. Two state entries within the same `fill` map shared the same `#white.X` value (`hovered` ↔ `disabled` for outline; `'hovered | focused'` ↔ `'selected & disabled'` for clear). Tasty's `mergeEntriesByValue` pass coalesced them into a single high-priority OR-condition entry that then negated against the lower-priority `'selected & (hovered | focused)'` rule, making it resolve to `FALSE` for selected-hover/focus. Each alpha step now uses a unique value string, restoring the intended monotonic-contrast progression. See `src/data/Claude.md` for the underlying pitfall.

- [#1179](https://github.com/cube-js/cube-ui-kit/pull/1179) [`658f0b94`](https://github.com/cube-js/cube-ui-kit/commit/658f0b947ab942ba69db64fbdc9991c695d28425) Thanks [@tenphi](https://github.com/tenphi)! - Fixed `ItemAction` and `ItemBadge` rendering without variant styles when nested inside an `Item` / `ItemButton` with `type="outline-2"`. `ItemActionContext` now collapses `'outline-2'` to `'clear'` for child actions, matching the existing behavior for `'outline'` / `'item'` / `'header'` / `'card'`.

- [#1179](https://github.com/cube-js/cube-ui-kit/pull/1179) [`658f0b94`](https://github.com/cube-js/cube-ui-kit/commit/658f0b947ab942ba69db64fbdc9991c695d28425) Thanks [@tenphi](https://github.com/tenphi)! - Internal: migrated every color reference in `src/data/item-themes.ts` to use Glaze palette tokens directly, removing all dependencies on the legacy alias layer in `src/tokens/colors.ts` (e.g. `#dark` → `#surface-text`, `#dark-02` → `#surface-text-soft`, `#primary-text` → `#primary-accent-text`, `#primary-hover` → `#primary-accent-surface-hover`, `#primary` brand fill → `#primary-accent-surface`, `#light` → `#surface-3`, `#clear` → `transparent`, and the matching `danger` / `success` / `warning` / `note` ramps). Resolved values are unchanged — every alias was a direct re-export of the same Glaze token — so component visuals are identical. The legacy aliases in `colors.ts` are still exported for backwards compatibility with consumer code.

- [#1179](https://github.com/cube-js/cube-ui-kit/pull/1179) [`658f0b94`](https://github.com/cube-js/cube-ui-kit/commit/658f0b947ab942ba69db64fbdc9991c695d28425) Thanks [@tenphi](https://github.com/tenphi)! - Unified the `primary`-type fill ramp across all themes. `DANGER`, `SUCCESS`, `WARNING`, `NOTE` and `SPECIAL` now follow the same monotonically-darkening `accent-surface` → `-2` → `-3` (default → hover → pressed) ramp already used by the default theme, so contrast against the app background increases consistently with each interaction step in both light and dark schemes. Previously the colored themes used a `default` → `-hover` → `default` shape (no press feedback) and the special theme used a separate `accent-fill` / `accent-fill-hover` / `accent-fill` ramp.

  The special theme palette was renamed for consistency: `accent-fill` → `accent-surface`, `accent-fill-text` → `accent-surface-text`, `accent-fill-hover` → `accent-surface-hover`, plus new `accent-surface-2` and `accent-surface-3` steps. The legacy `accent-surface-hover` token is retained for the `#primary-hover` / `#<theme>-hover` color aliases consumed by external code.

  **Breaking (special theme tokens only):** `#special-accent-fill`, `#special-accent-fill-text`, and `#special-accent-fill-hover` were renamed to `#special-accent-surface`, `#special-accent-surface-text`, and `#special-accent-surface-hover` respectively. External consumers referencing these by name should update their references.

- [#1179](https://github.com/cube-js/cube-ui-kit/pull/1179) [`658f0b94`](https://github.com/cube-js/cube-ui-kit/commit/658f0b947ab942ba69db64fbdc9991c695d28425) Thanks [@tenphi](https://github.com/tenphi)! - Fixed keyboard focus ring on `RadioGroup`:

  - Classic `RadioGroup` (default `type="radio"`) — removed the redundant per-item wrapper outline; the inner radio circle already shows a `focused`-mod ring, and the duplicate wrapper ring driven by `:focus-within` also fired on mouse clicks.
  - Button / Tabs `RadioGroup` (`type="button"` / `type="tabs"`) — added a keyboard-only focus ring on the group container itself (none was rendered before, since the per-item `Item` themes only swap the border color on focus). Implemented via React Aria's `useFocusRing({ within: true })` reading `isFocusVisible` (not `isFocused`), so mouse clicks don't trigger it.

- [#1179](https://github.com/cube-js/cube-ui-kit/pull/1179) [`658f0b94`](https://github.com/cube-js/cube-ui-kit/commit/658f0b947ab942ba69db64fbdc9991c695d28425) Thanks [@tenphi](https://github.com/tenphi)! - `RadioGroup` with `type="tabs"`: the selected tab no longer looks active when the group is disabled. The selected-tab override now dims fill (`#surface` → `#surface.6`) and text (`#dark` → `#dark.3`) and drops `$item-shadow` for the `tabs & selected & disabled` state.

- [#1179](https://github.com/cube-js/cube-ui-kit/pull/1179) [`658f0b94`](https://github.com/cube-js/cube-ui-kit/commit/658f0b947ab942ba69db64fbdc9991c695d28425) Thanks [@tenphi](https://github.com/tenphi)! - Fixed a brief surface-color flash that appeared when toggling `isSelected` on `outline` / `outline-2` buttons (most visible inside `RadioGroup type="button"`) and when toggling `isDisabled` on `primary` buttons (e.g. on form submit). The flash came from a CSS-transition layer-count mismatch: tasty's `fill` renders single-color values as `background-color` only and two-color values as `background-color` + `--tasty-second-fill-color` + `background-image: linear-gradient(...)`. When a state with two layers transitioned to a state with one (or vice-versa), the gradient overlay snapped on/off instantly while `background-color` interpolated, exposing the base layer mid-transition.

  Every `fill` state map in `src/data/item-themes.ts` now uses the same two-layer shape across non-selected, selected, and disabled states, with the same opaque base color (`#surface`, `#surface-2`, `#surface-3`, or `#special-surface` per variant). Only the overlay tint changes between states, so `background-color`, `--tasty-second-fill-color`, and `background-image` all interpolate smoothly. Visuals are essentially unchanged — the brand-tinted overlays now composite over the variant's own base instead of the body surface, producing a sub-1-OKHSL-point lightness shift that's imperceptible in side-by-side comparisons.

## 0.138.6

### Patch Changes

- [#1177](https://github.com/cube-js/cube-ui-kit/pull/1177) [`bf362325`](https://github.com/cube-js/cube-ui-kit/commit/bf3623250190e80c856a4a4aaf9eb914acf561e7) Thanks [@tenphi](https://github.com/tenphi)! - Use `#surface-2` instead of `#surface` as the base fill for outline item actions and buttons across default, danger, success, warning, and note themes.

  This gives outline controls a slightly elevated background on surface-level containers.

## 0.138.5

### Patch Changes

- [#1176](https://github.com/cube-js/cube-ui-kit/pull/1176) [`80a44921`](https://github.com/cube-js/cube-ui-kit/commit/80a449217e1b44350a50e05990ab1b0c3c7e524c) Thanks [@tenphi](https://github.com/tenphi)! - `Tabs`: keep the inline rename input mounted when triggered from the tab menu. Previously the Menu popover's `<FocusScope restoreFocus>` would yank focus back to the trigger as soon as the menu started closing, fire `InlineInput`'s `submitOnBlur`, and unmount the input the user just opened — so clicking "Rename" appeared to do nothing.

  `InlineInput` now ignores blurs that happen within ~500ms of a programmatic `startEditing()` call (cleared on the first user keystroke). `TabButton` also retries focusing the input across the menu's exit transition as a belt-and-suspenders defense.

- [#1174](https://github.com/cube-js/cube-ui-kit/pull/1174) [`6aa0a511`](https://github.com/cube-js/cube-ui-kit/commit/6aa0a511f37131d26b38c702603c13c264e9d7b0) Thanks [@tenphi](https://github.com/tenphi)! - Add a new `#surface-4` neutral token and use it as the container background for radio-style tabs.

  This updates both `Tabs` and `RadioGroup` tabs mode to the new surface depth and registers the token in type and editor token metadata.

## 0.138.4

### Patch Changes

- [#1171](https://github.com/cube-js/cube-ui-kit/pull/1171) [`5a28ef76`](https://github.com/cube-js/cube-ui-kit/commit/5a28ef76505638619c212e930dc65beb335de2e0) Thanks [@tenphi](https://github.com/tenphi)! - Fix high-contrast scheme rendering of disabled brand-tinted chips on PRIMARY-style buttons. The `#<theme>-accent-disabled-surface` tokens (`primary`, `success`, `danger`, `warning`, `note`, `special`) had an inverted contrast pair (`[1.4, 1.3]` — first value > second), which made the chip slightly _less_ contrasty in high-contrast mode than in regular mode — opposite to the HC scheme's intent and inconsistent with every other contrast pair in `palette.ts`. Corrected to `[1.4, 1.5]`. Light and dark modes are unchanged; only the high-contrast scheme bumps from cr ≈ 1.3 to cr ≈ 1.5 against `#surface`.

- [#1171](https://github.com/cube-js/cube-ui-kit/pull/1171) [`5a28ef76`](https://github.com/cube-js/cube-ui-kit/commit/5a28ef76505638619c212e930dc65beb335de2e0) Thanks [@tenphi](https://github.com/tenphi)! - **Special theme**: `special`-variant components (`Button`, `ItemAction`, `ItemButton`, etc.) now render consistently across light, dark, and high-contrast schemes. Previously, dark mode inverted the brand-purple pressed/focused border (`#purple-text`, `mode: 'auto'`) and the PRIMARY disabled chip (`#primary-disabled`, scheme-adaptive neutral) — both visibly different from the light-mode design.

  The fix is a new standalone `specialTheme` in `src/tokens/palette.ts` (not extended from `defaultTheme`) whose tokens are all `mode: 'fixed'`, so the resolved OKHSL is identical in every scheme. It emits `#special-surface`, `#special-accent-fill`, `#special-accent-fill-hover`, `#special-accent-fill-text`, `#special-accent-text`, `#special-accent-disabled-surface`, and `#special-accent-disabled-surface-text`. The PRIMARY disabled state now uses a brand-tinted chip (`#special-accent-disabled-surface`) instead of a neutral grey, and OUTLINE's disabled fill no longer mirrors the `pressed` state. The legacy `#fixed-dark` and `#fixed-primary-text` aliases keep working — they now resolve to `#special-surface` and `#special-accent-text` respectively. Validation borders (`#danger-text` / `#success-text`) intentionally stay scheme-adaptive.

## 0.138.3

### Patch Changes

- [#1169](https://github.com/cube-js/cube-ui-kit/pull/1169) [`5434b4ef`](https://github.com/cube-js/cube-ui-kit/commit/5434b4ef8c16ed40e5fe4810e2f2ccfecb4bea3e) Thanks [@tenphi](https://github.com/tenphi)! - **Menu sub-menus**: a single outside click now closes the entire menu hierarchy. Previously, with one or more nested `Menu.SubMenuTrigger`s open, only the deepest sub-menu closed on the first outside click — the parent menu and intermediate sub-menus stayed open until additional clicks. React Aria's `useOverlay` invokes `onClose` only for the topmost overlay in its `visibleOverlays` stack, so the fix lives in `SubMenuTrigger`: the nested `Popover` now receives a `shouldCloseOnInteractOutside` predicate (mirroring `MenuTrigger`'s) that schedules the parent's `onClose` via `setTimeout(0)`. The existing `parentContext.isClosing` cascade then collapses every level. `usePopoverSync`'s peer-coordination semantics (closing siblings when one popover opens) are unchanged. Existing close paths — Escape, `DismissButton`, item selection — are untouched and continue to behave as before.

## 0.138.2

### Patch Changes

- [`3ae5eb54`](https://github.com/cube-js/cube-ui-kit/commit/3ae5eb54e53b45f49082316175efb6b4141688a0) Thanks [@tenphi](https://github.com/tenphi)! - Replace native HTML elements (`div`, `span`, `p`, `h1`–`h6`, `ul`/`li`, `strong`, `b`, `em`, `code`, `kbd`, `input`, `button`, `a`) with UI Kit components and replace hardcoded colors/pixel values with design tokens and Tasty units across all Storybook stories.

## 0.138.1

### Patch Changes

- [#1165](https://github.com/cube-js/cube-ui-kit/pull/1165) [`f1bfd1f7`](https://github.com/cube-js/cube-ui-kit/commit/f1bfd1f7a6b08862e4a6d0acd001800f7e8ba897) Thanks [@tenphi](https://github.com/tenphi)! - `ListBox`: fix checkbox colors in `isCheckable` mode so the unchecked background adapts to dark mode and the selected state uses the proper accent surface color, matching `Checkbox`.

## 0.138.0

### Minor Changes

- [#1145](https://github.com/cube-js/cube-ui-kit/pull/1145) [`20424549`](https://github.com/cube-js/cube-ui-kit/commit/204245492f151d254e109665d16ecb783a33f3cd) Thanks [@tenphi](https://github.com/tenphi)! - **Color system**: migrate to `@tenphi/glaze` and add built-in dark + high-contrast schemes.

  The color palette is now generated by [Glaze](https://github.com/tenphi/glaze) (OKHSL-based, contrast-aware) and emits three variants per token — light, dark, and high-contrast — wired through tasty's state aliases (`@dark`, `@hc`). Schemes activate from `data-schema="dark" | "light"` and `data-contrast="more" | "less"` on `<html>`, with `prefers-color-scheme` / `prefers-contrast` media-query fallbacks, so apps that opt in get adaptive theming with no per-component changes.

  - **New surface tokens**: `#surface`, `#surface-2`, `#surface-3` for backgrounds; `#surface-text`, `#surface-text-soft`, `#surface-text-soft-2`, `#surface-2-text`, `#surface-2-text-soft`, `#surface-3-text`, `#surface-3-text-soft` for text. The darkest text tokens are anchored at the bottom of Glaze's lightness window so they match the legacy `#dark` (OKHSL L≈12) in light mode and invert cleanly in dark/HC.
  - **New per-theme accent tokens**: `#primary-accent-surface`, `#primary-accent-text`, `#primary-accent-text-soft`, `#primary-accent-icon`, `#primary-accent-surface-hover`, `#primary-accent-surface-2/3`, plus matching `success-*` / `danger-*` / `warning-*` / `note-*` (and `purple-*` as a primary alias). Used by buttons, banners, tags, etc. The `*-text-soft` variants (`#primary-text-soft`, `#danger-text-soft`, …) are adaptive (mode auto) at AA-floor contrast (cr 4.5/7) — the right anchor for a less-prominent foreground that still meets AA in BOTH light and dark schemes (used as the LINK base color, with `*-text` taking over on hover).
  - **Other new tokens**: `#border`, `#focus`, `#placeholder`, `#disabled`, `#disabled-surface`, `#disabled-surface-text`, `#overlay`, `#shadow-sm` / `#shadow-md` / `#shadow-lg`, and `#surface-inverse` (fixed-mode "always dark" surface for tooltips and other elements that intentionally don't invert). `#disabled-surface` and `#disabled-surface-text` are adaptive contrast-driven tokens (cr ≈ 1.4 / 2.0 vs `#surface`) so the disabled state has perceptually identical "washed-out" look in light, dark, and HC schemes — replacing legacy `#dark.04` / `#dark-04` / `#white.6` patterns that became too contrasty in dark mode.
  - **PrismCode theme**: a new `#code-*` palette (`code-comment`, `code-punctuation`, `code-keyword`, `code-string`, `code-number`, `code-function`, `code-attribute`) with WCAG AA contrast against `#surface` in every scheme; diff insertion / deletion reuse `#success-*` / `#danger-*`.
  - **Backward compatibility**: every legacy color token (`#dark`, `#dark-01`…`#dark-05`, `#text`, `#minor`, `#shadow`, `#light`, `#dark-bg`, `#primary`, `#primary-text`, `#primary-bg`, `#primary-icon`, `#primary-hover`, `#primary-desaturated`, `#primary-disabled`, `#purple-01`…`#purple-04`, the full `#danger-*` / `#success-*` / `#warning-*` / `#note-*` families, `#disabled-surface-text`, `#disabled-surface`, `#focus`, `#pink`, `#clear`) keeps working and now adapts to dark/HC for free via the underlying Glaze tokens.
  - **Removed**: `#white` and `#black` as explicit token definitions — they are tasty built-ins and resolve automatically. The Storybook _Playground_ story was removed (use the dedicated playground).
  - **Storybook helpers**: `withDarkScheme()` and `withHighContrast()` decorators in `src/stories/decorators/withColorScheme.tsx` for previewing components in alternate schemes.
  - **Dependencies**: adds `@tenphi/glaze`; updates `@tenphi/tasty` to a build that emits `data-schema` / `data-contrast` predefined states; updates Storybook to `10.3.6`.

  Existing apps and components keep rendering identically in light mode (legacy aliases preserve current colors). To opt into dark mode, set `<html data-schema="dark">` (or rely on the user's system preference). Apps using hardcoded `#white` as a "page background" should switch to `#surface` so the body adapts with the scheme.

## 0.137.1

### Patch Changes

- [#1160](https://github.com/cube-js/cube-ui-kit/pull/1160) [`17d67406`](https://github.com/cube-js/cube-ui-kit/commit/17d67406ae519bba3dfee38cb5db42f77bf84f72) Thanks [@tenphi](https://github.com/tenphi)! - **InlineInput**: improved keyboard accessibility and stability.

  - New prop `keyboardActivation?: boolean` (default `true`). When enabled, the display element is keyboard-focusable (`tabIndex=0`, `role="button"`, `aria-roledescription="editable text"`) and responds to `Enter`, `F2`, and `Space` to enter edit mode. Hosts that already own keyboard activation (e.g. editable tabs whose `<button>` listens for `F2`) can pass `keyboardActivation={false}` to avoid creating a nested tab stop.
  - A keyboard focus ring (`#primary` token, rounded) appears on the display element when it receives keyboard focus (`useFocusRing`'s `isFocusVisible`). It is suppressed automatically while editing (focus is on the inner input) and when `keyboardActivation={false}` (so the host's focus ring is the one users see — as in `Tabs`). New `focused` modifier exposed on the root for consumers.
  - The display element now mirrors `isDisabled` / `isReadOnly` via `aria-disabled` / `aria-readonly`, and `aria-label` / `aria-labelledby` are forwarded to it when focusable.
  - Pointer activators (`onClick` / `onDoubleClick`) are now wired only when the chosen `editTrigger` actually needs them, instead of being always-on no-ops.
  - Internal fixes: `stopEditing()` reads the synchronous `isEditingRef` instead of a potentially stale render closure, and the ref mirror is updated via `useLayoutEffect` so torn-away concurrent renders cannot leak a stale value across commits.

  **Tabs**: editable tabs continue to be driven by `F2` / context-menu rename at the tab-button level; `InlineInput` now receives `keyboardActivation={false}` from `TabButton` so the inline title does not introduce an extra tab stop or a duplicate focus ring inside the tab.

  **Layout fix**: the InlineInput root is now `inline-flex` (with `align-items: baseline`) instead of `inline-block`, and the truncation moved to a new inner `Display` sub-element. CSS 2.1 §10.8.1 forces an `inline-block` with `overflow: hidden` to use its bottom margin edge as the baseline, which visibly shifted text upward inside surrounding line boxes (most noticeable inside Tabs' centered `Item.Label`). `inline-flex` derives its baseline from the first flex item's content baseline, restoring proper alignment with neighbouring text. Truncation, ellipsis, and the overflow auto-tooltip continue to work; only the host responsibility for clipping moves to the inner block, which doesn't perturb the parent baseline.

- [#1160](https://github.com/cube-js/cube-ui-kit/pull/1160) [`17d67406`](https://github.com/cube-js/cube-ui-kit/commit/17d67406ae519bba3dfee38cb5db42f77bf84f72) Thanks [@tenphi](https://github.com/tenphi)! - **InlineInput / Tabs**: truncate long values with an ellipsis and surface a tooltip with the full value when truncated.

  - **`InlineInput`** now renders as `display: inline-block` with `text-overflow: ellipsis` / `white-space: nowrap` / `overflow: hidden` capped at `max-width: 100%` in display mode. The truncation rules are relaxed while editing (`overflow: visible`, `white-space: normal`) so the auto-sizing input is never visually clipped.
  - New props `tooltip?: AutoTooltipValue` (default `true`) and `tooltipPlacement?: OverlayProps['placement']` (default `'top'`). `tooltip={true}` shows the full value as a tooltip when the text is truncated; `tooltip="..."` always shows a custom tooltip; `tooltip={false}` opts out. The tooltip is automatically suppressed while editing and when `renderDisplay` is used.
  - **`Tabs`**: editable tabs now route `<Tab tooltip>` through `InlineInput` (single tooltip owner) — `Item`'s own tooltip is disabled for editable tabs to avoid double-wrapping. Long editable tab titles now also truncate with an ellipsis and reveal the full title on hover/focus, with no extra configuration. Non-editable tabs are unchanged.

## 0.137.0

### Minor Changes

- [#1158](https://github.com/cube-js/cube-ui-kit/pull/1158) [`8088e59c`](https://github.com/cube-js/cube-ui-kit/commit/8088e59cb08bada245dc4273717badbb2febb015) Thanks [@tenphi](https://github.com/tenphi)! - **InlineInput**: new top-level component for inline-editable text, plus internal refactor of `Tabs` to use it.

  - `InlineInput` is a reusable inline-editing primitive. It inherits typography/color from its parent so it drops into headings, paragraphs, tab titles, table cells, etc. without style customization. Value and `isEditing` can each be controlled or uncontrolled.
  - Activation modes via `editTrigger`: `'dblclick'` (default), `'click'`, or `'none'` (programmatic only). The imperative ref exposes `startEditing()`, `stopEditing(submit?)`, `focus()`, and `getValue()` and works regardless of `editTrigger`.
  - Deterministic focus flow: focus is taken via `FocusScope autoFocus restoreFocus={false}`, blur is detected via `useFocusWithin` (not a manual `onBlur` + RAF guard). Tests / Playwright can drive `dblclick → type → blur` without waiting on frames.
  - Optimistic display: when controlled and the parent updates `value` asynchronously, the just-committed value is shown immediately to avoid flicker.
  - Async save with auto-rollback: `onSubmit` may return a `Promise`. On rejection the component reverts its optimistic value back to the actual `value` prop. A token guard prevents stale rejections from clobbering newer commits.

  `Tabs` now uses `InlineInput` internally for editable tab titles (no behaviour change for consumers — F2, double-click, "rename" menu, blur-to-submit, escape-to-cancel all work as before). The internal `EditableTitle` component and its `chainRaf` / multi-RAF focus dance are gone, which removes the race conditions that previously made the editing flow hard to drive deterministically.

## 0.136.1

### Patch Changes

- [#1156](https://github.com/cube-js/cube-ui-kit/pull/1156) [`0af1eff8`](https://github.com/cube-js/cube-ui-kit/commit/0af1eff8c6e88f75a965552ce1815d87be856eaf) Thanks [@tenphi](https://github.com/tenphi)! - Fix focus management for popover-based components (`Menu`, `Select`, `FilterPicker`, `Picker`) opening inside a contained `Dialog`.

  Previously, when a popover-based component opened inside an outer popover/modal `Dialog` (whose `FocusScope` contains focus), focus would land on the popover `<section>` itself or stay on the trigger button instead of moving to the appropriate element inside the popover (search input, first option, first menu item).

  Three independent fixes:

  - **`Dialog`** — now re-promotes focus to a priority element (`input[data-autofocus]`, `button[type="submit"]`, `button[data-type="primary"]`) when the dialog `<section>` itself is the active element. This recovers from a race between React's native `autoFocus` (mutation phase) and react-aria's focus-scope tree registration (layout phase). Fixes `FilterPicker`/`Picker` search inputs.
  - **`Menu` (`MenuTrigger`)** — its popover content is now wrapped in a `<FocusScope restoreFocus>` so the menu items register as a child scope of any outer contained `FocusScope`. Without this, the outer scope rejects focus moving into the menu items (in a portal, with no registered child scope) and yanks focus back to the menu trigger.
  - **`Select`** — its inner `<FocusScope>` now also has `autoFocus`. Select's listbox subtree is mounted unconditionally, so react-aria's `useSelectableCollection` autoFocus is consumed once on mount when the listbox isn't yet in the DOM. The `FocusScope` `autoFocus` runs each time the popover opens (the inner tree unmounts between opens) and explicitly focuses the listbox. The listbox `<ul>` also gets `outline: 0` so it never displays the browser's native focus ring (only the focused option does).

- [#1155](https://github.com/cube-js/cube-ui-kit/pull/1155) [`22041efb`](https://github.com/cube-js/cube-ui-kit/commit/22041efbd310b5cc2996cd549c75b37e746c72b6) Thanks [@solarrust](https://github.com/solarrust)! - ListBox: show drag handle on hover when item has a custom icon; remove danger theme from TabPicker close action

## 0.136.0

### Minor Changes

- [#1150](https://github.com/cube-js/cube-ui-kit/pull/1150) [`ad7624bb`](https://github.com/cube-js/cube-ui-kit/commit/ad7624bbf203e5bff36dbbf78e1dcbcd57cd0fae) Thanks [@tenphi](https://github.com/tenphi)! - **Menu / Tray**: gate mobile tray rendering behind a `mobileType` opt-in and let `Tray` accept `shouldCloseOnInteractOutside`.

  - `Tray` now accepts a `shouldCloseOnInteractOutside?: (element: Element) => boolean` prop and forwards it to React Aria's `useOverlay`. Without it, the underlying `useOverlay` unconditionally calls `stopPropagation` / `preventDefault` on outside pointer/click events whenever the tray is the topmost overlay, which can swallow clicks on sibling triggers (e.g. a second `MenuTrigger`). The new prop matches the existing API on `Popover`.
  - `MenuTrigger` no longer auto-swaps its `Popover` for a `Tray` on mobile screens. The previous behaviour relied on `useIsMobileDevice()` (which returns `true` in jsdom-style environments where `window.screen.width` is `0`), so the mobile branch could activate unintentionally. Opt in explicitly with `mobileType="tray"` (defaults to `'popover'`), mirroring the established `mobileType` API on `DialogTrigger`.
  - `MenuTrigger` now passes the same `shouldCloseOnInteractOutside` callback to both the `Popover` and `Tray` branches, so sibling-trigger clicks aren't swallowed in either overlay variant.

  This is a behavioural change for apps that intentionally relied on the implicit mobile tray. To restore the previous look, pass `mobileType="tray"` to the relevant `MenuTrigger`s.

### Patch Changes

- [#1150](https://github.com/cube-js/cube-ui-kit/pull/1150) [`ad7624bb`](https://github.com/cube-js/cube-ui-kit/commit/ad7624bbf203e5bff36dbbf78e1dcbcd57cd0fae) Thanks [@tenphi](https://github.com/tenphi)! - **Popover dismiss for plain Button / ItemButton**: a single click on a `Button` or `ItemButton` rendered outside an open popover now closes the popover AND fires the button's `onPress` in the same click. Previously the first click was always swallowed by `useOverlay`'s `shouldCloseOnInteractOutside` (which `stopPropagation`s outside clicks), so users had to click twice.

  - `Button` and `ItemButton` now mark their root with `data-popover-dismiss`.
  - `MenuTrigger`, `Select`, `ComboBox`, `FilterPicker`, and `Picker` recognize `[data-popover-dismiss]` outside-click targets and schedule their close via `setTimeout(0)` so the close lands AFTER the click event finishes (i.e. after the button's `onPress` runs). The predicate returns `false` so the click is not stopped.

  `Button`/`ItemButton` used as a popover trigger (wrapped by `PressResponder`/`MenuTrigger`) keep their existing trigger behaviour — the trigger branch matches first, the dismiss branch is never reached.

## 0.135.1

### Patch Changes

- [`a7917a28`](https://github.com/cube-js/cube-ui-kit/commit/a7917a28c44e9932ebf483fe38132dc5b7f25bef) Thanks [@tenphi](https://github.com/tenphi)! - Simplified the `input-autofill` recipe's `@autofill` alias to `:-webkit-autofill | :autofill`. Coverage is unchanged in practice (the dropped Chromium-internal pseudo-classes were redundant on top of `:-webkit-autofill`), and the resulting selector list avoids the `:is()` wrapper, fixing rendering in environments where `:is()` interacted poorly with the autofill rule.

## 0.135.0

### Minor Changes

- [#1148](https://github.com/cube-js/cube-ui-kit/pull/1148) [`ce0c49e4`](https://github.com/cube-js/cube-ui-kit/commit/ce0c49e41eed505c333fce737b8c6fe07a6a8718) Thanks [@tenphi](https://github.com/tenphi)! - `Layout.Center` now accepts an `isGoldenRatio` prop. When enabled, the content is positioned slightly above the geometric center using the golden ratio (~38.2% empty space above, ~61.8% below) for a more aesthetically pleasing placement. The behavior only applies while the content fits inside the container; otherwise default centering and scrolling are preserved.

### Patch Changes

- [#1149](https://github.com/cube-js/cube-ui-kit/pull/1149) [`e5f47ee8`](https://github.com/cube-js/cube-ui-kit/commit/e5f47ee87dbbb8d96707d1ba1e86332e972893f6) Thanks [@tenphi](https://github.com/tenphi)! - `TextInput` and other inputs that consume the `input-autofill` recipe now correctly suppress Chrome's autofill background and `appearance: menulist-button` when a suggestion is selected or previewed. The `@autofill` alias was extended (via `:is()` so unsupported pseudo-classes are gracefully ignored in Firefox / Safari instead of invalidating the whole rule) to cover `:autofill`, `:-internal-autofill-selected`, and `:-internal-autofill-previewed` in addition to `:-webkit-autofill`, and the inset background now uses the `#surface` token instead of a hard-coded white.

- [#1148](https://github.com/cube-js/cube-ui-kit/pull/1148) [`ce0c49e4`](https://github.com/cube-js/cube-ui-kit/commit/ce0c49e41eed505c333fce737b8c6fe07a6a8718) Thanks [@tenphi](https://github.com/tenphi)! - `Result` now sets a default `width: max 80ch` and centers itself horizontally (`margin: 0 auto`) in non-compact mode, capping the component at a comfortable reading width (~80 characters) on wide screens. Pass a `width` or `margin` prop to override.

- [#1146](https://github.com/cube-js/cube-ui-kit/pull/1146) [`ee4eeb13`](https://github.com/cube-js/cube-ui-kit/commit/ee4eeb1309d132ca9c32f77ca05c426a58fc6a01) Thanks [@tenphi](https://github.com/tenphi)! - `Result` now applies `text-wrap: balance` to the title and subtitle so multi-line headings break into more even-length lines.

- [#1148](https://github.com/cube-js/cube-ui-kit/pull/1148) [`ce0c49e4`](https://github.com/cube-js/cube-ui-kit/commit/ce0c49e41eed505c333fce737b8c6fe07a6a8718) Thanks [@tenphi](https://github.com/tenphi)! - Sub-element pseudo selectors now use Tasty’s `&::…` form (e.g. placeholders, track fill `::before`) so styles resolve reliably on `TextInput`, `CommandMenu` search input, and `Slider`.

## 0.134.0

### Minor Changes

- [#1143](https://github.com/cube-js/cube-ui-kit/pull/1143) [`1838eeeb`](https://github.com/cube-js/cube-ui-kit/commit/1838eeeb73b31579ace649b807e66cd3ee466667) Thanks [@tenphi](https://github.com/tenphi)! - `Tree` now drives all "scroll into view" through the internal virtualizer instead of `querySelector` + `scrollIntoView`. Two changes:

  - **Fix:** keyboard navigation now keeps the focused row visible even when the target lies outside the virtualizer's current overscan window. Previously the row's DOM node was queried before it was mounted, so `scrollIntoView` silently no-oped and the focus indicator could leave the viewport.
  - **New behavior:** a controlled `selectedKeys` change scrolls the first selected key into view. This lets parent components (e.g. file-tree consumers opening a file from outside the tree) bring the row into view without owning virtualizer math themselves. The effect retries once parents are expanded, so off-screen targets land correctly even when expansion is staged in a separate render.

## 0.133.0

### Minor Changes

- [#1140](https://github.com/cube-js/cube-ui-kit/pull/1140) [`af1736db`](https://github.com/cube-js/cube-ui-kit/commit/af1736db1e0b6de77e77a0c25deefabe4c7e6d51) Thanks [@solarrust](https://github.com/solarrust)! - **Tabs**: reorderable tab picker — when `isReorderable` is enabled and a tab picker is shown, items in the picker dropdown can be reordered via drag-and-drop or `Alt+Arrow` keyboard shortcuts.

- [#1142](https://github.com/cube-js/cube-ui-kit/pull/1142) [`fe05e4cd`](https://github.com/cube-js/cube-ui-kit/commit/fe05e4cdf5f49843427191018c57c3e8dbe41d06) Thanks [@tenphi](https://github.com/tenphi)! - **Tree**: revert `expandOnFolderClick`. Its row-level `stopPropagation()` on pointer/mouse events prevented document-level listeners from receiving them — most visibly, `Layout.Panel`'s resize (via React Aria's `useMove`) latched when the cursor released over a folder row in a `Tree` rendered inside a resizable panel. The default `treegrid` behavior (chevron expands, row activates selection) is unchanged.

### Patch Changes

- [#1142](https://github.com/cube-js/cube-ui-kit/pull/1142) [`fe05e4cd`](https://github.com/cube-js/cube-ui-kit/commit/fe05e4cdf5f49843427191018c57c3e8dbe41d06) Thanks [@tenphi](https://github.com/tenphi)! - **Tree**: fix virtualized scroll container growing past its fixed height. The previous structure made the outer `TreeElement` both a `display: flex` layout container and the `overflow: auto` scroll element, so the virtualizer's sizer (a flex child with `height: totalSize`) was squashed by `flex-shrink: 1` and the scroll area visibly grew as `@tanstack/react-virtual` re-measured rows during scroll. Scrolling now happens inside a dedicated block-level inner container, so the sizer's height is honored and the scroll viewport stays stable.

  The forwarded `ref` now points at this inner scroll container so consumers can read/write `scrollTop` directly. The `role="treegrid"` element (used internally by `useTree`) is its parent.

## 0.132.0

### Minor Changes

- [#1138](https://github.com/cube-js/cube-ui-kit/pull/1138) [`61b2eb40`](https://github.com/cube-js/cube-ui-kit/commit/61b2eb4004324756b4bbb49f6808d4ad6c04b5d2) Thanks [@tenphi](https://github.com/tenphi)! - Add `expandOnFolderClick` prop to `Tree`. When enabled, activating a non-leaf row toggles its expansion instead of triggering selection — useful for file-tree UX where only leaves are meaningful selection targets. Leaves still select normally; the chevron toggle, keyboard navigation, and right-click context menu continue to work independently.

  Activation rules:

  - Mouse click on a folder row → expand / collapse.
  - `Enter` on a folder row → expand / collapse (always, including in `isCheckable` trees, where it does NOT toggle the checkbox).
  - `Space` on a folder row → expand / collapse in non-checkable trees; in `isCheckable` trees `Space` is reserved for toggling the row's checkbox.

  Clicks that originate inside an interactive descendant of a folder row (chevron, checkbox, overflow `⋮` trigger, user-supplied buttons / links / inputs in the `prefix` and `actions` slots) no longer bubble up to the row's expand-on-click handler, so the chevron does not visibly double-toggle and inner controls do not have the side effect of expanding / collapsing the row.

- [#1138](https://github.com/cube-js/cube-ui-kit/pull/1138) [`61b2eb40`](https://github.com/cube-js/cube-ui-kit/commit/61b2eb4004324756b4bbb49f6808d4ad6c04b5d2) Thanks [@tenphi](https://github.com/tenphi)! - Add `menu`, `contextMenu`, `onAction`, `menuTriggerProps`, and `menuProps` to `Tree`. The new props mirror the `Tabs` API: `contextMenu={true}` renders a built-in `⋮` overflow trigger AND opens the same menu on right-click / Shift+F10; `'context-only'` keeps the right-click menu but hides the overflow trigger. Per-node overrides (`data.menu`, `data.contextMenu`, `data.onAction`) take precedence over tree-level defaults. An `onAction` supplied via `menuProps` is chained with the tree-level / per-node `onAction` callbacks so consumer-supplied handlers also fire.

  While re-wiring the row's `onKeyDown` for the menu / `expandOnFolderClick` shortcuts, the chained behavior of `Space` in `isCheckable` trees was preserved: pressing `Space` on a focused row toggles the row's checkbox AND continues to fire the tree's selection logic (matching the previous `mergeProps`-based chaining), so existing consumers see no change.

## 0.131.0

### Minor Changes

- [#1136](https://github.com/cube-js/cube-ui-kit/pull/1136) [`ed5887be`](https://github.com/cube-js/cube-ui-kit/commit/ed5887bee8b6435ed8699ccb194e8862e3ca630b) Thanks [@tenphi](https://github.com/tenphi)! - Added `shape` prop to `Tree` with `default` and `card` values for controlling border and radius. Added `containerPadding` prop for adjustable padding around the tree content via virtualizer configuration.

## 0.130.0

### Minor Changes

- [#1131](https://github.com/cube-js/cube-ui-kit/pull/1131) [`993fde86`](https://github.com/cube-js/cube-ui-kit/commit/993fde86bb6ce4f1022140bc3731a589efada1fd) Thanks [@tenphi](https://github.com/tenphi)! - Add `itemProps` prop to Tree for per-node customization of Item slots (prefix, actions, suffix, etc.) with access to node state (expanded, selected, checked)

- [#1131](https://github.com/cube-js/cube-ui-kit/pull/1131) [`993fde86`](https://github.com/cube-js/cube-ui-kit/commit/993fde86bb6ce4f1022140bc3731a589efada1fd) Thanks [@tenphi](https://github.com/tenphi)! - Add `size` prop to Tree (`'xsmall' | 'small' | 'medium' | 'large' | 'xlarge'`). Default row size changed from `small` to `medium`.

- [#1131](https://github.com/cube-js/cube-ui-kit/pull/1131) [`993fde86`](https://github.com/cube-js/cube-ui-kit/commit/993fde86bb6ce4f1022140bc3731a589efada1fd) Thanks [@tenphi](https://github.com/tenphi)! - Add virtualization to the Tree component using `@tanstack/react-virtual` for efficient rendering of large trees

### Patch Changes

- [#1134](https://github.com/cube-js/cube-ui-kit/pull/1134) [`e9857f51`](https://github.com/cube-js/cube-ui-kit/commit/e9857f51ff2729565f86d8afe577ac8715c98366) Thanks [@tenphi](https://github.com/tenphi)! - Fix `Button` disabled state resolution in `Button.Split` context.

  - Replace `??` chain with `||` so that `isLoading={false}` no longer blocks `splitContext.isDisabled` inheritance
  - Ensure `splitContext.isDisabled` always wins over child props (a disabled split button should disable all children)
  - Fix edge case where `isDisabled={false}` with `isLoading={true}` incorrectly resulted in a clickable loading button

- [#1130](https://github.com/cube-js/cube-ui-kit/pull/1130) [`15badca8`](https://github.com/cube-js/cube-ui-kit/commit/15badca848185c2e6a3b0808152f452dd06dd8eb) Thanks [@tenphi](https://github.com/tenphi)! - Fix popover positioning and premature closing in ComboBox, FilterPicker, and Picker.

  - Replace `react-transition-group` with `DisplayTransition` in the overlay system
  - Fix timing bug where overlay element didn't exist when `useOverlayPosition` ran, causing a flash at wrong position
  - Remove manual `updatePosition` workarounds (`chainRaf`) that were unreliable race-condition fixes
  - Remove `shouldUpdatePosition` timer hack from FilterPicker and Picker
  - Remove `react-transition-group` dependency

- [#1133](https://github.com/cube-js/cube-ui-kit/pull/1133) [`6b660836`](https://github.com/cube-js/cube-ui-kit/commit/6b660836271e8b6440f02911ce7f5145695e8f39) Thanks [@tenphi](https://github.com/tenphi)! - Fix `selectedKeys` in `Tab.menuProps` not working without manual `.# @cube-dev/ui-kit prefix

## 0.129.0

### Minor Changes

- [#1127](https://github.com/cube-js/cube-ui-kit/pull/1127) [`4742b843`](https://github.com/cube-js/cube-ui-kit/commit/4742b843cd4fb15704bcabef85717e7ecedd5852) Thanks [@tenphi](https://github.com/tenphi)! - Add `Tree` component — a hierarchical tree view built on React Aria/Stately with an Ant Design–compatible API for easy migration.

  - `treeData` accepts nested `{ key, title, children, isLeaf, isCheckable, isCheckboxDisabled }` nodes
  - Optional checkbox column via `isCheckable` with cascading parent/child state and `halfChecked` keys in `onCheck` payload
  - Controlled / uncontrolled `checkedKeys`, `expandedKeys`, and `selectedKeys` (single or multiple `selectionMode`)
  - Async `loadData` with per-row loading indicator; auto-expands lazy nodes after load
  - Per-node and per-tree `isDisabled`, `autoExpandParent`, custom `title` ReactNode
  - `rowStyles` prop forwarded to each row's underlying `Item` for visual customization

### Patch Changes

- [#1129](https://github.com/cube-js/cube-ui-kit/pull/1129) [`6e74d310`](https://github.com/cube-js/cube-ui-kit/commit/6e74d310899a03b5f9c3a4be941380300a1865bc) Thanks [@tenphi](https://github.com/tenphi)! - FilterPicker: Clear search value when the popover closes

- [#1127](https://github.com/cube-js/cube-ui-kit/pull/1127) [`4742b843`](https://github.com/cube-js/cube-ui-kit/commit/4742b843cd4fb15704bcabef85717e7ecedd5852) Thanks [@tenphi](https://github.com/tenphi)! - Update `@tenphi/tasty` to `2.1.1`.

  - Fix `$: '> SubElementName'` selector affix when the trailing element name matches the sub-element key (avoids duplicate key injection; placeholder behavior is correct).

  Migrated: `TreeNode` uses `@ts-expect-error` for `Checkbox` `onChange` (react-types / `AriaCheckboxProps`).

## 0.128.0

### Minor Changes

- [#1124](https://github.com/cube-js/cube-ui-kit/pull/1124) [`9d3785c4`](https://github.com/cube-js/cube-ui-kit/commit/9d3785c48998437b1115305e4db162235887ad18) Thanks [@tenphi](https://github.com/tenphi)! - Simplify `isLoadingItems` in `FilterPicker` and `FilterListBox` — it now shows a loading spinner in the search input suffix inside the popover instead of a full disclaimer. The trigger no longer shows a loading icon for `isLoadingItems`. Remove `loadingItemsLabel` prop. Unify `emptyLabel` to cover all empty states: when provided, it overrides both the "No items" and "No results found" defaults.

  During an in-flight server fetch (`filter={false}` + `isLoadingItems={true}`), stale items that do not text-match the current search are now hidden client-side via `contains`. This avoids confusing UI where unrelated stale items remain visible alongside the user's typed value. Once the fetch resolves and `isLoadingItems` flips back to `false`, the parent's items are shown as-is.

  Locally-injected selected custom values (the ones that persist via `customKeys` in multi-select with `allowsCustomValue`) now also respect the search input regardless of `filter={false}`. Previously they remained visible while the parent's items were filtered, which created an inconsistent UI. `filter={false}` only governs how parent-provided items are filtered — it does not exempt FilterListBox's own injected items.

  Improve virtual-focus behavior with `allowsCustomValue`:

  - While the user is typing and the server fetch is in flight, non-matching stale items are hidden and focus moves to the new custom-value suggestion so the user can press Enter to add it immediately.
  - When the fetch resolves with no matches, focus stays on the custom value.
  - When the fetch resolves with matches, focus moves to the first real item.
  - With client-side filtering, when no items match the search, focus moves to the custom-value suggestion (same UX as the server-side path).

## 0.127.3

### Patch Changes

- [#1122](https://github.com/cube-js/cube-ui-kit/pull/1122) [`6ae54b68`](https://github.com/cube-js/cube-ui-kit/commit/6ae54b686fef188acdf961846211bce8916df681) Thanks [@tenphi](https://github.com/tenphi)! - Update tasty to the latest.

## 0.127.2

### Patch Changes

- [#1120](https://github.com/cube-js/cube-ui-kit/pull/1120) [`197db607`](https://github.com/cube-js/cube-ui-kit/commit/197db60739d6a335fdcb233a8a26daf0ce59964b) Thanks [@tenphi](https://github.com/tenphi)! - Fix placeholder color in input recipes to use `#placeholder` token consistently

## 0.127.1

### Patch Changes

- [`712f6c5d`](https://github.com/cube-js/cube-ui-kit/commit/712f6c5dac9412acb72b4e907c099f0db6df928d) Thanks [@tenphi](https://github.com/tenphi)! - Update tasty to the latest with pipeline improvements.

## 0.127.0

### Minor Changes

- [`f8ef25e7`](https://github.com/cube-js/cube-ui-kit/commit/f8ef25e7a1498bded3808ebb93c6526661434116) Thanks [@tenphi](https://github.com/tenphi)! - Update `@tenphi/tasty` to `1.4.2`.

  - Hook-free `tasty()` components, enabling React Server Component compatibility.
  - New `tokenProps` option for exposing token keys as top-level component props.
  - Popularity-aware garbage collector for unused styles with `gc()`, `maybeGC()`, and `touch()` APIs.
  - Internal properties now overridable via `configure({ properties })`.
  - `filterBaseProps` is now generic — accepts strongly-typed props without casting.

- [#1116](https://github.com/cube-js/cube-ui-kit/pull/1116) [`b37f92b4`](https://github.com/cube-js/cube-ui-kit/commit/b37f92b4db5b9e17fcaf21bb87fa98bdd45d204c) Thanks [@tenphi](https://github.com/tenphi)! - Update `@tenphi/tasty` to `2.0.1`.

  - Unified hash-based class names across all rendering environments for stable cross-environment style deduplication.
  - New `presets` and `globalStyles` options in `configure()`.
  - Default `letterSpacing` in typography presets changed from `'0'` to `'normal'`.
  - Simplified GC to touch-count-driven mechanism — no longer requires `auto: true` configuration.
  - Fixed overlapping and duplicate CSS selectors produced by the condition simplifier.

  Migrated: removed deprecated `gc: { auto: true }` from `configure()` call (GC now runs automatically).

## 0.126.1

### Patch Changes

- [#1109](https://github.com/cube-js/cube-ui-kit/pull/1109) [`fb2b3e6d`](https://github.com/cube-js/cube-ui-kit/commit/fb2b3e6df036c535dea789217d29cec5c876d7f4) Thanks [@tenphi](https://github.com/tenphi)! - Fix Layout.Panel resize handler not working properly on touch devices by adding `touch-action: none` to prevent browser scroll interference during drag

- [#1110](https://github.com/cube-js/cube-ui-kit/pull/1110) [`a8f59f1f`](https://github.com/cube-js/cube-ui-kit/commit/a8f59f1f75e0184c7037b529536b5430415bbce5) Thanks [@tenphi](https://github.com/tenphi)! - fix(Tabs, RadioGroup): align radio/tabs size mapping

  Both `Tabs type="radio"` and `Radio.Tabs` now use the same two API sizes with consistent Item button mappings:

  - `large` (default): medium button (32px), 40px total
  - `medium`: xsmall button (24px), 32px total

- [#1113](https://github.com/cube-js/cube-ui-kit/pull/1113) [`e236b0cf`](https://github.com/cube-js/cube-ui-kit/commit/e236b0cf1b930041815868943cf237f83ba9240e) Thanks [@tenphi](https://github.com/tenphi)! - Update `@tenphi/tasty` to `1.2.0`.

  - All style handlers now accept CSS-wide keywords (`initial`, `inherit`, `revert`, `unset`, `revert-layer`)
  - New `longhand` modifier forces longhand CSS output for radius, padding, margin, scroll-margin, inset, and border
  - Unified placement style handler with hierarchical priority (longhands override shorthands)
  - New `scrollMargin` style with full directional support
  - `radius` now supports `inherit` value

## 0.126.0

### Minor Changes

- [#1107](https://github.com/cube-js/cube-ui-kit/pull/1107) [`c5357a7f`](https://github.com/cube-js/cube-ui-kit/commit/c5357a7f52651cf6fc9fad99259f0ce94bb67b2a) Thanks [@tenphi](https://github.com/tenphi)! - Upgrade `@tenphi/tasty` from 0.15.3 to 1.1.0.

  **Breaking changes:**

  - Font CSS custom properties renamed: `--font` → `--font-sans`, `--monospace-font` → `--font-mono`
  - Preset modifier syntax now uses `/` separator (e.g., `'t3 / strong'` instead of `'t3 strong'`)
  - Removed standalone `strong` and `em` typography presets (use modifiers instead: `'inherit / bold'`, `'inherit / italic'`)
  - The `1fs` unit is no longer supported; replaced with `1em`

## 0.125.1

### Patch Changes

- [#1105](https://github.com/cube-js/cube-ui-kit/pull/1105) [`afa94839`](https://github.com/cube-js/cube-ui-kit/commit/afa9483985a1cece863478f460c1066c7f989005) Thanks [@tenphi](https://github.com/tenphi)! - Improve `FilterPicker` and `Picker` performance: fewer redundant re-renders, memoized label and key lookups, trigger width measured only when the popover opens, and a controlled popover state so the trigger subtree reconciles normally.

## 0.125.0

### Minor Changes

- [#1103](https://github.com/cube-js/cube-ui-kit/pull/1103) [`f96c2caa`](https://github.com/cube-js/cube-ui-kit/commit/f96c2caaf79ed92854ce9786b33f55a5f17f69c4) Thanks [@tenphi](https://github.com/tenphi)! - `Tabs`: add `hideTabListScroll` prop to visually hide the custom horizontal scrollbar in the tab list and skip its tracking logic. Tab picker, scroll arrows, and fade indicators are unaffected.

## 0.124.4

### Patch Changes

- [#1101](https://github.com/cube-js/cube-ui-kit/pull/1101) [`76e8365a`](https://github.com/cube-js/cube-ui-kit/commit/76e8365a0870f29804eb1aa9976728601597f9f7) Thanks [@tenphi](https://github.com/tenphi)! - Fixed tab indicator not appearing when Tabs is rendered inside a lazy-visibility container (e.g., Dialog, collapsed panel). A ResizeObserver now detects when the container transitions from zero to non-zero width and recalculates the indicator position.

## 0.124.3

### Patch Changes

- [#1099](https://github.com/cube-js/cube-ui-kit/pull/1099) [`35b5910c`](https://github.com/cube-js/cube-ui-kit/commit/35b5910c7066c5083b0106c672fbf181088b692b) Thanks [@tenphi](https://github.com/tenphi)! - Update tasty to fix color space definition.

## 0.124.2

### Patch Changes

- [`ad603163`](https://github.com/cube-js/cube-ui-kit/commit/ad6031634a0c5041f1c200881de918cb33ad8411) Thanks [@tenphi](https://github.com/tenphi)! - Update tasty with support for different color spaces.

## 0.124.1

### Patch Changes

- [#1096](https://github.com/cube-js/cube-ui-kit/pull/1096) [`6a286379`](https://github.com/cube-js/cube-ui-kit/commit/6a286379347665c7de452b27d1644bdc1a7172e0) Thanks [@tenphi](https://github.com/tenphi)! - Propagate mods to TextInputBase in TextArea.

- [#1092](https://github.com/cube-js/cube-ui-kit/pull/1092) [`6afa2741`](https://github.com/cube-js/cube-ui-kit/commit/6afa2741b0d9287e427a6b7a4dc59bcb94d9a3fc) Thanks [@tenphi](https://github.com/tenphi)! - Refactor internal styled component sub-elements to use tasty `# @cube-dev/ui-kit selector syntax instead of raw CSS selectors (`'& svg'`, `'& code'`). Remove unused `Postfix`and`ButtonIcon`sub-element styles from`Menu` item styles.

## 0.124.0

### Minor Changes

- [#1093](https://github.com/cube-js/cube-ui-kit/pull/1093) [`c3530abe`](https://github.com/cube-js/cube-ui-kit/commit/c3530abe1e57751bb08f00ae2e9b3cfd06f66e14) Thanks [@tenphi](https://github.com/tenphi)! - Add `getFieldNames`, `isFieldDirty`, `getDirtyFieldNames`, `getValidFieldNames`, and `getInvalidFieldNames` methods to `CubeFormInstance`.

## 0.123.1

### Patch Changes

- [#1090](https://github.com/cube-js/cube-ui-kit/pull/1090) [`c4da7cec`](https://github.com/cube-js/cube-ui-kit/commit/c4da7cec7010df9aae7abba7c5840717ed0dd0a0) Thanks [@tenphi](https://github.com/tenphi)! - Update tasty with support of oklch input color values.

## 0.123.0

### Minor Changes

- [#1087](https://github.com/cube-js/cube-ui-kit/pull/1087) [`b04bfde1`](https://github.com/cube-js/cube-ui-kit/commit/b04bfde1ead7158ad4ed58a8dccff662302e0c5b) Thanks [@tenphi](https://github.com/tenphi)! - Add `#surface`, `#surface-2`, and `#surface-3` for layered backgrounds. `#light` now aliases `#surface-3`. Defaults that used `#dark-bg` (CopySnippet, CopyPasteBlock, disabled theme sample, scrollbar track, Storybook playground) use `#surface-2`. File- and radio-style tab fills use the surface scale instead of `#light` / `#white`. Prefer `#surface-2` over legacy `#dark-bg`; TypeScript named-color augmentation lists the surface tokens and no longer includes `dark-bg`.

### Patch Changes

- [#1088](https://github.com/cube-js/cube-ui-kit/pull/1088) [`3d8e4181`](https://github.com/cube-js/cube-ui-kit/commit/3d8e41812ac9c3ea06d0481a080d17828d1d201e) Thanks [@tenphi](https://github.com/tenphi)! - Defer `Tabs` `onTitleChange` with `requestAnimationFrame` so controlled title updates apply after React has committed state.

## 0.122.0

### Minor Changes

- [#1085](https://github.com/cube-js/cube-ui-kit/pull/1085) [`5d30524e`](https://github.com/cube-js/cube-ui-kit/commit/5d30524ec22db9e8d0ad86c33d67193d1a4413e1) Thanks [@tenphi](https://github.com/tenphi)! - Tabs: support `contextMenu="context-only"` — tab menu opens only via right-click and Shift+F10 (no ⋮ trigger); inline close remains available when `onDelete` is set alongside a non-empty `menu`. Adds exported `TabContextMenu` type.

## 0.121.7

### Patch Changes

- [`7351f030`](https://github.com/cube-js/cube-ui-kit/commit/7351f0306bdd2f2ac8dd1cd2e3e858f574e42d03) Thanks [@tenphi](https://github.com/tenphi)! - Update tasty to the latest version.

## 0.121.6

### Patch Changes

- [#1082](https://github.com/cube-js/cube-ui-kit/pull/1082) [`523f74ea`](https://github.com/cube-js/cube-ui-kit/commit/523f74eaa523893b3c9e524a7d2f9a89714dc537) Thanks [@tenphi](https://github.com/tenphi)! - Fix style props like `width` being applied to inner `<input>` element instead of the wrapper in TextInput, NumberInput, SearchInput, PasswordInput, TextArea, and Switch components.

- [`a86746f2`](https://github.com/cube-js/cube-ui-kit/commit/a86746f25df462ced0fa09e89adf386376d48591) Thanks [@tenphi](https://github.com/tenphi)! - Fix typography presets declaration.

- [#1082](https://github.com/cube-js/cube-ui-kit/pull/1082) [`523f74ea`](https://github.com/cube-js/cube-ui-kit/commit/523f74eaa523893b3c9e524a7d2f9a89714dc537) Thanks [@tenphi](https://github.com/tenphi)! - Standardize default `qa` (data-qa) values to PascalCase. Update selectors if you rely on these:

  - **FieldWrapper**: `Field_Message` → `FieldMessage`, `Field_Description` → `FieldDescription`
  - **Result**: `Result_Container` → `ResultContainer`

- [#1078](https://github.com/cube-js/cube-ui-kit/pull/1078) [`16ade014`](https://github.com/cube-js/cube-ui-kit/commit/16ade014d67749ca22ae97819d12442744ba4bdc) Thanks [@tenphi](https://github.com/tenphi)! - Upgrade to Vite 8 (Rolldown-powered), @vitejs/plugin-react v6, and Vitest 4.1. Remove unused storybook-addon-turbo-build. Migrate vitest config from deprecated esbuild option to oxc.

## 0.121.5

### Patch Changes

- [`24f83450`](https://github.com/cube-js/cube-ui-kit/commit/24f83450f07245e4f513f58ff73af214ec885c52) Thanks [@tenphi](https://github.com/tenphi)! - Update tasty to latest

## 0.121.4

### Patch Changes

- [`2089380f`](https://github.com/cube-js/cube-ui-kit/commit/2089380fdd3dcfb77337546308e6d1b3a0f1117b) Thanks [@tenphi](https://github.com/tenphi)! - Fix `Form` component not passing `qa` prop to the root element.

## 0.121.3

### Patch Changes

- [#1073](https://github.com/cube-js/cube-ui-kit/pull/1073) [`b76deb1d`](https://github.com/cube-js/cube-ui-kit/commit/b76deb1d20420c588dd2fed6f88bc2497f92bb8b) Thanks [@tenphi](https://github.com/tenphi)! - Update tasty to 0.8.1

## 0.121.2

### Patch Changes

- [#1071](https://github.com/cube-js/cube-ui-kit/pull/1071) [`80786328`](https://github.com/cube-js/cube-ui-kit/commit/807863288346d2bbd2678af9a74f5dcffc0b41af) Thanks [@tenphi](https://github.com/tenphi)! - Bump tasty to the latest version.

## 0.121.1

### Patch Changes

- [#1069](https://github.com/cube-js/cube-ui-kit/pull/1069) [`8d00caa9`](https://github.com/cube-js/cube-ui-kit/commit/8d00caa92275cee86e85ac4ce8661d396356a5c9) Thanks [@tenphi](https://github.com/tenphi)! - Update tasty to support infering property types.

## 0.121.0

### Minor Changes

- [#1067](https://github.com/cube-js/cube-ui-kit/pull/1067) [`8af42c73`](https://github.com/cube-js/cube-ui-kit/commit/8af42c732511957f37bf89e725c0ed6c93c72a3b) Thanks [@tenphi](https://github.com/tenphi)! - **Button.Split:** New compound component for split-button patterns. Supports two modes: **custom** (arbitrary `<Button>` children with joined radius) and **strict** (declarative `actions` array with built-in dropdown menu, controlled/uncontrolled selection). `type`, `theme`, `size`, and `isDisabled` are inherited by child buttons via context.

- [#1067](https://github.com/cube-js/cube-ui-kit/pull/1067) [`8af42c73`](https://github.com/cube-js/cube-ui-kit/commit/8af42c732511957f37bf89e725c0ed6c93c72a3b) Thanks [@tenphi](https://github.com/tenphi)! - **Tabs:** Added support for `icon`, `rightIcon`, `prefix`, `suffix`, `tooltip`, `isLoading`, and `loadingSlot` props on `Tabs.Tab`, inherited from the `Item` component. Tab icons are also shown in the TabPicker dropdown.

### Patch Changes

- [#1067](https://github.com/cube-js/cube-ui-kit/pull/1067) [`8af42c73`](https://github.com/cube-js/cube-ui-kit/commit/8af42c732511957f37bf89e725c0ed6c93c72a3b) Thanks [@tenphi](https://github.com/tenphi)! - **Button:** The dynamic `icon` callback now receives `pressed` in its mods argument. Use it to change the icon when the button is pressed (e.g., arrow up when menu is open, arrow down when closed).

- [#1067](https://github.com/cube-js/cube-ui-kit/pull/1067) [`8af42c73`](https://github.com/cube-js/cube-ui-kit/commit/8af42c732511957f37bf89e725c0ed6c93c72a3b) Thanks [@tenphi](https://github.com/tenphi)! - **Disclosure:** Removed default white background (`fill`) from the disclosure root. The component is now transparent by default; use `styles` or `contentStyles` to add a background when needed.

## 0.120.1

### Patch Changes

- [#1065](https://github.com/cube-js/cube-ui-kit/pull/1065) [`55403a6f`](https://github.com/cube-js/cube-ui-kit/commit/55403a6f26950979aca19198fc6919dcdd0134d5) Thanks [@tenphi](https://github.com/tenphi)! - Tooltip: limit max width to viewport to prevent overflow on small screens

## 0.120.0

### Minor Changes

- [#1063](https://github.com/cube-js/cube-ui-kit/pull/1063) [`0342a0f1`](https://github.com/cube-js/cube-ui-kit/commit/0342a0f1b358ab9f402cc8dadfe929998940a31b) Thanks [@tenphi](https://github.com/tenphi)! - Add `ItemCard` component — a convenience wrapper around `Item type="card"` that maps `title` to the card heading and `children` to the card body. Includes `ItemCard.Action` sub-component for inline actions.

## 0.119.1

### Patch Changes

- [#1061](https://github.com/cube-js/cube-ui-kit/pull/1061) [`e3b7999c`](https://github.com/cube-js/cube-ui-kit/commit/e3b7999c3bddfece0c2184f6e35d13db1bd38f4f) Thanks [@tenphi](https://github.com/tenphi)! - Fix Disclosure: pass `transitionDuration` as `$disclosure-transition` token so the height animation uses the same duration as the expand/collapse transition

## 0.119.0

### Minor Changes

- [#1059](https://github.com/cube-js/cube-ui-kit/pull/1059) [`aaca6486`](https://github.com/cube-js/cube-ui-kit/commit/aaca648681c80bce09b719e649f78609c0419f47) Thanks [@tenphi](https://github.com/tenphi)! - Migrate from internal tasty module to external `@tenphi/tasty` package.

  **Breaking changes:**

  - Removed sub-path exports: `@cube-dev/ui-kit/tasty/static`, `@cube-dev/ui-kit/tasty/zero`, `@cube-dev/ui-kit/tasty/zero/babel`, `@cube-dev/ui-kit/tasty/zero/next`
  - Consumers should import these directly from `@tenphi/tasty/static`, `@tenphi/tasty/zero`, `@tenphi/tasty/babel-plugin`, `@tenphi/tasty/next` instead

  **Internal changes:**

  - Removed internal `src/tasty/` directory (~133 files)
  - All internal imports now use `@tenphi/tasty` package
  - Fixed module augmentations in `src/tasty-augment.d.ts` to target `@tenphi/tasty` instead of removed internal modules
  - Added `isDevEnv` utility to `src/utils/is-dev-env.ts`

## 0.118.0

### Minor Changes

- [#1056](https://github.com/cube-js/cube-ui-kit/pull/1056) [`fada43b6`](https://github.com/cube-js/cube-ui-kit/commit/fada43b6aa93232dc85af5e03a0c4737054b5683) Thanks [@tenphi](https://github.com/tenphi)! - Add `isDismissable` option to progress toasts. When enabled, a "Hide" action button appears during loading, allowing users to temporarily dismiss the toast. The toast will not re-appear during the same loading cycle after being dismissed.

- [#1056](https://github.com/cube-js/cube-ui-kit/pull/1056) [`fada43b6`](https://github.com/cube-js/cube-ui-kit/commit/fada43b6aa93232dc85af5e03a0c4737054b5683) Thanks [@tenphi](https://github.com/tenphi)! - Rename `isDismissible` prop to `isDismissable` in Banner and Notification components for consistency with other components (Dialog, LayoutPanel, etc.). This is a breaking change - update your code to use `isDismissable` instead of `isDismissible`.

- [#1056](https://github.com/cube-js/cube-ui-kit/pull/1056) [`fada43b6`](https://github.com/cube-js/cube-ui-kit/commit/fada43b6aa93232dc85af5e03a0c4737054b5683) Thanks [@tenphi](https://github.com/tenphi)! - Add notification restore functionality. When an async action returns `false`, dismissed notifications can now be restored automatically.

### Patch Changes

- [#1056](https://github.com/cube-js/cube-ui-kit/pull/1056) [`fada43b6`](https://github.com/cube-js/cube-ui-kit/commit/fada43b6aa93232dc85af5e03a0c4737054b5683) Thanks [@tenphi](https://github.com/tenphi)! - Improve progress toast updates. Progress toasts now update in-place instead of removing and re-adding, preventing unnecessary exit/enter animations when data changes.

## 0.117.0

### Minor Changes

- [#1054](https://github.com/cube-js/cube-ui-kit/pull/1054) [`9bbc6de2`](https://github.com/cube-js/cube-ui-kit/commit/9bbc6de27b95f5f7d45503370a8fecf4c83aa1bb) Thanks [@tenphi](https://github.com/tenphi)! - Added `onBack` prop to `Layout.Header` component. When provided, a back button with arrow icon is rendered to the left of the title, allowing users to navigate back from the current page.

- [#1053](https://github.com/cube-js/cube-ui-kit/pull/1053) [`9b68b794`](https://github.com/cube-js/cube-ui-kit/commit/9b68b794ed9924cb5a9eec3b1eb5ba13956ec8a0) Thanks [@tenphi](https://github.com/tenphi)! - Added support for CSS string values (like percentages) for `maxSize` prop in Layout.Panel, added `minContentSize` prop to Layout component to control minimum content area between panels, and implemented natural boundaries logic so panels on opposite sides automatically prevent overlap and maintain minimum content space.

## 0.116.3

### Patch Changes

- [#1051](https://github.com/cube-js/cube-ui-kit/pull/1051) [`abe13ad2`](https://github.com/cube-js/cube-ui-kit/commit/abe13ad229aade781785264a212a446b5a262e4e) Thanks [@tenphi](https://github.com/tenphi)! - Fix slider track fill color in disabled state

## 0.116.2

### Patch Changes

- [#1048](https://github.com/cube-js/cube-ui-kit/pull/1048) [`3416f067`](https://github.com/cube-js/cube-ui-kit/commit/3416f067c59695c4fec19f39f77c0728c53b0703) Thanks [@tenphi](https://github.com/tenphi)! - Banner: Use Button component instead of Link for BannerLink implementation. This is an internal refactoring that maintains the same public API and visual appearance.

- [#1048](https://github.com/cube-js/cube-ui-kit/pull/1048) [`3416f067`](https://github.com/cube-js/cube-ui-kit/commit/3416f067c59695c4fec19f39f77c0728c53b0703) Thanks [@tenphi](https://github.com/tenphi)! - Fix okhsl color function to preserve opacity/alpha channel when converting to RGB. Previously, alpha values were silently dropped when using okhsl() colors in styles or tokens. Now okhsl() colors with alpha (e.g., `okhsl(240 50% 50% / .5)`) are correctly converted to `rgb()` format with alpha preserved.

- [#1050](https://github.com/cube-js/cube-ui-kit/pull/1050) [`f4f3f829`](https://github.com/cube-js/cube-ui-kit/commit/f4f3f829047b46471252c98e2ba7b720d8529954) Thanks [@tenphi](https://github.com/tenphi)! - Persist dismissed notification IDs in localStorage so they survive page reloads (24h TTL)

- [#1050](https://github.com/cube-js/cube-ui-kit/pull/1050) [`f4f3f829`](https://github.com/cube-js/cube-ui-kit/commit/f4f3f829047b46471252c98e2ba7b720d8529954) Thanks [@tenphi](https://github.com/tenphi)! - Add `actions` prop to Toast component to support interactive action buttons (e.g., Cancel button in progress toasts). Toasts with actions remain interactive and prevent overlay collapse.

## 0.116.1

### Patch Changes

- [#1045](https://github.com/cube-js/cube-ui-kit/pull/1045) [`552e078c`](https://github.com/cube-js/cube-ui-kit/commit/552e078c62a6ef776121cb008b994bd8f962c7dc) Thanks [@tenphi](https://github.com/tenphi)! - Toast: Make `useProgressToast` options parameter optional and require loading cycle before showing toast. Non-loading initial states are now silently ignored until a loading cycle occurs. Calling the hook with no argument now dismisses the toast.

## 0.116.0

### Minor Changes

- [#1044](https://github.com/cube-js/cube-ui-kit/pull/1044) [`696fd599`](https://github.com/cube-js/cube-ui-kit/commit/696fd599cbe98d2973456c2bbdcad1c356bb547a) Thanks [@tenphi](https://github.com/tenphi)! - Add support for default type styling in Tabs component. TabsAction now adapts its appearance based on tabs type (outline for default type, neutral for others).

### Patch Changes

- [#1042](https://github.com/cube-js/cube-ui-kit/pull/1042) [`32a07b40`](https://github.com/cube-js/cube-ui-kit/commit/32a07b40f3c804f1da0faaf4af04dbea154dcc33) Thanks [@tenphi](https://github.com/tenphi)! - Revert wrong font definition.

## 0.115.0

### Minor Changes

- [#1041](https://github.com/cube-js/cube-ui-kit/pull/1041) [`44d5512f`](https://github.com/cube-js/cube-ui-kit/commit/44d5512f1b91aff1ea6792154c7ce4b4d0d533a4) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking change:** Removed `reset` style property from tasty style system. Browser reset styles are now provided via recipes (`reset`, `button`, `input`, `input-autofill`, `input-placeholder`, `input-search-cancel-button`) registered in the UI kit configuration. Recipe names are now space-separated, with `|` separating base recipes from post-merge recipes.

  **Migration:**

  - Replace `reset: 'button'` with `recipe: 'reset button'`
  - Replace `reset: 'input'` with `recipe: 'reset input | input-autofill'` and add sub-element styles for `Placeholder` and `&::-webkit-search-cancel-button`

- [`c0931497`](https://github.com/cube-js/cube-ui-kit/commit/c09314970629e5312b60681461bd282572960301) Thanks [@tenphi](https://github.com/tenphi)! - Add style extend functionality to `tasty` style system, enabling state map merging, `@inherit` keyword, and property reset semantics.

  **New features:**

  - **State map extension mode**: When extending a component with a state map that doesn't include a `''` key, parent states are preserved and new states are appended
  - **State map replace mode**: When a state map includes a `''` key, it replaces all parent states (existing behavior)
  - **`@inherit` keyword**: Pull parent state values into child state maps, supporting both repositioning (extend mode) and cherry-picking (replace mode)
  - **`null` reset**: Use `null` as a property value to discard parent values and let recipe values fill in
  - **`false` tombstone**: Use `false` to block a property entirely, preventing both parent and recipe values

  **Behavior changes:**

  - Sub-element handling now uses strict equality (`=== null`) instead of loose equality (`== null`) for better semantic clarity

- [#1041](https://github.com/cube-js/cube-ui-kit/pull/1041) [`44d5512f`](https://github.com/cube-js/cube-ui-kit/commit/44d5512f1b91aff1ea6792154c7ce4b4d0d533a4) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking change:** Renamed design tokens used by the tasty style system:

  - `$leaf-sharp-radius` → `$sharp-radius`
  - `$card-shadow` → `$shadow` (in shadow.ts default and component styles)
  - `$fade-width` removed — fade now defaults to `calc(2 * var(--gap))`

  **New:** Tasty now ships with built-in defaults for core design tokens, so the style system works out of the box without a project-level token setup:

  - CSS `@property` registrations with initial values for `$gap` (4px), `$radius` (6px), `$border-width` (1px), `$outline-width` (3px), `$transition` (80ms), `$sharp-radius` (0px), `$bold-font-weight` (700)
  - Default `:root` variables for `--font`, `--monospace-font`, and `--border-color` (currentColor)

  These defaults are overridden by any tokens the consuming project sets on `:root`.

### Patch Changes

- [#1041](https://github.com/cube-js/cube-ui-kit/pull/1041) [`44d5512f`](https://github.com/cube-js/cube-ui-kit/commit/44d5512f1b91aff1ea6792154c7ce4b4d0d533a4) Thanks [@tenphi](https://github.com/tenphi)! - **Fix:** `preset="strong"` (and other modifier-only presets like `"italic"`, `"icon"`, `"tight"`) now correctly inherits typography instead of resolving to `--strong-*` CSS variables. When no preset name is provided, the base preset defaults to `inherit`.

- [#1041](https://github.com/cube-js/cube-ui-kit/pull/1041) [`44d5512f`](https://github.com/cube-js/cube-ui-kit/commit/44d5512f1b91aff1ea6792154c7ce4b4d0d533a4) Thanks [@tenphi](https://github.com/tenphi)! - **Fix:** Vendor-prefixed pseudo-classes (e.g. `:-webkit-autofill`, `:-moz-placeholder`) are now correctly tokenized as pseudo-classes instead of being misinterpreted as boolean modifiers (`[data-webkit-autofill]`).

- [#1041](https://github.com/cube-js/cube-ui-kit/pull/1041) [`44d5512f`](https://github.com/cube-js/cube-ui-kit/commit/44d5512f1b91aff1ea6792154c7ce4b4d0d533a4) Thanks [@tenphi](https://github.com/tenphi)! - **Internal refactoring:** Made token type definitions extensible in the tasty style system. Color names (`TastyNamedColors`), preset names (`TastyPresetNames`), and theme names (`TastyThemeNames`) are now defined via extensible interfaces instead of hardcoded unions.

  This change maintains full backward compatibility - all existing UI kit tokens continue to work via module augmentation. Projects can now augment these interfaces to register their own token names for autocomplete.

- [#1041](https://github.com/cube-js/cube-ui-kit/pull/1041) [`44d5512f`](https://github.com/cube-js/cube-ui-kit/commit/44d5512f1b91aff1ea6792154c7ce4b4d0d533a4) Thanks [@tenphi](https://github.com/tenphi)! - **New:** Predefined state aliases (`@name`) can now be defined inside sub-element blocks and are scoped to that sub-element and its nested children. Parent-level states are inherited; sub-element states do not leak to siblings.

## 0.114.0

### Minor Changes

- [#1034](https://github.com/cube-js/cube-ui-kit/pull/1034) [`10f3e422`](https://github.com/cube-js/cube-ui-kit/commit/10f3e4225028a70a116496de1d46315f2290574c) Thanks [@tenphi](https://github.com/tenphi)! - Refactored notifications system: replaced `NotificationsProvider` and `ToastProvider` with unified `OverlayProvider`. Removed `NotificationsBar` and `NotificationsDialog` components. Introduced new `Notification` component API with `useNotifications` and `usePersistentNotifications` hooks. The Root component now uses `OverlayProvider` instead of separate providers.

### Patch Changes

- [#1036](https://github.com/cube-js/cube-ui-kit/pull/1036) [`19d27844`](https://github.com/cube-js/cube-ui-kit/commit/19d27844326fafaac7a7b94440bf990f2c634802) Thanks [@tenphi](https://github.com/tenphi)! - Fix TabDropIndicator position recalculation when tab content changes during drag operations. The drop indicator now properly updates its position when any tab's content is modified.

## 0.113.1

### Patch Changes

- [#1032](https://github.com/cube-js/cube-ui-kit/pull/1032) [`4b57a4e8`](https://github.com/cube-js/cube-ui-kit/commit/4b57a4e868eabd411f5d16b8940c48db68c181ce) Thanks [@tenphi](https://github.com/tenphi)! - Fix Layout.Center component centering behavior by adjusting placeItems and placeContent styles.

- [#1031](https://github.com/cube-js/cube-ui-kit/pull/1031) [`c2c36157`](https://github.com/cube-js/cube-ui-kit/commit/c2c36157c18ea556743bb7c0820ec18721ed5cbf) Thanks [@tenphi](https://github.com/tenphi)! - Fix okhsl color conversion in production builds by registering okhsl as a built-in parser function instead of relying on a side-effect configure() call that can be tree-shaken away.

## 0.113.0

### Minor Changes

- [#1028](https://github.com/cube-js/cube-ui-kit/pull/1028) [`d3fed9e8`](https://github.com/cube-js/cube-ui-kit/commit/d3fed9e8e69c33ac091fbb97e5b0374b537084a1) Thanks [@tenphi](https://github.com/tenphi)! - Add support for arbitrary CSS function syntax in container queries. Functions like `scroll-state()` and `style()` can now be used directly in `@(...)` container queries and are passed through to CSS verbatim. The existing `# @cube-dev/ui-kit shorthand for custom property style queries remains unchanged and is still the recommended approach for querying CSS custom properties.

### Patch Changes

- [#1030](https://github.com/cube-js/cube-ui-kit/pull/1030) [`6079d7b0`](https://github.com/cube-js/cube-ui-kit/commit/6079d7b0e16cb542bf8eea51d91589c693bd1504) Thanks [@tenphi](https://github.com/tenphi)! - Fix Layout.Header breadcrumbs to no longer duplicate the title. Breadcrumbs now end with a trailing slash separator, and the title appears only once as the heading below.

## 0.112.0

### Minor Changes

- [#1024](https://github.com/cube-js/cube-ui-kit/pull/1024) [`b12a07ac`](https://github.com/cube-js/cube-ui-kit/commit/b12a07ac7fd355bc3dc4b9b1692033967687f6db) Thanks [@tenphi](https://github.com/tenphi)! - Add recipes feature to the tasty style system. Recipes are predefined, named style bundles registered via `configure({ recipes })` and applied to components via the `recipe` style property. Multiple recipes can be composed with commas (`recipe: 'card, elevated'`), and component styles always override recipe values. Recipes work with both runtime `tasty` and zero-runtime `tastyStatic`.

### Patch Changes

- [#1027](https://github.com/cube-js/cube-ui-kit/pull/1027) [`1e2ca928`](https://github.com/cube-js/cube-ui-kit/commit/1e2ca9284e9e71471068ae146fd1798e2209e94a) Thanks [@tenphi](https://github.com/tenphi)! - Fix Item description width to properly handle responsive sizing and prevent overflow issues.

## 0.111.2

### Patch Changes

- [#1021](https://github.com/cube-js/cube-ui-kit/pull/1021) [`6e677a27`](https://github.com/cube-js/cube-ui-kit/commit/6e677a27d438f91b944d387e1e6e74fb993e99ce) Thanks [@tenphi](https://github.com/tenphi)! - Fix ItemButton actions positioning for card type variant and disable pointer events when actions are not shown

## 0.111.1

### Patch Changes

- [#1022](https://github.com/cube-js/cube-ui-kit/pull/1022) [`5885ac14`](https://github.com/cube-js/cube-ui-kit/commit/5885ac1422f330a8a1a79a5b1cea1fdd47db61e3) Thanks [@tenphi](https://github.com/tenphi)! - Fixed Banner component description text styling by correcting the style selector from `Label` to `Description`. Improved display style system to respect user-provided `whiteSpace` prop, allowing it to override default white-space values set by `textOverflow`.

## 0.111.0

### Minor Changes

- [#1017](https://github.com/cube-js/cube-ui-kit/pull/1017) [`82100de3`](https://github.com/cube-js/cube-ui-kit/commit/82100de3dbd9957b4a2846be8e2744226f866c54) Thanks [@tenphi](https://github.com/tenphi)! - Added Banner component with Banner.Action and Banner.Link sub-components for displaying contextual notifications and alerts with support for danger, warning, note, and success themes.

### Patch Changes

- [#1018](https://github.com/cube-js/cube-ui-kit/pull/1018) [`8552358e`](https://github.com/cube-js/cube-ui-kit/commit/8552358e0e03f895d63d28105a50e8d3e518edc7) Thanks [@tenphi](https://github.com/tenphi)! - Fix button colors to ensure proper contrast and consistent styling across all button variants

- [#1018](https://github.com/cube-js/cube-ui-kit/pull/1018) [`8552358e`](https://github.com/cube-js/cube-ui-kit/commit/8552358e0e03f895d63d28105a50e8d3e518edc7) Thanks [@tenphi](https://github.com/tenphi)! - Fix color RGB custom property generation and @property syntax

  - Fix `convertColorChainToRgbChain` to correctly extract RGB values from `rgb(var(--name-color-rgb) / alpha)` patterns. Previously, `--current-color-rgb` was incorrectly set to the full `rgb()` expression instead of just the `var(--name-color-rgb)` reference.
  - Fix `INTERNAL_PROPERTIES` syntax: change invalid `<number> <number> <number>` syntax to valid `<number>+` for RGB triplet properties.
  - Automatically create companion `-rgb` custom properties when registering color `@property` definitions. Color properties (e.g., `#white`) now automatically get their `--white-color-rgb` companion with proper syntax and initial value derived from the color's initial value.

- [#1020](https://github.com/cube-js/cube-ui-kit/pull/1020) [`c60c03a3`](https://github.com/cube-js/cube-ui-kit/commit/c60c03a335c590f7600d2e75bac3a409e2d7c5d9) Thanks [@tenphi](https://github.com/tenphi)! - Fixed SubmitButton to properly disable when form is submitting, preventing double submissions.

- [#1016](https://github.com/cube-js/cube-ui-kit/pull/1016) [`c468f38b`](https://github.com/cube-js/cube-ui-kit/commit/c468f38b382b23043b1a46fc9c11499499e467a0) Thanks [@tenphi](https://github.com/tenphi)! - Set the default menu size inside popovers to max-content.

## 0.110.0

### Minor Changes

- [#1014](https://github.com/cube-js/cube-ui-kit/pull/1014) [`a7047d35`](https://github.com/cube-js/cube-ui-kit/commit/a7047d351138b43f92bd5c464d504d05ff5fd985) Thanks [@tenphi](https://github.com/tenphi)! - Add `#primary`, `#primary-text`, `#primary-bg`, `#primary-icon`, and `#primary-disabled` semantic color tokens. Internal components now use these primary tokens instead of purple variants. The original `#purple*` tokens remain available as aliases for backward compatibility.

### Patch Changes

- [#1012](https://github.com/cube-js/cube-ui-kit/pull/1012) [`cd316981`](https://github.com/cube-js/cube-ui-kit/commit/cd3169814b6fa916caf833b7cf27d8e6fa5fc6a0) Thanks [@tenphi](https://github.com/tenphi)! - Fix scrollbar color when scrollbar is hidden and add scrollbar color tokens (`#scrollbar-thumb-color`, `#scrollbar-track-color`)

- [#1013](https://github.com/cube-js/cube-ui-kit/pull/1013) [`9da597e0`](https://github.com/cube-js/cube-ui-kit/commit/9da597e042170552526c3a09f7a5a33355214758) Thanks [@tenphi](https://github.com/tenphi)! - Allow partial chunking for styles with `@starting-style`: top-level styles are still combined into a single chunk (required by CSS cascade), but sub-element styles are now kept in a separate chunk for better caching.

## 0.109.0

### Minor Changes

- [#1010](https://github.com/cube-js/cube-ui-kit/pull/1010) [`9f35c79e`](https://github.com/cube-js/cube-ui-kit/commit/9f35c79e171255e8a057a732e0247c5afd7a439c) Thanks [@tenphi](https://github.com/tenphi)! - - Fix Layout component z-index stacking by using DOM order instead of explicit z-index values
  - Add `doNotOverflow` prop to Layout component to control overflow behavior
  - **BREAKING**: Layout root element now defaults to `overflow: visible` instead of `overflow: hidden`. Use `doNotOverflow` prop to restore the previous behavior.

## 0.108.5

### Patch Changes

- [#1009](https://github.com/cube-js/cube-ui-kit/pull/1009) [`f6efe1dc`](https://github.com/cube-js/cube-ui-kit/commit/f6efe1dc1c1b5795d7d90bf0c7f5b9df3be5f43c) Thanks [@tenphi](https://github.com/tenphi)! - Fix TextArea controlled state handling to prevent cursor position reset when typing

- [#1006](https://github.com/cube-js/cube-ui-kit/pull/1006) [`93a65944`](https://github.com/cube-js/cube-ui-kit/commit/93a65944a0697e1b4c6a7a0288b397cebbdad9f6) Thanks [@tenphi](https://github.com/tenphi)! - Fix button reset styles by moving appearance, touchAction, and textDecoration from global reset to individual component styles

## 0.108.4

### Patch Changes

- [#1004](https://github.com/cube-js/cube-ui-kit/pull/1004) [`7032020f`](https://github.com/cube-js/cube-ui-kit/commit/7032020f6ce7676a8992f0bf932ed581a4faa533) Thanks [@tenphi](https://github.com/tenphi)! - Fix style leaking in LayoutHeader and TextInput components by adding more specific CSS selectors to prevent styles from affecting unintended child elements.

## 0.108.3

### Patch Changes

- [#1002](https://github.com/cube-js/cube-ui-kit/pull/1002) [`0890e022`](https://github.com/cube-js/cube-ui-kit/commit/0890e022fe1d57907dde6069993cf12821b98826) Thanks [@tenphi](https://github.com/tenphi)! - Fixed a bug where styles would intermittently disappear from elements after garbage collection. The issue occurred when multiple CSS rules were deleted at non-contiguous indices, causing index corruption for remaining rules.

## 0.108.2

### Patch Changes

- [#997](https://github.com/cube-js/cube-ui-kit/pull/997) [`7b19f4d5`](https://github.com/cube-js/cube-ui-kit/commit/7b19f4d55c04ad38444e3dc7615e25412434d22b) Thanks [@tenphi](https://github.com/tenphi)! - Add missing bold weight tokens in presets.

## 0.108.1

### Patch Changes

- [#994](https://github.com/cube-js/cube-ui-kit/pull/994) [`3516a129`](https://github.com/cube-js/cube-ui-kit/commit/3516a129658f8dac4e064c0df7c9ee78fa9b03eb) Thanks [@tenphi](https://github.com/tenphi)! - Export tasty.config.ts

- [#995](https://github.com/cube-js/cube-ui-kit/pull/995) [`cbc20da3`](https://github.com/cube-js/cube-ui-kit/commit/cbc20da3c86ab6bdf8d2f37af4e199afa6aff057) Thanks [@tenphi](https://github.com/tenphi)! - Fix unnecessary re-renders in Tabs component:

  - Fix actions width measurement effect dependency
  - Stabilize `getAllowedDropOperations` callback in drag/drop hooks

  Fix ItemButton missing hover/press/focus states by not overriding actionProps.mods

- [#994](https://github.com/cube-js/cube-ui-kit/pull/994) [`3516a129`](https://github.com/cube-js/cube-ui-kit/commit/3516a129658f8dac4e064c0df7c9ee78fa9b03eb) Thanks [@tenphi](https://github.com/tenphi)! - Migrate all `@keyframes` definitions to use object format for style values instead of raw CSS strings. This ensures consistent token processing and better type safety.

## 0.108.0

### Minor Changes

- [#988](https://github.com/cube-js/cube-ui-kit/pull/988) [`77b87cec`](https://github.com/cube-js/cube-ui-kit/commit/77b87cec90dbb00af09a07c0d7717bc89aa647f2) Thanks [@tenphi](https://github.com/tenphi)! - Add HueSlider component for selecting hue values (0-359) with a rainbow gradient track using okhsl color space. The thumb dynamically reflects the current hue color.

  Add `trackStyles`, `thumbStyles`, and `thumbTokens` props to the Slider component to enable customization of track and thumb elements. The thumb fill color can be customized via `#slider-thumb` and `#slider-thumb-hovered` color tokens.

- [#993](https://github.com/cube-js/cube-ui-kit/pull/993) [`8b539949`](https://github.com/cube-js/cube-ui-kit/commit/8b5399490a7fbc6d3e4d64726717a419125f8e6f) Thanks [@tenphi](https://github.com/tenphi)! - Add support for boolean `true` values in color tokens. When `true` is provided for a color token (`#name`), it converts to `transparent`. This works in:

  - Component styles: `#overlay: { '': true, ':hover': '#purple' }`
  - Tokens prop: `<Element tokens={{ '#overlay': true }} />`
  - Global config: `configure({ tokens: { '#surface': true } })`

  Boolean `false` skips the token entirely (no CSS output).

- [#993](https://github.com/cube-js/cube-ui-kit/pull/993) [`8b539949`](https://github.com/cube-js/cube-ui-kit/commit/8b5399490a7fbc6d3e4d64726717a419125f8e6f) Thanks [@tenphi](https://github.com/tenphi)! - Rename `showActionsOnHover` prop to `autoHideActions` in Item, ItemButton, and Tabs components. The new name better reflects the behavior: actions are hidden by default and revealed on hover, focus, or when an action is pressed.

- [#988](https://github.com/cube-js/cube-ui-kit/pull/988) [`77b87cec`](https://github.com/cube-js/cube-ui-kit/commit/77b87cec90dbb00af09a07c0d7717bc89aa647f2) Thanks [@tenphi](https://github.com/tenphi)! - Allow passing `false` to sub-element keys in tasty styles to remove all styles for that sub-element when extending/wrapping styled components.

  ```tsx
  const CustomTable = tasty(Table, {
    Cell: false, // Removes all Cell styles from the base component
  });
  ```

  Nullish values (`null`, `undefined`) are treated as ignored (no change to styles).

### Patch Changes

- [#989](https://github.com/cube-js/cube-ui-kit/pull/989) [`6fb56a68`](https://github.com/cube-js/cube-ui-kit/commit/6fb56a6865ccf388f6d6cc0afd8404d9d463d800) Thanks [@tenphi](https://github.com/tenphi)! - Fix nested Layout panels affecting parent layouts by splitting context into actions and state, and add LayoutContextReset component to isolate nested panel contexts.

  Layout.Panel now uses React portals for rendering, which allows panels to work correctly even when wrapped in custom components. This removes the need for child detection heuristics and ensures reliable panel positioning regardless of component composition.

- [#992](https://github.com/cube-js/cube-ui-kit/pull/992) [`945375c4`](https://github.com/cube-js/cube-ui-kit/commit/945375c4bdf22e5c8214fbac8bf3a84e40f181a8) Thanks [@tenphi](https://github.com/tenphi)! - Update Tabs component API to use `string` type instead of `Key` for all key-related props and callbacks. This aligns the public API with the internal implementation which already converts keys to strings for React Aria compatibility.

- [#993](https://github.com/cube-js/cube-ui-kit/pull/993) [`8b539949`](https://github.com/cube-js/cube-ui-kit/commit/8b5399490a7fbc6d3e4d64726717a419125f8e6f) Thanks [@tenphi](https://github.com/tenphi)! - Improve Tabs component styling with better element selectors and enhanced visual appearance. Updated shadow handling for file type tabs and refined scrollbar positioning in Layout components.

- [#993](https://github.com/cube-js/cube-ui-kit/pull/993) [`8b539949`](https://github.com/cube-js/cube-ui-kit/commit/8b5399490a7fbc6d3e4d64726717a419125f8e6f) Thanks [@tenphi](https://github.com/tenphi)! - Add styling props to Tabs component for sub-element customization: `tabListPadding`, `tabListStyles`, `prefixStyles`, and `suffixStyles`.

- [#993](https://github.com/cube-js/cube-ui-kit/pull/993) [`8b539949`](https://github.com/cube-js/cube-ui-kit/commit/8b5399490a7fbc6d3e4d64726717a419125f8e6f) Thanks [@tenphi](https://github.com/tenphi)! - Add `useMergeStyles` hook for merging base styles with sub-element style props. Simplifies accepting props like `tabListStyles`, `prefixStyles` that merge into `styles.TabList`, `styles.Prefix`.

## 0.107.0

### Minor Changes

- [#986](https://github.com/cube-js/cube-ui-kit/pull/986) [`43804e80`](https://github.com/cube-js/cube-ui-kit/commit/43804e8053815d2f060572307e4547253e544fe9) Thanks [@tenphi](https://github.com/tenphi)! - Improved sub-element selector affix (`# @cube-dev/ui-kit) with new capabilities:

  - **Compact syntax**: No spaces required around combinators (`'>Body>Row>'` now works)
  - **Pseudo-elements on root**: Use `$: '::before'` to style root pseudo-elements
  - **Pseudo on sub-elements**: Use `@` placeholder for pseudo on keyed elements (`$: '>@:hover'`)
  - **Multiple selectors**: Comma-separated patterns (`$: '::before, ::after'`)
  - **Sibling combinators**: Support `+` and `~` after elements (`$: '>Item+'`)
  - **Validation**: Standalone `+` or `~` warns and skips (targets outside root scope)

## 0.106.1

### Patch Changes

- [#984](https://github.com/cube-js/cube-ui-kit/pull/984) [`ee37ff63`](https://github.com/cube-js/cube-ui-kit/commit/ee37ff63fb3fe9151586ca4148ecff888827573f) Thanks [@tenphi](https://github.com/tenphi)! - Add qa prop to Toast.

## 0.106.0

### Minor Changes

- [#983](https://github.com/cube-js/cube-ui-kit/pull/983) [`48bc9c70`](https://github.com/cube-js/cube-ui-kit/commit/48bc9c70cb7777c4b7b728eb1ee3eb78bfe0192c) Thanks [@tenphi](https://github.com/tenphi)! - Add `#current` color token that maps to CSS `currentcolor` keyword. Supports opacity using `color-mix`:

  - `#current` → `currentcolor`
  - `#current.5` → `color-mix(in oklab, currentcolor 50%, transparent)`
  - `#current.$opacity` → `color-mix(in oklab, currentcolor calc(var(--opacity) * 100%), transparent)`

  Note: `#current` is a reserved token and cannot be overridden via `configure({ tokens: {...} })`. Using `#current` to define other color tokens will log a warning and be ignored.

- [#983](https://github.com/cube-js/cube-ui-kit/pull/983) [`48bc9c70`](https://github.com/cube-js/cube-ui-kit/commit/48bc9c70cb7777c4b7b728eb1ee3eb78bfe0192c) Thanks [@tenphi](https://github.com/tenphi)! - Add custom property opacity syntax for color tokens. You can now use `$name` syntax to reference a CSS custom property as the opacity value:

  - `#purple.$disabled` → `rgb(var(--purple-color-rgb) / var(--disabled))`
  - `#dark-05.$my-opacity` → `rgb(var(--dark-05-color-rgb) / var(--my-opacity))`

  This allows for dynamic opacity values that can be controlled via CSS custom properties.

### Patch Changes

- [#980](https://github.com/cube-js/cube-ui-kit/pull/980) [`9e6cd5da`](https://github.com/cube-js/cube-ui-kit/commit/9e6cd5dab2d290c0882d145c5c2d375c2a71fa24) Thanks [@tenphi](https://github.com/tenphi)! - Allow passing empty values (null, undefined, false, or empty object) to `useProgressToast` hook to immediately remove any existing toast without delay.

- [#980](https://github.com/cube-js/cube-ui-kit/pull/980) [`9e6cd5da`](https://github.com/cube-js/cube-ui-kit/commit/9e6cd5dab2d290c0882d145c5c2d375c2a71fa24) Thanks [@tenphi](https://github.com/tenphi)! - Add automatic theme-based icons to declarative `<Toast>` component, matching the behavior of `useToast` and `useProgressToast` hooks. Consolidate icon logic into a shared `getThemeIcon` helper.

## 0.105.1

### Patch Changes

- [#978](https://github.com/cube-js/cube-ui-kit/pull/978) [`744e9696`](https://github.com/cube-js/cube-ui-kit/commit/744e969674d2e4fd4b867357affdbdeb0128d83e) Thanks [@tenphi](https://github.com/tenphi)! - Add default theme-based icons to `useProgressToast` result states, matching the behavior of `toast.*()` API.

## 0.105.0

### Minor Changes

- [#977](https://github.com/cube-js/cube-ui-kit/pull/977) [`18cb18bd`](https://github.com/cube-js/cube-ui-kit/commit/18cb18bd965bf46064335d9340debcae82379fe6) Thanks [@tenphi](https://github.com/tenphi)! - Add support for dual-color `fill` style. When two color tokens are provided (e.g., `fill="#primary #secondary"`), the first color is applied as `background-color` and the second as a `background-image` gradient layer via a registered CSS custom property (`--tasty-second-fill-color`), enabling smooth CSS transitions. Explicit `backgroundImage` or `background` properties override the second color.

- [#975](https://github.com/cube-js/cube-ui-kit/pull/975) [`38152302`](https://github.com/cube-js/cube-ui-kit/commit/38152302f04338fd67084c18fa15b1865583ca1e) Thanks [@tenphi](https://github.com/tenphi)! - Replaced the toast system with a new implementation:

  - **New API**: `useToast()` hook with `toast()`, `toast.success()`, `toast.danger()`, `toast.warning()`, and `toast.note()` methods
  - **Progress toasts**: `useProgressToast()` hook for loading states that persist while `isLoading` is true
  - **Declarative usage**: `<Toast>` and `<Toast.Progress>` components for declarative toast rendering
  - **Default icons**: Each theme now has a predefined icon (can be overridden)
  - **Collapse on hover**: Toasts collapse when hovering the toast area to reveal content behind
  - **Deduplication**: Toasts with the same content are deduplicated automatically

  **Breaking changes:**

  - Removed `useToastsApi` hook - migrate to `useToast`
  - Removed `attention` theme - use `warning` instead
  - Renamed `header` prop to `title`

- [#974](https://github.com/cube-js/cube-ui-kit/pull/974) [`402d5618`](https://github.com/cube-js/cube-ui-kit/commit/402d56186104ebcdbba3841ef1a03804d33e8d5f) Thanks [@tenphi](https://github.com/tenphi)! - Add support for OKHSL color functions in style parsing and fix CSSWriter.add() method.

## 0.104.0

### Minor Changes

- [#972](https://github.com/cube-js/cube-ui-kit/pull/972) [`c703a035`](https://github.com/cube-js/cube-ui-kit/commit/c703a03573a509e79fa995d28e2efde09289f32b) Thanks [@tenphi](https://github.com/tenphi)! - Add `warning` and `note` themes to Button, Item, and ItemAction components. These themes are now available for all standard types (primary, secondary, outline, neutral, clear, link, item) in addition to the existing card type support.

- [#972](https://github.com/cube-js/cube-ui-kit/pull/972) [`c703a035`](https://github.com/cube-js/cube-ui-kit/commit/c703a03573a509e79fa995d28e2efde09289f32b) Thanks [@tenphi](https://github.com/tenphi)! - Add `Tabs.Action` component for prefix/suffix slot actions with automatic dividers and size inheritance from Tabs context

- [#972](https://github.com/cube-js/cube-ui-kit/pull/972) [`c703a035`](https://github.com/cube-js/cube-ui-kit/commit/c703a03573a509e79fa995d28e2efde09289f32b) Thanks [@tenphi](https://github.com/tenphi)! - Add `tabPickerPosition` and `scrollArrowsPosition` props to Tabs component for controlling where the tab picker and scroll arrows are rendered. Both accept `'prefix' | 'suffix'` with `'suffix'` as default.

- [#972](https://github.com/cube-js/cube-ui-kit/pull/972) [`c703a035`](https://github.com/cube-js/cube-ui-kit/commit/c703a03573a509e79fa995d28e2efde09289f32b) Thanks [@tenphi](https://github.com/tenphi)! - Add `showScrollArrows` prop to Tabs component for left/right navigation arrows that scroll overflowed tabs. Supports `true`, `false`, and `'auto'` (show only when overflow exists).

- [#972](https://github.com/cube-js/cube-ui-kit/pull/972) [`c703a035`](https://github.com/cube-js/cube-ui-kit/commit/c703a03573a509e79fa995d28e2efde09289f32b) Thanks [@tenphi](https://github.com/tenphi)! - Remove `panel` tab type and unify its visual style into the `file` type. The `file` type now uses border bottom highlight on selection instead of fill highlight.

## 0.103.0

### Minor Changes

- [#968](https://github.com/cube-js/cube-ui-kit/pull/968) [`b1322fdc`](https://github.com/cube-js/cube-ui-kit/commit/b1322fdcc7ea52ab7552100ef738ff7e2a4e3d04) Thanks [@tenphi](https://github.com/tenphi)! - Added drag-and-drop reordering and inline editing capabilities to Tabs component. Tabs can now be reordered by dragging, and tab titles can be edited inline by double-clicking. Added `showTabPicker` prop to display a dropdown menu for quick tab navigation when tabs overflow. Added `TabType` and `TabSize` type exports. Improved tab indicator positioning and state management. Added disabled state support to Item and ItemButton components.

### Patch Changes

- [#971](https://github.com/cube-js/cube-ui-kit/pull/971) [`08fa1670`](https://github.com/cube-js/cube-ui-kit/commit/08fa167064f5063fd6d379cc2b9d5c643d1696d1) Thanks [@tenphi](https://github.com/tenphi)! - Fixed inset, padding, and margin style handlers to correctly assign values to directions in the order they appear. Previously, `inset: 'right 1x top 0'` would incorrectly map values based on direction position rather than input order. Now values are correctly assigned: first value to first direction, second value to second direction, etc.

## 0.102.0

### Minor Changes

- [#966](https://github.com/cube-js/cube-ui-kit/pull/966) [`3244c5d9`](https://github.com/cube-js/cube-ui-kit/commit/3244c5d958e4f1cbcb5637a205ca5cf64d3a9fa9) Thanks [@tenphi](https://github.com/tenphi)! - Refactor color system to use OKHSL format with unified constants

  ### What's changed:
  - Converted all color tokens from RGB to OKHSL format for perceptually uniform color manipulation
  - Added color constants (`PURPLE_HUE`, `DANGER_HUE`, `MAIN_SATURATION`, etc.) for consistent color values across themes
  - Moved color conversion utilities (`hslToRgb`, `okhslToRgb`) to separate files (`hsl-to-rgb.ts`, `okhsl-to-rgb.ts`)
  - Renamed utility files to kebab-case for consistency (`filter-base-props.ts`, `get-display-name.ts`, etc.)
  - Removed unused color tokens (`#draft`, `#dark-75`, `#pink-02`, `#pink-8`, `#pink-9`)
  - Fixed hardcoded RGB value in `FileTabs` component to use `#border` token

  ### Why:

  OKHSL provides perceptually uniform color space, making it easier to create consistent color variations. Using constants ensures all theme colors maintain consistent saturation and lightness values.

  ### Technical details:
  - All color tokens now use `okhsl()` format
  - Color conversion utilities properly handle OKHSL → RGB conversion for CSS variable generation
  - Internal file organization improved with consistent naming conventions

- [#966](https://github.com/cube-js/cube-ui-kit/pull/966) [`3244c5d9`](https://github.com/cube-js/cube-ui-kit/commit/3244c5d958e4f1cbcb5637a205ca5cf64d3a9fa9) Thanks [@tenphi](https://github.com/tenphi)! - Add warning theme and rename note theme across components

  ### What's changed:
  - Added `warning` theme support to `Badge`, `Tag`, and `Item` components
  - Renamed previous `note` theme to `warning` (yellow/amber) across the codebase
  - Added new `note` theme (violet) for informational content, available for `card` type items
  - Updated component documentation and stories to reflect new themes
  - Updated notification icons to use `warning` theme instead of `note`

  ### Components affected:
  - `Badge`: Added `warning` theme option
  - `Tag`: Added `warning` theme option
  - `Item`: Added `warning.card` and `note.card` theme variants
  - `NotificationIcon`: Changed default/attention from `note` to `warning` colors

  ### Migration:
  - If you were using `theme="note"` on `Badge` or `Tag` components, change to `theme="warning"` for the same yellow/amber appearance
  - For violet informational cards, use `type="card" theme="note"` on `Item` component
  - Notification icons now use warning colors by default (previously note colors)

## 0.101.0

### Minor Changes

- [#964](https://github.com/cube-js/cube-ui-kit/pull/964) [`1a2388be`](https://github.com/cube-js/cube-ui-kit/commit/1a2388be161ab19f55a7290792bc6f6113c2a327) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** `ItemAction` now inherits `isDisabled` state from parent `Item` or `ItemButton` via context. When the parent component is disabled, all nested `ItemAction` components are automatically disabled.

  To keep an action enabled when the parent is disabled, explicitly set `isDisabled={false}` on the `ItemAction`:

  ```jsx
  <Item
    isDisabled
    actions={
      <>
        <ItemAction icon={<IconEdit />} tooltip="Disabled with parent" />
        <ItemAction
          icon={<IconTrash />}
          tooltip="Still enabled"
          isDisabled={false}
        />
      </>
    }
  >
    Disabled item with one enabled action
  </Item>
  ```

## 0.100.0

### Minor Changes

- [#960](https://github.com/cube-js/cube-ui-kit/pull/960) [`d89a036e`](https://github.com/cube-js/cube-ui-kit/commit/d89a036e578591fe20f22a21a0c37c41f9c9daf5) Thanks [@tenphi](https://github.com/tenphi)! - Add `@properties` support for defining CSS `@property` at-rules in tasty styles.

  **New features:**

  - Define CSS custom properties with `@properties` in styles using token syntax (`$name`, `#name`)
  - Color tokens (`#name`) auto-set `syntax: '<color>'` and default `initialValue: 'transparent'`
  - Double-prefix syntax (`$name`, `##name`) for referencing property names in transitions and animations
  - `useProperty()` hook and `injector.property()` now accept token syntax
  - Global properties can be configured via `configure({ properties: {...} })`

  **Example:**

  ```jsx
  // Global properties (optional)
  configure({
    properties: {
      $rotation: { syntax: "<angle>", initialValue: "0deg" },
    },
  });

  // Local properties in styles
  const Component = tasty({
    styles: {
      "@properties": {
        $scale: { syntax: "<number>", initialValue: 1 },
        "#accent": { initialValue: "purple" }, // syntax: '<color>' auto-set
      },
      transform: "rotate($rotation) scale($scale)",
      transition: "$rotation 0.3s, $scale 0.2s", // outputs: --rotation 0.3s, --scale 0.2s
    },
  });
  ```

- [#960](https://github.com/cube-js/cube-ui-kit/pull/960) [`d89a036e`](https://github.com/cube-js/cube-ui-kit/commit/d89a036e578591fe20f22a21a0c37c41f9c9daf5) Thanks [@tenphi](https://github.com/tenphi)! - Add color token support to `fade` style property. You can now specify custom transparent and opaque colors for the gradient mask, and use multiple comma-separated groups to apply different colors per direction.

  Add multi-group support to `border` style property. Multiple comma-separated groups allow cascading border definitions where later groups override earlier ones for conflicting directions (e.g., `border="1bw #red, 2bw #blue top"`).

- [#962](https://github.com/cube-js/cube-ui-kit/pull/962) [`09db7bee`](https://github.com/cube-js/cube-ui-kit/commit/09db7bee295e5df4ebe141a3ed9dc68294708ed5) Thanks [@tenphi](https://github.com/tenphi)! - Improve background style handling in Tasty. Add `image` style for background images. The `fill` handler now supports all background CSS properties (`backgroundPosition`, `backgroundSize`, `backgroundRepeat`, `backgroundAttachment`, `backgroundOrigin`, `backgroundClip`). Add `background` and `image` transition semantic names. Deprecate `backgroundColor`, `backgroundImage`, and `background` styles in favor of `fill`, `image`, and separate background properties.

- [#960](https://github.com/cube-js/cube-ui-kit/pull/960) [`d89a036e`](https://github.com/cube-js/cube-ui-kit/commit/d89a036e578591fe20f22a21a0c37c41f9c9daf5) Thanks [@tenphi](https://github.com/tenphi)! - Added `useKeyframes` and `useProperty` React hooks for declarative CSS @keyframes and @property definitions. These hooks follow the same patterns as existing hooks like `useStyles` and `useRawCSS`, using `useInsertionEffect` for proper style injection and cleanup.

- [#963](https://github.com/cube-js/cube-ui-kit/pull/963) [`290cfa6c`](https://github.com/cube-js/cube-ui-kit/commit/290cfa6c9b76544bb658723dc6b7ff0f4d003f75) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** Changed `outline` style syntax to use slash separator for offset: `outline: '2px solid #red / 4px'` instead of the previous space-separated format. Also added `outlineOffset` as a direct style prop.

- [#963](https://github.com/cube-js/cube-ui-kit/pull/963) [`290cfa6c`](https://github.com/cube-js/cube-ui-kit/commit/290cfa6c9b76544bb658723dc6b7ff0f4d003f75) Thanks [@tenphi](https://github.com/tenphi)! - Added slash separator support in style parser. Style values can now use `/` surrounded by whitespace to define parts (e.g., `'ellipsis / 3'`, `'2px solid #red / 4px'`). Each part is available via `groups[n].parts` array for style handlers.

- [#960](https://github.com/cube-js/cube-ui-kit/pull/960) [`d89a036e`](https://github.com/cube-js/cube-ui-kit/commit/d89a036e578591fe20f22a21a0c37c41f9c9daf5) Thanks [@tenphi](https://github.com/tenphi)! - Added `Tabs` component for organizing content into multiple panels with full accessibility support via React Aria. The component supports multiple visual styles (default, panel, radio), tab deletion, inline title editing, lazy rendering with content caching, and proper integration with Layout components for stretching panels to fill remaining space.

- [#963](https://github.com/cube-js/cube-ui-kit/pull/963) [`290cfa6c`](https://github.com/cube-js/cube-ui-kit/commit/290cfa6c9b76544bb658723dc6b7ff0f4d003f75) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking:** Enhanced `textOverflow` style handler with automatic setup for text truncation. Previously, `textOverflow: 'ellipsis'` only set `text-overflow: ellipsis` (which doesn't work without `overflow: hidden`). Now it automatically adds `overflow: hidden` and `white-space: nowrap` for single-line ellipsis, making it actually functional.

  New features:

  - `textOverflow: 'ellipsis'` - single-line truncation with ellipsis (now works correctly)
  - `textOverflow: 'ellipsis / 3'` - multi-line truncation (3 lines) with `-webkit-line-clamp`
  - `textOverflow: 'clip'` - single-line clip with `overflow: hidden`

  The `displayStyle` handler now manages `display`, `hide`, `textOverflow`, `overflow`, and `whiteSpace` together. User-provided `overflow` and `whiteSpace` values take precedence over auto-generated ones from `textOverflow`.

- [#958](https://github.com/cube-js/cube-ui-kit/pull/958) [`22e0adc7`](https://github.com/cube-js/cube-ui-kit/commit/22e0adc7e3dadc1a22cb30541934431c52ffe761) Thanks [@tenphi](https://github.com/tenphi)! - ### Added

  - Predefined tokens in `configure()`: Define reusable tokens (`$name` for values, `#name` for colors) that are replaced during style parsing. Unlike component-level `tokens` prop, predefined tokens are baked into the generated CSS for better performance and consistency.

  ```ts
  configure({
    tokens: {
      $spacing: "2x",
      "$card-padding": "4x",
      "#accent": "#purple",
    },
  });

  // Use in styles - tokens are replaced at parse time
  const Card = tasty({
    styles: {
      padding: "$card-padding", // → calc(4 * var(--gap))
      fill: "#accent", // → var(--purple-color)
    },
  });
  ```

  - Plugins can now provide predefined tokens via the `tokens` property in `TastyPlugin`.

### Patch Changes

- [#963](https://github.com/cube-js/cube-ui-kit/pull/963) [`290cfa6c`](https://github.com/cube-js/cube-ui-kit/commit/290cfa6c9b76544bb658723dc6b7ff0f4d003f75) Thanks [@tenphi](https://github.com/tenphi)! - Aligned babel plugin configuration interface with runtime `TastyConfig`. The `TastyZeroConfig` now supports `plugins` and `parserCacheSize` options, and uses the shared `configure()` function internally.

- [#963](https://github.com/cube-js/cube-ui-kit/pull/963) [`290cfa6c`](https://github.com/cube-js/cube-ui-kit/commit/290cfa6c9b76544bb658723dc6b7ff0f4d003f75) Thanks [@tenphi](https://github.com/tenphi)! - Reorganized internal style chunk definitions. Display-related styles (`display`, `hide`, `textOverflow`, `overflow`, `whiteSpace`, `scrollbar`) are now in a DISPLAY chunk. Layout styles (`flow`, `gap`, grid/flex properties) are in a separate LAYOUT chunk.

- [#963](https://github.com/cube-js/cube-ui-kit/pull/963) [`290cfa6c`](https://github.com/cube-js/cube-ui-kit/commit/290cfa6c9b76544bb658723dc6b7ff0f4d003f75) Thanks [@tenphi](https://github.com/tenphi)! - Consolidated style handlers to reduce redundant handler registrations:

  - `widthStyle` now handles `minWidth`, `maxWidth` directly
  - `heightStyle` now handles `minHeight`, `maxHeight` directly
  - `presetStyle` now handles all typography props (`fontSize`, `lineHeight`, `fontWeight`, `letterSpacing`, `textTransform`, `fontStyle`, `fontFamily`, `font`) with or without `preset` defined

  Font props support number values: `fontSize={14}` → `font-size: 14px`, `fontWeight={700}` → `font-weight: 700`.

  The `font` prop has special handling: `font="monospace"` → `var(--monospace-font)`, `font={true}` → `var(--font)`, `font="CustomFont"` → `CustomFont, var(--font)`. The `fontFamily` prop is a direct value without fallback.

- [#959](https://github.com/cube-js/cube-ui-kit/pull/959) [`ed477654`](https://github.com/cube-js/cube-ui-kit/commit/ed4776543ce0cf2f02fd629f149100d7d0a8f9ec) Thanks [@tenphi](https://github.com/tenphi)! - Add custom style handlers API via `configure()` and plugins. Handlers transform style properties into CSS declarations and replace built-in handlers for the same style name. Export `styleHandlers` object for delegating to built-in behavior when extending.

- [#961](https://github.com/cube-js/cube-ui-kit/pull/961) [`46e84833`](https://github.com/cube-js/cube-ui-kit/commit/46e8483379a8260888e00f682831093daaac3813) Thanks [@tenphi](https://github.com/tenphi)! - Fix FilterListBox custom value styles not appearing until hover and leaking to other items after filter is cleared. The issue was caused by ListBox virtualization using index-based keys instead of actual item keys, causing React to incorrectly reuse DOM elements. Added `getItemKey` to the virtualizer to use actual item keys for proper DOM reconciliation.

  Additionally, when `allowsCustomValue` is enabled and there are filtered items visible, the custom value option is now visually separated from the filtered results using a section divider. The visibility check for filtered items now also considers previously-added custom values, ensuring the separator is shown when a search term matches an existing custom item.

- [#963](https://github.com/cube-js/cube-ui-kit/pull/963) [`290cfa6c`](https://github.com/cube-js/cube-ui-kit/commit/290cfa6c9b76544bb658723dc6b7ff0f4d003f75) Thanks [@tenphi](https://github.com/tenphi)! - Refactored `inset` style handler with smart output strategy:

  - When using the `inset` prop or `insetBlock`/`insetInline` props: outputs `inset` CSS shorthand for efficiency
  - When using individual `top`, `right`, `bottom`, `left` props: outputs individual CSS properties to allow proper CSS cascade with modifiers

  This fix resolves an issue where conditional modifiers on individual direction props (e.g., `top: { '': 0, 'side=bottom': 'initial' }`) would incorrectly override all four directions instead of just the specified one.

- [#959](https://github.com/cube-js/cube-ui-kit/pull/959) [`ed477654`](https://github.com/cube-js/cube-ui-kit/commit/ed4776543ce0cf2f02fd629f149100d7d0a8f9ec) Thanks [@tenphi](https://github.com/tenphi)! - Fix ListBox item styles not being applied when passed via `<ListBox.Item styles={...}>`. Item-level styles are now properly merged with parent styles using `mergeStyles`.

- [#949](https://github.com/cube-js/cube-ui-kit/pull/949) [`69c96a34`](https://github.com/cube-js/cube-ui-kit/commit/69c96a34e834b83fbebda6addf4d4e1a71268c5e) Thanks [@tenphi](https://github.com/tenphi)! - ### Added

  - Raw unit calculation: Custom units with raw CSS values (e.g., `8px`) are now calculated directly instead of using `calc()`, producing cleaner CSS output.
  - Recursive unit resolution: Units can reference other custom units with automatic resolution (e.g., `{ x: '8px', y: '2x' }` → `1y` = `16px`).

  ### Removed
  - Units `rp`, `gp`, and `sp` have been removed from default units.

- [#960](https://github.com/cube-js/cube-ui-kit/pull/960) [`d89a036e`](https://github.com/cube-js/cube-ui-kit/commit/d89a036e578591fe20f22a21a0c37c41f9c9daf5) Thanks [@tenphi](https://github.com/tenphi)! - Fixed variant switching causing DOM element recreation. Components with `variants` now preserve their DOM element and state when the `variant` prop changes.

- [#960](https://github.com/cube-js/cube-ui-kit/pull/960) [`d89a036e`](https://github.com/cube-js/cube-ui-kit/commit/d89a036e578591fe20f22a21a0c37c41f9c9daf5) Thanks [@tenphi](https://github.com/tenphi)! - Added `preserveActionsSpace` prop to Item component. When used with `showActionsOnHover={true}`, this prop prevents content shift by keeping the actions area at full width and only changing opacity on hover.

## 0.99.3

### Patch Changes

- [#955](https://github.com/cube-js/cube-ui-kit/pull/955) [`edd8bfc6`](https://github.com/cube-js/cube-ui-kit/commit/edd8bfc6e04cffc77c5e5812224e032187659381) Thanks [@tenphi](https://github.com/tenphi)! - Fix Dialog component to merge incoming style props instead of overwriting them. Update FilterPicker and Picker to correctly access trigger width using `UNSAFE_getDOMNode()` and pass it to Dialog overlay via `--overlay-min-width` CSS custom property. Update Picker overlay width calculation to use `max()` function for better min-width handling.

## 0.99.2

### Patch Changes

- [#952](https://github.com/cube-js/cube-ui-kit/pull/952) [`ff9ad4cc`](https://github.com/cube-js/cube-ui-kit/commit/ff9ad4cc7414a97d04aba0f5997c095460b58798) Thanks [@tenphi](https://github.com/tenphi)! - Fix placeholder color styling by removing filter and updating webkit text fill color

## 0.99.1

### Patch Changes

- [#950](https://github.com/cube-js/cube-ui-kit/pull/950) [`e9f9cd31`](https://github.com/cube-js/cube-ui-kit/commit/e9f9cd31912af88b09a59407a23bc56a2637eef0) Thanks [@tenphi](https://github.com/tenphi)! - Fixed CJS/ESM interop issue with `react-keyed-flatten-children` that caused crashes in Vite development mode when showing toast notifications.

## 0.99.0

### Minor Changes

- [#891](https://github.com/cube-js/cube-ui-kit/pull/891) [`c12660be`](https://github.com/cube-js/cube-ui-kit/commit/c12660be28c78b80bc462fbee4847da229063e94) Thanks [@tenphi](https://github.com/tenphi)! - Add `svgFill` style to tasty for setting the native CSS `fill` property on SVG elements. Supports the same color token syntax as `fill` (e.g., `#purple.10`, `#danger`). The existing `fill` style continues to output `background-color` for HTML elements.

- [#891](https://github.com/cube-js/cube-ui-kit/pull/891) [`c12660be`](https://github.com/cube-js/cube-ui-kit/commit/c12660be28c78b80bc462fbee4847da229063e94) Thanks [@tenphi](https://github.com/tenphi)! - Add advanced states support with `@` prefix in tasty styles. State keys starting with `@` compile into CSS at-rules and contextual conditions, enabling media queries (`@media`), container queries (`@(...)`), root states (`@root`), sub-element own states (`@own`), and entry animations (`@starting`). Advanced states can be combined with logical operators (`&`, `|`, `!`, `^`) and used anywhere regular state keys are supported, including sub-elements. Define reusable state aliases globally via `configure({ states })` or locally per component.

- [#891](https://github.com/cube-js/cube-ui-kit/pull/891) [`c12660be`](https://github.com/cube-js/cube-ui-kit/commit/c12660be28c78b80bc462fbee4847da229063e94) Thanks [@tenphi](https://github.com/tenphi)! - Add tastyStatic for zero runtime integration as well as babel plugin for it.

- [#891](https://github.com/cube-js/cube-ui-kit/pull/891) [`c12660be`](https://github.com/cube-js/cube-ui-kit/commit/c12660be28c78b80bc462fbee4847da229063e94) Thanks [@tenphi](https://github.com/tenphi)! - Remove `createGlobalStyle` and replace it with a hook `useRawCSS`.

- [#891](https://github.com/cube-js/cube-ui-kit/pull/891) [`c12660be`](https://github.com/cube-js/cube-ui-kit/commit/c12660be28c78b80bc462fbee4847da229063e94) Thanks [@tenphi](https://github.com/tenphi)! - Add okhsl-plugin to tasty to support OKHSL color space in tasty styles.

- [#891](https://github.com/cube-js/cube-ui-kit/pull/891) [`c12660be`](https://github.com/cube-js/cube-ui-kit/commit/c12660be28c78b80bc462fbee4847da229063e94) Thanks [@tenphi](https://github.com/tenphi)! - Add `@keyframes` support in tasty styles. Define CSS animations directly within component styles using the `@keyframes` property, or configure global keyframes via `configure({ keyframes })`. Only animations referenced in styles are injected, with automatic deduplication and cleanup. Local keyframes override global ones with the same name.

- [#891](https://github.com/cube-js/cube-ui-kit/pull/891) [`c12660be`](https://github.com/cube-js/cube-ui-kit/commit/c12660be28c78b80bc462fbee4847da229063e94) Thanks [@tenphi](https://github.com/tenphi)! - Implement style chunking optimization for improved CSS reuse and performance. Styles are now split into logical chunks (appearance, font, dimension, container, scrollbar, position, misc, and subcomponents), each with its own cache key and CSS class. This enables better CSS reuse across components and reduces CSS output size, especially for components with many variants like Button and Item. The optimization is fully backward compatible - elements still receive className(s) as before, but now with improved caching granularity.

  **New exports:**

  - `useStyles` hook - Generate CSS classes for element-scoped styles with chunking support
  - `useGlobalStyles` hook - Inject global styles for a given selector
  - Chunk utilities: `CHUNK_NAMES`, `STYLE_TO_CHUNK`, `categorizeStyleKeys` (for advanced use cases)

- [#891](https://github.com/cube-js/cube-ui-kit/pull/891) [`c12660be`](https://github.com/cube-js/cube-ui-kit/commit/c12660be28c78b80bc462fbee4847da229063e94) Thanks [@tenphi](https://github.com/tenphi)! - Add `elements` to `tasty()` element definitions to declare compound sub-elements (e.g. `Component.Icon`) with `data-element` binding. Sub-elements support `qa`/`qaVal`, `mods`, `isDisabled`/`isHidden`/`isChecked`, and `tokens`.

- [#891](https://github.com/cube-js/cube-ui-kit/pull/891) [`c12660be`](https://github.com/cube-js/cube-ui-kit/commit/c12660be28c78b80bc462fbee4847da229063e94) Thanks [@tenphi](https://github.com/tenphi)! - Remove tastyGlobal syntax. Add `useStyles` and `useGlobalStyles` hooks for handy style generation.

### Patch Changes

- [#891](https://github.com/cube-js/cube-ui-kit/pull/891) [`c12660be`](https://github.com/cube-js/cube-ui-kit/commit/c12660be28c78b80bc462fbee4847da229063e94) Thanks [@tenphi](https://github.com/tenphi)! - Add HSL to RGB conversion support for color token declarations. HSL color tokens (e.g., `'#primary': 'hsl(200 40% 50%)'`) now generate RGB triplets for `--name-color-rgb` variables, enabling opacity syntax support: `#name.3` → `rgb(var(--name-color-rgb) / .3)`.

- [#891](https://github.com/cube-js/cube-ui-kit/pull/891) [`c12660be`](https://github.com/cube-js/cube-ui-kit/commit/c12660be28c78b80bc462fbee4847da229063e94) Thanks [@tenphi](https://github.com/tenphi)! - Optimize padding and margin style functions to return a single CSS property with optimized values (1, 2, or 4 values) instead of four separate properties, reducing CSS output size.

- [#891](https://github.com/cube-js/cube-ui-kit/pull/891) [`c12660be`](https://github.com/cube-js/cube-ui-kit/commit/c12660be28c78b80bc462fbee4847da229063e94) Thanks [@tenphi](https://github.com/tenphi)! - Improve types of the tasty helper.

## 0.98.9

### Patch Changes

- [#945](https://github.com/cube-js/cube-ui-kit/pull/945) [`07215bcd`](https://github.com/cube-js/cube-ui-kit/commit/07215bcd71aad735b4dda0d2304a627f4f1b17c0) Thanks [@tenphi](https://github.com/tenphi)! - Improve Item component actions container behavior when using `show-actions-on-hover`. Actions now properly collapse width and padding when not hovered, with smooth transitions for better visual feedback.

- [#947](https://github.com/cube-js/cube-ui-kit/pull/947) [`3361360f`](https://github.com/cube-js/cube-ui-kit/commit/3361360f059996e5e1763913cb16cea7cb47ad89) Thanks [@tenphi](https://github.com/tenphi)! - Add SemanticQueryIcon.

## 0.98.8

### Patch Changes

- [#942](https://github.com/cube-js/cube-ui-kit/pull/942) [`f5a5b05c`](https://github.com/cube-js/cube-ui-kit/commit/f5a5b05c669ba3548a68b9b1bcfcd4777f36119d) Thanks [@tenphi](https://github.com/tenphi)! - Fix Dialog focus management to ensure Escape key works reliably when dialog opens and focus properly returns to the trigger when dialog closes. Focus now properly falls back to the first tabbable element or the dialog element itself if no priority focusable element is found. Replaced react-focus-lock with React Aria's FocusScope for better focus restoration behavior.

## 0.98.7

### Patch Changes

- [#940](https://github.com/cube-js/cube-ui-kit/pull/940) [`126a66fe`](https://github.com/cube-js/cube-ui-kit/commit/126a66feb43cb1aebfbeaeeaa27c747665e5b2c4) Thanks [@tenphi](https://github.com/tenphi)! - Fix ListBox icon detection and selection change handler dependencies. Custom icons on ListBox items are now properly detected, and the selection change handler correctly responds to `disableSelectionToggle` prop changes.

## 0.98.6

### Patch Changes

- [#938](https://github.com/cube-js/cube-ui-kit/pull/938) [`71140ba3`](https://github.com/cube-js/cube-ui-kit/commit/71140ba3cc78450eb70bf39e21b01bfe5f59f03b) Thanks [@tenphi](https://github.com/tenphi)! - Fix FieldWrapper tooltip prop to properly support ReactNode values, not just strings. Previously, ReactNode tooltips (like JSX fragments) were incorrectly cast to strings, causing them to fail.

## 0.98.5

### Patch Changes

- [#936](https://github.com/cube-js/cube-ui-kit/pull/936) [`6c6f0a42`](https://github.com/cube-js/cube-ui-kit/commit/6c6f0a422e48d1068930f2e7e436b79cd66268e5) Thanks [@tenphi](https://github.com/tenphi)! - Fix sub-element definition in Result component.

## 0.98.4

### Patch Changes

- [#934](https://github.com/cube-js/cube-ui-kit/pull/934) [`488bda2d`](https://github.com/cube-js/cube-ui-kit/commit/488bda2d798760654ea28a9cc9de35e2a6e16f45) Thanks [@tenphi](https://github.com/tenphi)! - Fix infinite loop in IconSwitch component caused by unnecessary state updates when children prop reference changes. The component now renders current children directly for the active icon instead of storing it in state, preventing render loops while maintaining proper transition behavior.

## 0.98.3

### Patch Changes

- [#932](https://github.com/cube-js/cube-ui-kit/pull/932) [`ec68eae0`](https://github.com/cube-js/cube-ui-kit/commit/ec68eae0c8ac417572d8d013a20e97c2955127fe) Thanks [@tenphi](https://github.com/tenphi)! - Remove root header tag in LayoutPanelHeader.

## 0.98.2

### Patch Changes

- [#930](https://github.com/cube-js/cube-ui-kit/pull/930) [`51ebcf44`](https://github.com/cube-js/cube-ui-kit/commit/51ebcf445f04c1bcc3e4380c3c5dfbba594cf586) Thanks [@tenphi](https://github.com/tenphi)! - Allow description wrapping in items.

- [#930](https://github.com/cube-js/cube-ui-kit/pull/930) [`51ebcf44`](https://github.com/cube-js/cube-ui-kit/commit/51ebcf445f04c1bcc3e4380c3c5dfbba594cf586) Thanks [@tenphi](https://github.com/tenphi)! - Fix paddings for Layout.PanelHeader

- [#930](https://github.com/cube-js/cube-ui-kit/pull/930) [`51ebcf44`](https://github.com/cube-js/cube-ui-kit/commit/51ebcf445f04c1bcc3e4380c3c5dfbba594cf586) Thanks [@tenphi](https://github.com/tenphi)! - Apply header tag to Item title in card type.

## 0.98.1

### Patch Changes

- [#928](https://github.com/cube-js/cube-ui-kit/pull/928) [`45ff2f40`](https://github.com/cube-js/cube-ui-kit/commit/45ff2f40f7e33e2596d8e8b1de606e0b3800a6c3) Thanks [@tenphi](https://github.com/tenphi)! - Add icons: ColumnTotalIcon, RowTotalsIcon, SubtotalsIcon.

## 0.98.0

### Minor Changes

- [#923](https://github.com/cube-js/cube-ui-kit/pull/923) [`cb6340ef`](https://github.com/cube-js/cube-ui-kit/commit/cb6340ef6b8faff274b7ebd52038587e60d72ff1) Thanks [@tenphi](https://github.com/tenphi)! - Rework of Button component to align its implementation and layout with Item and ItemButton components.

- [#924](https://github.com/cube-js/cube-ui-kit/pull/924) [`fd497403`](https://github.com/cube-js/cube-ui-kit/commit/fd4974035a916cc7f6a17b9a3678571c806f04ea) Thanks [@tenphi](https://github.com/tenphi)! - Add `tokens` prop to tasty components for defining CSS custom properties as inline styles. Tokens support design system values (`$name` for regular properties, `#name` for colors with RGB variants) and are merged from component defaults to instance usage. Use `tokens` instead of `style` prop for dynamic CSS custom properties.

- [#924](https://github.com/cube-js/cube-ui-kit/pull/924) [`fd497403`](https://github.com/cube-js/cube-ui-kit/commit/fd4974035a916cc7f6a17b9a3678571c806f04ea) Thanks [@tenphi](https://github.com/tenphi)! - Add dynamic icon support to Button and Item components. The `icon` and `rightIcon` props now support:

  - `true` - renders an empty slot (reserves space but shows nothing)
  - Function `({ loading, selected, ...mods }) => ReactNode | true` - dynamically renders icon based on component modifiers

  Also made `Mods` type generic for better type definitions: `Mods<{ loading?: boolean }>` instead of extending interface.

### Patch Changes

- [#924](https://github.com/cube-js/cube-ui-kit/pull/924) [`fd497403`](https://github.com/cube-js/cube-ui-kit/commit/fd4974035a916cc7f6a17b9a3678571c806f04ea) Thanks [@tenphi](https://github.com/tenphi)! - Enlarge the size of the fullscreen dialog.

- [#924](https://github.com/cube-js/cube-ui-kit/pull/924) [`fd497403`](https://github.com/cube-js/cube-ui-kit/commit/fd4974035a916cc7f6a17b9a3678571c806f04ea) Thanks [@tenphi](https://github.com/tenphi)! - Add IconSwitch component for icon transitions.

- [#924](https://github.com/cube-js/cube-ui-kit/pull/924) [`fd497403`](https://github.com/cube-js/cube-ui-kit/commit/fd4974035a916cc7f6a17b9a3678571c806f04ea) Thanks [@tenphi](https://github.com/tenphi)! - Remove redundant `isButton` prop from Item component.

- [#924](https://github.com/cube-js/cube-ui-kit/pull/924) [`fd497403`](https://github.com/cube-js/cube-ui-kit/commit/fd4974035a916cc7f6a17b9a3678571c806f04ea) Thanks [@tenphi](https://github.com/tenphi)! - Add `tight` modifier to `preset` style for setting line-height to the same value as font-size.

- [#924](https://github.com/cube-js/cube-ui-kit/pull/924) [`fd497403`](https://github.com/cube-js/cube-ui-kit/commit/fd4974035a916cc7f6a17b9a3678571c806f04ea) Thanks [@tenphi](https://github.com/tenphi)! - Add `card` type to Item component.

- [#924](https://github.com/cube-js/cube-ui-kit/pull/924) [`fd497403`](https://github.com/cube-js/cube-ui-kit/commit/fd4974035a916cc7f6a17b9a3678571c806f04ea) Thanks [@tenphi](https://github.com/tenphi)! - Add `preserveContent` prop to DisplayTransition component. When enabled (default: true), the component preserves children content during exit transitions, ensuring smooth animations even when parent components remove content immediately after hiding.

- [#924](https://github.com/cube-js/cube-ui-kit/pull/924) [`fd497403`](https://github.com/cube-js/cube-ui-kit/commit/fd4974035a916cc7f6a17b9a3678571c806f04ea) Thanks [@tenphi](https://github.com/tenphi)! - Add `title` type support to Item component.

- [#924](https://github.com/cube-js/cube-ui-kit/pull/924) [`fd497403`](https://github.com/cube-js/cube-ui-kit/commit/fd4974035a916cc7f6a17b9a3678571c806f04ea) Thanks [@tenphi](https://github.com/tenphi)! - Remove the selected mod in DisclosureTrigger.'

- [#924](https://github.com/cube-js/cube-ui-kit/pull/924) [`fd497403`](https://github.com/cube-js/cube-ui-kit/commit/fd4974035a916cc7f6a17b9a3678571c806f04ea) Thanks [@tenphi](https://github.com/tenphi)! - Fix Layout.PanelHeader props type.

## 0.97.1

### Patch Changes

- [#921](https://github.com/cube-js/cube-ui-kit/pull/921) [`974b8af4`](https://github.com/cube-js/cube-ui-kit/commit/974b8af4a296111719194bd12fce5556fbe1fe5f) Thanks [@tenphi](https://github.com/tenphi)! - Layout sub-components now automatically add bottom borders between elements when the layout has vertical flow. This eliminates the need to manually set borders on individual components to create visual separation.

## 0.97.0

### Minor Changes

- [#917](https://github.com/cube-js/cube-ui-kit/pull/917) [`c64cd31b`](https://github.com/cube-js/cube-ui-kit/commit/c64cd31b30e1aa0fd3ef57c41a0e189a49575473) Thanks [@tenphi](https://github.com/tenphi)! - Added `Layout.Container` and `Layout.Center` sub-components for centered content layouts:

  - `Layout.Container` - Horizontally centered content with constrained width (min 40x, max 120x). Ideal for forms, articles, and focused content.
  - `Layout.Center` - Extends Container with vertical centering and text-align center. Ideal for empty states, loading screens, and hero sections.

  Both components support `innerStyles` prop for customizing the inner container.

- [#917](https://github.com/cube-js/cube-ui-kit/pull/917) [`c64cd31b`](https://github.com/cube-js/cube-ui-kit/commit/c64cd31b30e1aa0fd3ef57c41a0e189a49575473) Thanks [@tenphi](https://github.com/tenphi)! - Add new `mode` prop to `Layout.Panel` with support for `sticky` and `overlay` modes:

  - `sticky` - Panel floats over content without pushing it aside
  - `overlay` - Panel with dismissable backdrop (closes on backdrop click, Escape key, or focus change to main content)

  New props: `mode`, `isDismissable`, `overlayStyles`

### Patch Changes

- [#918](https://github.com/cube-js/cube-ui-kit/pull/918) [`ecdc6ff3`](https://github.com/cube-js/cube-ui-kit/commit/ecdc6ff38620e163629dbe8da00f109e05e96ad6) Thanks [@tenphi](https://github.com/tenphi)! - Add text highlighting support to Item component with `highlight`, `highlightCaseSensitive`, and `highlightStyles` props.

## 0.96.0

### Minor Changes

- [`fe46a7f2`](https://github.com/cube-js/cube-ui-kit/commit/fe46a7f233b599d94ffd124ec14d2a576c000e93) Thanks [@tenphi](https://github.com/tenphi)! - Add new `Layout` component with compound sub-components for building complex application layouts. Includes `Layout.Header`, `Layout.Footer`, `Layout.Content`, `Layout.Toolbar`, `Layout.Pane`, `Layout.Panel`, `Layout.PanelHeader`, `Layout.Block`, `Layout.Flex`, `Layout.Grid`, and standalone `GridLayout`.

## 0.95.0

### Minor Changes

- [#911](https://github.com/cube-js/cube-ui-kit/pull/911) [`33990457`](https://github.com/cube-js/cube-ui-kit/commit/339904570f42e600dc70873793402a8afd914019) Thanks [@tenphi](https://github.com/tenphi)! - Added `TextItem` component for displaying text with automatic overflow handling and tooltips. Features include:

  - Auto-tooltip on text overflow (enabled by default)
  - Text highlighting with `highlight` prop for search results
  - Customizable highlight styles via `highlightStyles` prop
  - Case-sensitive/insensitive highlight matching
  - Inherits all `Text` component props

  Added `Text.Highlight` sub-component for semantic text highlighting (uses `<mark>` element).

  **Breaking:** Removed `Text.Selection` in favor of `Text.Highlight`.

## 0.94.2

### Patch Changes

- [#905](https://github.com/cube-js/cube-ui-kit/pull/905) [`bb390e25`](https://github.com/cube-js/cube-ui-kit/commit/bb390e25d9f6f0a301d6cac3cd76687d0d4eb408) Thanks [@tenphi](https://github.com/tenphi)! - Fix form fields to prevent internal `form` prop from being spread to DOM elements

- [#912](https://github.com/cube-js/cube-ui-kit/pull/912) [`6ef9986e`](https://github.com/cube-js/cube-ui-kit/commit/6ef9986efe69fb3d74c0ff179f605574dd5d64bd) Thanks [@tenphi](https://github.com/tenphi)! - Fixed `styles` prop leaking to inner elements in `TextInput` and `Switch` components

## 0.94.1

### Patch Changes

- [#909](https://github.com/cube-js/cube-ui-kit/pull/909) [`b72ca0dd`](https://github.com/cube-js/cube-ui-kit/commit/b72ca0ddb761295279db67ce88d194a4c0535c80) Thanks [@tenphi](https://github.com/tenphi)! - Fix the focused state styles of text inputs.

## 0.94.0

### Minor Changes

- [#906](https://github.com/cube-js/cube-ui-kit/pull/906) [`9fd69a24`](https://github.com/cube-js/cube-ui-kit/commit/9fd69a2475da8dc16e47d8561033ff687c2ac9dc) Thanks [@tenphi](https://github.com/tenphi)! - Add new `Disclosure` component for expandable/collapsible content sections. Features include:

  - `Disclosure` - Single expandable panel with trigger and content
  - `Disclosure.Trigger` - Built on ItemButton with full support for icons, descriptions, and actions
  - `Disclosure.Content` - Collapsible content area with smooth height animations
  - `Disclosure.Group` - Accordion container for multiple disclosures with single or multiple expanded support
  - `Disclosure.Item` - Individual item within a group

  Supports controlled/uncontrolled state, `shape` variants (`default`, `card`, `sharp`), disabled state, custom transition duration, and render prop API for custom triggers.

### Patch Changes

- [#908](https://github.com/cube-js/cube-ui-kit/pull/908) [`21d8a310`](https://github.com/cube-js/cube-ui-kit/commit/21d8a310765f121fb9257a55a71e15c87a7b0ae0) Thanks [@tenphi](https://github.com/tenphi)! - Fix content visibility in Disclosure.

## 0.93.1

### Patch Changes

- [#903](https://github.com/cube-js/cube-ui-kit/pull/903) [`e0214842`](https://github.com/cube-js/cube-ui-kit/commit/e0214842a343911fe36c57d0aae73e5f90b36b1c) Thanks [@tenphi](https://github.com/tenphi)! - Add `fixed` modifier to `height` and `width` styles. Use `fixed 10x` to set min, base, and max dimensions to the same value, creating a truly fixed size that cannot flex.

## 0.93.0

### Minor Changes

- [#901](https://github.com/cube-js/cube-ui-kit/pull/901) [`1d980997`](https://github.com/cube-js/cube-ui-kit/commit/1d980997b663287f976d6070cbc63b1623b5a76d) Thanks [@tenphi](https://github.com/tenphi)! - Added unified support for `fieldProps`, `fieldStyles`, `labelProps`, and `labelStyles` across all field components. The `fieldStyles` and `labelStyles` props serve as shorthands for `fieldProps.styles` and `labelProps.styles` respectively, with shorthand props taking priority. All merging logic is centralized in the `wrapWithField` helper.

  **Breaking changes:**

  - Removed `wrapperStyles` prop from TextInputBase and Select components (use `styles` prop instead for the root element).

### Patch Changes

- [#901](https://github.com/cube-js/cube-ui-kit/pull/901) [`1d980997`](https://github.com/cube-js/cube-ui-kit/commit/1d980997b663287f976d6070cbc63b1623b5a76d) Thanks [@tenphi](https://github.com/tenphi)! - Added `onOpenChange` callback prop to Picker, FilterPicker, ComboBox, and Select components. This callback is invoked when the popover/overlay open state changes, receiving a boolean parameter indicating the new open state.

## 0.92.4

### Patch Changes

- [#899](https://github.com/cube-js/cube-ui-kit/pull/899) [`122bc1b1`](https://github.com/cube-js/cube-ui-kit/commit/122bc1b18a7ca70405734d84f8539a70af65c1ea) Thanks [@tenphi](https://github.com/tenphi)! - Fixed `id` and ARIA attributes duplication where they were incorrectly applied to both the field wrapper and the input element. The `id` prop is now correctly applied only to the element with `qa` and `data-input-type` attributes. The fix was implemented in the `wrapWithField` helper to automatically filter out `id` from `fieldProps` passed to the Field wrapper.

## 0.92.3

### Patch Changes

- [#897](https://github.com/cube-js/cube-ui-kit/pull/897) [`01567fce`](https://github.com/cube-js/cube-ui-kit/commit/01567fceeabd38e619b4bbbe221bbc285a133928) Thanks [@tenphi](https://github.com/tenphi)! - Add isDisabled state to FileInput and fix qa props.

- [#897](https://github.com/cube-js/cube-ui-kit/pull/897) [`01567fce`](https://github.com/cube-js/cube-ui-kit/commit/01567fceeabd38e619b4bbbe221bbc285a133928) Thanks [@tenphi](https://github.com/tenphi)! - Fix qa prop in Select component.

## 0.92.2

### Patch Changes

- [#895](https://github.com/cube-js/cube-ui-kit/pull/895) [`d48e94a5`](https://github.com/cube-js/cube-ui-kit/commit/d48e94a534f963af3f49926bae53e1f2c183bd49) Thanks [@tenphi](https://github.com/tenphi)! - Fix `labelProps` being overridden in input and field components. User-provided `labelProps` are now properly merged with aria-generated label properties in TextInput, NumberInput, PasswordInput, TextArea, SearchInput, Slider, RangeSlider, and TimeInput components, allowing customization like `labelProps={{ size: 'small' }}`.

## 0.92.1

### Patch Changes

- [#893](https://github.com/cube-js/cube-ui-kit/pull/893) [`1ec20458`](https://github.com/cube-js/cube-ui-kit/commit/1ec20458cf0b1448a3bfae3d9541d7c507f4bba3) Thanks [@tenphi](https://github.com/tenphi)! - Fix `labelProps` being overridden in input and field components. User-provided `labelProps` are now properly merged with aria-generated label properties in TextInput, NumberInput, PasswordInput, TextArea, SearchInput, Slider, RangeSlider, and TimeInput components, allowing customization like `labelProps={{ size: 'small' }}`.

## 0.92.0

### Minor Changes

- [#890](https://github.com/cube-js/cube-ui-kit/pull/890) [`b79f55c6`](https://github.com/cube-js/cube-ui-kit/commit/b79f55c67159ecbbd9a04e69fcafe166c649e5d0) Thanks [@tenphi](https://github.com/tenphi)! - Added color token fallback syntax `(#color, #fallback)` for robust color hierarchies. Supports nested fallbacks like `(#primary, (#secondary, #default))`. Automatically generates RGB variants for the entire fallback chain, ensuring proper color variable resolution at runtime.

- [#890](https://github.com/cube-js/cube-ui-kit/pull/890) [`b79f55c6`](https://github.com/cube-js/cube-ui-kit/commit/b79f55c67159ecbbd9a04e69fcafe166c649e5d0) Thanks [@tenphi](https://github.com/tenphi)! - Add `isButton` prop support to `Picker`, `FilterPicker`, and `Select` components. The prop is now properly passed to their trigger components (`ItemButton` for Picker/FilterPicker, `Item` for Select), allowing control over button styling. Defaults to `false` to maintain existing behavior.

- [#890](https://github.com/cube-js/cube-ui-kit/pull/890) [`b79f55c6`](https://github.com/cube-js/cube-ui-kit/commit/b79f55c67159ecbbd9a04e69fcafe166c649e5d0) Thanks [@tenphi](https://github.com/tenphi)! - Removed legacy `@` prefix support for custom properties. Use `# @cube-dev/ui-kit prefix instead (e.g., `$custom-color`instead of`@custom-color`).

- [#890](https://github.com/cube-js/cube-ui-kit/pull/890) [`b79f55c6`](https://github.com/cube-js/cube-ui-kit/commit/b79f55c67159ecbbd9a04e69fcafe166c649e5d0) Thanks [@tenphi](https://github.com/tenphi)! - Specify `data-input-type` attribute for each field component and improve `qa` prop handling in various field components for consistency.

### Patch Changes

- [#890](https://github.com/cube-js/cube-ui-kit/pull/890) [`b79f55c6`](https://github.com/cube-js/cube-ui-kit/commit/b79f55c67159ecbbd9a04e69fcafe166c649e5d0) Thanks [@tenphi](https://github.com/tenphi)! - Improved overlay width behavior for Picker and FilterPicker components to match their trigger button width, ensuring better visual consistency.

- [#890](https://github.com/cube-js/cube-ui-kit/pull/890) [`b79f55c6`](https://github.com/cube-js/cube-ui-kit/commit/b79f55c67159ecbbd9a04e69fcafe166c649e5d0) Thanks [@tenphi](https://github.com/tenphi)! - Decrease containerPadding of all overlays 12px -> 8px.

## 0.91.0

### Minor Changes

- [#888](https://github.com/cube-js/cube-ui-kit/pull/888) [`fba935a3`](https://github.com/cube-js/cube-ui-kit/commit/fba935a383dec79876e1b7d5c7e665a161929839) Thanks [@tenphi](https://github.com/tenphi)! - Remove isRequired prop in Form component.

### Patch Changes

- [#888](https://github.com/cube-js/cube-ui-kit/pull/888) [`fba935a3`](https://github.com/cube-js/cube-ui-kit/commit/fba935a383dec79876e1b7d5c7e665a161929839) Thanks [@tenphi](https://github.com/tenphi)! - Fix required validator to check rule.required flag before validating.

- [#888](https://github.com/cube-js/cube-ui-kit/pull/888) [`fba935a3`](https://github.com/cube-js/cube-ui-kit/commit/fba935a383dec79876e1b7d5c7e665a161929839) Thanks [@tenphi](https://github.com/tenphi)! - Improve rule management in form fields.

## 0.90.3

### Patch Changes

- [#886](https://github.com/cube-js/cube-ui-kit/pull/886) [`15daa007`](https://github.com/cube-js/cube-ui-kit/commit/15daa007241565ba554c3776a115d5e853f6856d) Thanks [@tenphi](https://github.com/tenphi)! - Fix ComboBox auto-focus behavior when using `allowsCustomValue`. The component now correctly maintains focus on the first filtered item while typing, allowing Enter key selection to work properly. The focus is automatically re-established when the currently focused item is filtered out of the list. Additionally, the refocus logic now properly verifies that the selected item exists in the filtered collection before attempting to focus on it, preventing focus on non-existent keys.

## 0.90.2

### Patch Changes

- [#884](https://github.com/cube-js/cube-ui-kit/pull/884) [`24a372e9`](https://github.com/cube-js/cube-ui-kit/commit/24a372e9e880624d2ae3f39cdcad8894fd4d7291) Thanks [@tenphi](https://github.com/tenphi)! - Fix ComboBox with `allowsCustomValue` to allow form submission with single Enter press when typing custom values that don't match any items.

## 0.90.1

### Patch Changes

- [#882](https://github.com/cube-js/cube-ui-kit/pull/882) [`568f44a2`](https://github.com/cube-js/cube-ui-kit/commit/568f44a23dd2b152702006dae5316ba3950513be) Thanks [@tenphi](https://github.com/tenphi)! - Fix leakage of `description` prop to the trigger in Select. Add `triggerDescription` prop.

## 0.90.0

### Minor Changes

- [#880](https://github.com/cube-js/cube-ui-kit/pull/880) [`e5884d46`](https://github.com/cube-js/cube-ui-kit/commit/e5884d4671e2bbb818d55a47e48a1ba671a9abfa) Thanks [@tenphi](https://github.com/tenphi)! - Add `showActionsOnHover` prop to Item component. When enabled, actions are hidden by default and revealed smoothly on hover, focus, or focus-within states using opacity transitions. This provides a cleaner interface while keeping actions easily accessible without content shifting.

### Patch Changes

- [#880](https://github.com/cube-js/cube-ui-kit/pull/880) [`e5884d46`](https://github.com/cube-js/cube-ui-kit/commit/e5884d4671e2bbb818d55a47e48a1ba671a9abfa) Thanks [@tenphi](https://github.com/tenphi)! - Allow text wrapping in labels.

- [#880](https://github.com/cube-js/cube-ui-kit/pull/880) [`e5884d46`](https://github.com/cube-js/cube-ui-kit/commit/e5884d4671e2bbb818d55a47e48a1ba671a9abfa) Thanks [@tenphi](https://github.com/tenphi)! - Fix FilterPicker `renderSummary` to be evaluated regardless of selection state. The custom summary renderer and `renderSummary={false}` now work correctly even when no items are selected, providing consistent control over trigger content display.

- [#880](https://github.com/cube-js/cube-ui-kit/pull/880) [`e5884d46`](https://github.com/cube-js/cube-ui-kit/commit/e5884d4671e2bbb818d55a47e48a1ba671a9abfa) Thanks [@tenphi](https://github.com/tenphi)! - Add `Text.Placeholder` variant with disabled opacity styling. This new text variant is useful for displaying placeholder content with reduced visual emphasis.

## 0.89.2

### Patch Changes

- [#878](https://github.com/cube-js/cube-ui-kit/pull/878) [`8d17104e`](https://github.com/cube-js/cube-ui-kit/commit/8d17104e18f6c6789bf4f2f7a83b810173a77f3b) Thanks [@tenphi](https://github.com/tenphi)! - Set `neutral` as the default type for ItemButton.

## 0.89.1

### Patch Changes

- [#877](https://github.com/cube-js/cube-ui-kit/pull/877) [`cec3339c`](https://github.com/cube-js/cube-ui-kit/commit/cec3339ca78ddf458325b2edae3ed36d4ba0f136) Thanks [@tenphi](https://github.com/tenphi)! - Add `shape` prop to Alert component. The shape prop accepts 'card' (default, 1cr radius with border) or 'sharp' (no border radius or border) values to control border styling.

- [#875](https://github.com/cube-js/cube-ui-kit/pull/875) [`f1bc522d`](https://github.com/cube-js/cube-ui-kit/commit/f1bc522dc9dacc90dccc83a2a415436f566a78ad) Thanks [@tenphi](https://github.com/tenphi)! - Add `inherit` type to HotKeys component. The inherit type uses `currentColor` for both text and border, allowing the component to adapt to its parent's color context with a transparent background.

## 0.89.0

### Minor Changes

- [#872](https://github.com/cube-js/cube-ui-kit/pull/872) [`4b8a6d6e`](https://github.com/cube-js/cube-ui-kit/commit/4b8a6d6e4342303ec6ba6c58a2c17b38eeef2964) Thanks [@tenphi](https://github.com/tenphi)! - **BREAKING:** Boolean mods now generate `data-*` instead of `data-is-*` attributes (`mods={{ hovered: true }}` → `data-hovered=""` instead of `data-is-hovered=""`).

  **NEW:** Value mods support - `mods` now accepts string values (`mods={{ theme: 'danger' }}` → `data-theme="danger"`). Includes shorthand syntax in styles (`theme=danger`, `theme="danger"`). See Tasty documentation for details.

- [#872](https://github.com/cube-js/cube-ui-kit/pull/872) [`4b8a6d6e`](https://github.com/cube-js/cube-ui-kit/commit/4b8a6d6e4342303ec6ba6c58a2c17b38eeef2964) Thanks [@tenphi](https://github.com/tenphi)! - Add support for `:has(Item)` syntax in style mappings. Capitalized element names inside `:has()` pseudo-class selectors are now automatically transformed to `data-element` attribute selectors (`:has(Item)` → `:has([data-element="Item"])`).

- [#873](https://github.com/cube-js/cube-ui-kit/pull/873) [`c29bee57`](https://github.com/cube-js/cube-ui-kit/commit/c29bee5708e4aa75e75e80ffb3509de5a6ac9d13) Thanks [@tenphi](https://github.com/tenphi)! - Allow to set cursorStrategy to `web` or `native` in Root component.

## 0.88.0

### Minor Changes

- [`b817bcbc`](https://github.com/cube-js/cube-ui-kit/commit/b817bcbce9a962dfeb579a40020620ea11ab96bf) Thanks [@tenphi](https://github.com/tenphi)! - Rename ClearIcon -> TrashIcon. Add a new ClearIcon.

- [`bc28fc33`](https://github.com/cube-js/cube-ui-kit/commit/bc28fc3387d607733fa98f9d802ff2f31826e2f4) Thanks [@tenphi](https://github.com/tenphi)! - Rename `type` prop in ListBox to `shape`.

### Patch Changes

- [`bc28fc33`](https://github.com/cube-js/cube-ui-kit/commit/bc28fc3387d607733fa98f9d802ff2f31826e2f4) Thanks [@tenphi](https://github.com/tenphi)! - Add `shape` prop to Item component with three values: `card`, `button` (default), and `sharp` to control border radius styling.

## 0.87.6

### Patch Changes

- [#868](https://github.com/cube-js/cube-ui-kit/pull/868) [`7327f98d`](https://github.com/cube-js/cube-ui-kit/commit/7327f98d1a14ccf6cd83d4cfc1ff89254d1aeec8) Thanks [@tenphi](https://github.com/tenphi)! - Add `size` prop for Label with `small` and `medium` (default) values.

## 0.87.5

### Patch Changes

- [#866](https://github.com/cube-js/cube-ui-kit/pull/866) [`2c077631`](https://github.com/cube-js/cube-ui-kit/commit/2c077631940b2a07438069ff3f15fb08212aca6a) Thanks [@tenphi](https://github.com/tenphi)! - Fix Tag label alignment.

## 0.87.4

### Patch Changes

- [#864](https://github.com/cube-js/cube-ui-kit/pull/864) [`7d59ddd8`](https://github.com/cube-js/cube-ui-kit/commit/7d59ddd8f617eae6ef63e473a761906c792bf23e) Thanks [@tenphi](https://github.com/tenphi)! - Replace `noCard` prop with `type` prop in ListBox component. The new `type` prop accepts three values:

  - `card` (default): Standard card styling with border and margin
  - `plain`: No border, no margin, no radius - suitable for embedded use
  - `popover`: No border, but keeps margin and radius - suitable for overlay use

- [#864](https://github.com/cube-js/cube-ui-kit/pull/864) [`7d59ddd8`](https://github.com/cube-js/cube-ui-kit/commit/7d59ddd8f617eae6ef63e473a761906c792bf23e) Thanks [@tenphi](https://github.com/tenphi)! - Remove the hardcoded default width for NumberInput.

- [#864](https://github.com/cube-js/cube-ui-kit/pull/864) [`7d59ddd8`](https://github.com/cube-js/cube-ui-kit/commit/7d59ddd8f617eae6ef63e473a761906c792bf23e) Thanks [@tenphi](https://github.com/tenphi)! - Fix right padding in NumberInput.

## 0.87.3

### Patch Changes

- [#862](https://github.com/cube-js/cube-ui-kit/pull/862) [`3f3a12dc`](https://github.com/cube-js/cube-ui-kit/commit/3f3a12dc3a6af52172aba199e085d7fee1035192) Thanks [@tenphi](https://github.com/tenphi)! - Change the default Label preset to `t3m`.

- [#862](https://github.com/cube-js/cube-ui-kit/pull/862) [`3f3a12dc`](https://github.com/cube-js/cube-ui-kit/commit/3f3a12dc3a6af52172aba199e085d7fee1035192) Thanks [@tenphi](https://github.com/tenphi)! - Fix font weight for Item and Item Button.

- [#862](https://github.com/cube-js/cube-ui-kit/pull/862) [`3f3a12dc`](https://github.com/cube-js/cube-ui-kit/commit/3f3a12dc3a6af52172aba199e085d7fee1035192) Thanks [@tenphi](https://github.com/tenphi)! - Use right text alignment in NumberInput component.

## 0.87.2

### Patch Changes

- [#860](https://github.com/cube-js/cube-ui-kit/pull/860) [`81235aef`](https://github.com/cube-js/cube-ui-kit/commit/81235aefee01497c12e13db3a53a516ca78abaa3) Thanks [@tenphi](https://github.com/tenphi)! - Fix alignment in label position `split`.

## 0.87.1

### Patch Changes

- [#858](https://github.com/cube-js/cube-ui-kit/pull/858) [`b27ab4b4`](https://github.com/cube-js/cube-ui-kit/commit/b27ab4b4a16aff15c579874d590cc5275a078fc6) Thanks [@tenphi](https://github.com/tenphi)! - Enhanced selector affix syntax (`# @cube-dev/ui-kit) for sub-element styling in tasty. Capitalized words in the affix are now automatically transformed to sub-element selectors, allowing complex selector chains like `$: '> Body > Row >'`which generates`.table > [data-element="Body"] > [data-element="Row"] > [data-element="Cell"]`.

- [#857](https://github.com/cube-js/cube-ui-kit/pull/857) [`f6db220c`](https://github.com/cube-js/cube-ui-kit/commit/f6db220c01865273078e17617fa8f31976cf2d8a) Thanks [@tenphi](https://github.com/tenphi)! - Introduces a new render helper component `<RenderCache/>`. Now you can optimize rendering of intensive items like IDE tabs.

## 0.87.0

### Minor Changes

- [#854](https://github.com/cube-js/cube-ui-kit/pull/854) [`9e502b78`](https://github.com/cube-js/cube-ui-kit/commit/9e502b788335c2d7acce6685b71166a760258ad2) Thanks [@tenphi](https://github.com/tenphi)! - Add `split` value for `labelPosition` in all field components.

### Patch Changes

- [#855](https://github.com/cube-js/cube-ui-kit/pull/855) [`18fe5cda`](https://github.com/cube-js/cube-ui-kit/commit/18fe5cda0579ca041fbded397a65bf28f8a9a138) Thanks [@tenphi](https://github.com/tenphi)! - Allow flex shrinking for Item.

- [#850](https://github.com/cube-js/cube-ui-kit/pull/850) [`e0947b58`](https://github.com/cube-js/cube-ui-kit/commit/e0947b58f9bbacd0341b7c54a0dc840a59808017) Thanks [@tenphi](https://github.com/tenphi)! - Reverse the order of buttons in dialogs.

## 0.86.0

### Minor Changes

- [#847](https://github.com/cube-js/cube-ui-kit/pull/847) [`c1445d56`](https://github.com/cube-js/cube-ui-kit/commit/c1445d560ed1e04305032669341fb7b051df0d73) Thanks [@tenphi](https://github.com/tenphi)! - New Tag component based on Item component.

- [#847](https://github.com/cube-js/cube-ui-kit/pull/847) [`c1445d56`](https://github.com/cube-js/cube-ui-kit/commit/c1445d560ed1e04305032669341fb7b051df0d73) Thanks [@tenphi](https://github.com/tenphi)! - Rename ItemBase -> Item. Item -> CollectionItem. Be careful.

### Patch Changes

- [#847](https://github.com/cube-js/cube-ui-kit/pull/847) [`c1445d56`](https://github.com/cube-js/cube-ui-kit/commit/c1445d560ed1e04305032669341fb7b051df0d73) Thanks [@tenphi](https://github.com/tenphi)! - New Badge component based on Item component.

- [#847](https://github.com/cube-js/cube-ui-kit/pull/847) [`c1445d56`](https://github.com/cube-js/cube-ui-kit/commit/c1445d560ed1e04305032669341fb7b051df0d73) Thanks [@tenphi](https://github.com/tenphi)! - Fix auto-scroll in ListBox with sections.

- [#847](https://github.com/cube-js/cube-ui-kit/pull/847) [`c1445d56`](https://github.com/cube-js/cube-ui-kit/commit/c1445d560ed1e04305032669341fb7b051df0d73) Thanks [@tenphi](https://github.com/tenphi)! - A new property for sub-element styles `# @cube-dev/ui-kit. Set `$: '>'` for sub-elements styles so they will only apply to the direct child of the root element.

## 0.85.2

### Patch Changes

- [#851](https://github.com/cube-js/cube-ui-kit/pull/851) [`a2b237ee`](https://github.com/cube-js/cube-ui-kit/commit/a2b237ee687bfab2462ab6ed7ff5fe56ceb7599f) Thanks [@tenphi](https://github.com/tenphi)! - Fix FilterListBox filtering bug.

## 0.85.1

### Patch Changes

- [#844](https://github.com/cube-js/cube-ui-kit/pull/844) [`1c2b44f2`](https://github.com/cube-js/cube-ui-kit/commit/1c2b44f2e4a3c10d8b50c3a5fcd8e602d52501d8) Thanks [@tenphi](https://github.com/tenphi)! - Disable autocomplete in ComboBox be default.

- [#848](https://github.com/cube-js/cube-ui-kit/pull/848) [`677f06cb`](https://github.com/cube-js/cube-ui-kit/commit/677f06cb00ecb01c575570cf4ad93cca7c5e8aba) Thanks [@tenphi](https://github.com/tenphi)! - Fix position of ComboBox and Select popovers.

- [#845](https://github.com/cube-js/cube-ui-kit/pull/845) [`a5fa4e6a`](https://github.com/cube-js/cube-ui-kit/commit/a5fa4e6aab277011528bf08e19baffcab611e55b) Thanks [@tenphi](https://github.com/tenphi)! - Optimize FilterListBox filtering logic.

## 0.85.0

### Minor Changes

- [#842](https://github.com/cube-js/cube-ui-kit/pull/842) [`2ad48fe7`](https://github.com/cube-js/cube-ui-kit/commit/2ad48fe7a2e2624c067c9f0f1ac8500d3eb5ce0a) Thanks [@tenphi](https://github.com/tenphi)! - Allow to add actions to Item, ItemButton, and ItemBase.

- [#842](https://github.com/cube-js/cube-ui-kit/pull/842) [`2ad48fe7`](https://github.com/cube-js/cube-ui-kit/commit/2ad48fe7a2e2624c067c9f0f1ac8500d3eb5ce0a) Thanks [@tenphi](https://github.com/tenphi)! - Add ItemBadge component.

### Patch Changes

- [#842](https://github.com/cube-js/cube-ui-kit/pull/842) [`2ad48fe7`](https://github.com/cube-js/cube-ui-kit/commit/2ad48fe7a2e2624c067c9f0f1ac8500d3eb5ce0a) Thanks [@tenphi](https://github.com/tenphi)! - Add isCard flag to ItemBase component.

- [#842](https://github.com/cube-js/cube-ui-kit/pull/842) [`2ad48fe7`](https://github.com/cube-js/cube-ui-kit/commit/2ad48fe7a2e2624c067c9f0f1ac8500d3eb5ce0a) Thanks [@tenphi](https://github.com/tenphi)! - Fix popover height limit for Select and ComboBox.

## 0.84.0

### Minor Changes

- [#817](https://github.com/cube-js/cube-ui-kit/pull/817) [`bb56ca5a`](https://github.com/cube-js/cube-ui-kit/commit/bb56ca5a8a4b08379685a7d32a797ea65019c12d) Thanks [@tenphi](https://github.com/tenphi)! - Add Picker component as a more advanced version of Select.

## 0.83.3

### Patch Changes

- [#838](https://github.com/cube-js/cube-ui-kit/pull/838) [`17518277`](https://github.com/cube-js/cube-ui-kit/commit/17518277e6bda8b495c0e74b884f6c97096760e3) Thanks [@tenphi](https://github.com/tenphi)! - Add ProgressBarIcon.

- [#840](https://github.com/cube-js/cube-ui-kit/pull/840) [`5fb963f0`](https://github.com/cube-js/cube-ui-kit/commit/5fb963f040f1c1ec59bd63c6918cb5f6f6b7a210) Thanks [@tenphi](https://github.com/tenphi)! - Fix RadioGroup base layout.

## 0.83.2

### Patch Changes

- [#835](https://github.com/cube-js/cube-ui-kit/pull/835) [`97925cab`](https://github.com/cube-js/cube-ui-kit/commit/97925cabf6babdfc546436cb59d24967a826fb74) Thanks [@tenphi](https://github.com/tenphi)! - Fix qa prop in Radio component.

- [#837](https://github.com/cube-js/cube-ui-kit/pull/837) [`f80593b8`](https://github.com/cube-js/cube-ui-kit/commit/f80593b89bba6c638d8cfd795e9ad5b02609e75a) Thanks [@tenphi](https://github.com/tenphi)! - Fix qa prop on TextInputBase.

## 0.83.1

### Patch Changes

- [#832](https://github.com/cube-js/cube-ui-kit/pull/832) [`50cf8a77`](https://github.com/cube-js/cube-ui-kit/commit/50cf8a77c6ce34d8d8be011a3fd9c897e80ef9c5) Thanks [@tenphi](https://github.com/tenphi)! - Fix qa prop binding in ComboBox.

- [#831](https://github.com/cube-js/cube-ui-kit/pull/831) [`9995e8a5`](https://github.com/cube-js/cube-ui-kit/commit/9995e8a5ed4a31166d40e46f7e5e1d6f12d940f8) Thanks [@tenphi](https://github.com/tenphi)! - Fix popover transitions in ComboBox and Select. Fix transitions in Tooltip.

## 0.83.0

### Minor Changes

- [#827](https://github.com/cube-js/cube-ui-kit/pull/827) [`7153c8f2`](https://github.com/cube-js/cube-ui-kit/commit/7153c8f26fc955ed7d78dbe6f53b623f45f6c430) Thanks [@tenphi](https://github.com/tenphi)! - Introduces a brand new Radio.Tabs component as a replacement for RadioGroup with isSolid flag.

## 0.82.2

### Patch Changes

- [#828](https://github.com/cube-js/cube-ui-kit/pull/828) [`f3a39bba`](https://github.com/cube-js/cube-ui-kit/commit/f3a39bba8129b355d149493b927972a12609aa1a) Thanks [@tenphi](https://github.com/tenphi)! - Improve prop handling in ComboBox.Item

## 0.82.1

### Patch Changes

- [#824](https://github.com/cube-js/cube-ui-kit/pull/824) [`e88acca3`](https://github.com/cube-js/cube-ui-kit/commit/e88acca3b7dc34a2a9f6574429766212c2644147) Thanks [@tenphi](https://github.com/tenphi)! - Generate id even for input components that are not connected to a form.

- [#824](https://github.com/cube-js/cube-ui-kit/pull/824) [`e88acca3`](https://github.com/cube-js/cube-ui-kit/commit/e88acca3b7dc34a2a9f6574429766212c2644147) Thanks [@tenphi](https://github.com/tenphi)! - Prevent form prop from leaking to the DOM.

## 0.82.0

### Minor Changes

- [#823](https://github.com/cube-js/cube-ui-kit/pull/823) [`91e81ac3`](https://github.com/cube-js/cube-ui-kit/commit/91e81ac3e78998f458b3bca140bfbd8c28824f97) Thanks [@tenphi](https://github.com/tenphi)! - Add a brand new ComboBox component with virtualization and user/developer-friendly behavior.

### Patch Changes

- [#818](https://github.com/cube-js/cube-ui-kit/pull/818) [`465e4ebc`](https://github.com/cube-js/cube-ui-kit/commit/465e4ebc303c230a9bb31542f77fcf75d1acb6a8) Thanks [@tenphi](https://github.com/tenphi)! - Add DisplayTransition helper component.

- [#818](https://github.com/cube-js/cube-ui-kit/pull/818) [`465e4ebc`](https://github.com/cube-js/cube-ui-kit/commit/465e4ebc303c230a9bb31542f77fcf75d1acb6a8) Thanks [@tenphi](https://github.com/tenphi)! - Fix Tooltip position and transition.

## 0.81.0

### Minor Changes

- [#820](https://github.com/cube-js/cube-ui-kit/pull/820) [`bcc9783e`](https://github.com/cube-js/cube-ui-kit/commit/bcc9783e284b209c053b15673990ce2c633178ac) Thanks [@tenphi](https://github.com/tenphi)! - New Switch sizes: `small` -> `medium` (and now default). new `small` size.

## 0.80.2

### Patch Changes

- [#774](https://github.com/cube-js/cube-ui-kit/pull/774) [`3f8c4b7f`](https://github.com/cube-js/cube-ui-kit/commit/3f8c4b7f40b1869abe694135803e7b784e1c51c2) Thanks [@tenphi](https://github.com/tenphi)! - Improve style state application for padding and margin styles making it predictable.

- [#819](https://github.com/cube-js/cube-ui-kit/pull/819) [`852e73f0`](https://github.com/cube-js/cube-ui-kit/commit/852e73f006ef57c5d52ddbbc420f35e16989aaa5) Thanks [@tenphi](https://github.com/tenphi)! - Add CubePauseIcon and CubePlayIcon.

- [#816](https://github.com/cube-js/cube-ui-kit/pull/816) [`13fb4505`](https://github.com/cube-js/cube-ui-kit/commit/13fb4505adcae3f905b6b6a1c21de9fd291886fc) Thanks [@tenphi](https://github.com/tenphi)! - Support controllable filtering in FilterListBox and FilterPicker.

## 0.80.1

### Patch Changes

- [#812](https://github.com/cube-js/cube-ui-kit/pull/812) [`4c673561`](https://github.com/cube-js/cube-ui-kit/commit/4c6735617a7ac754c0b3e4b0c7871c759ceeea48) Thanks [@tenphi](https://github.com/tenphi)! - Fix tooltip dynamic calculation in ItemBase.

- [#813](https://github.com/cube-js/cube-ui-kit/pull/813) [`96218a6e`](https://github.com/cube-js/cube-ui-kit/commit/96218a6ef18ce24307269f36657fc8209aea68cc) Thanks [@tenphi](https://github.com/tenphi)! - Add ChartHeatmapIcon component.

## 0.80.0

### Minor Changes

- [#810](https://github.com/cube-js/cube-ui-kit/pull/810) [`eb5a2efa`](https://github.com/cube-js/cube-ui-kit/commit/eb5a2efad5681c7f38e5beb6852249e222fd9efa) Thanks [@tenphi](https://github.com/tenphi)! - Add new icons: PercentageIcon, CurrencyDollarIcon, Number123Icon.

### Patch Changes

- [#809](https://github.com/cube-js/cube-ui-kit/pull/809) [`041e7da7`](https://github.com/cube-js/cube-ui-kit/commit/041e7da7be5a293c7919a49f23c758215fe67999) Thanks [@tenphi](https://github.com/tenphi)! - Fix tooltip logic in ItemBase component.

- [#809](https://github.com/cube-js/cube-ui-kit/pull/809) [`041e7da7`](https://github.com/cube-js/cube-ui-kit/commit/041e7da7be5a293c7919a49f23c758215fe67999) Thanks [@tenphi](https://github.com/tenphi)! - Fix accessibility by setting keyboard props to hotkeys in ItemBase component.

## 0.79.0

### Minor Changes

- [#807](https://github.com/cube-js/cube-ui-kit/pull/807) [`ce19c264`](https://github.com/cube-js/cube-ui-kit/commit/ce19c26496fbb87799fc7fb055d1647a4f87c392) Thanks [@tenphi](https://github.com/tenphi)! - **Breaking Change:** AlertDialog API cancel button behavior changed

  The `cancel` button in AlertDialog now rejects the promise instead of resolving with `'cancel'` status, aligning it with the dismiss (Escape key) behavior.

  **Migration Guide:**

  **Before:**

  ```typescript
  alertDialogAPI.open({...})
    .then((status) => {
      if (status === 'cancel') {
        // Handle cancel
      } else if (status === 'confirm') {
        // Handle confirm
      }
    })
  ```

  **After:**

  ```typescript
  alertDialogAPI.open({...})
    .then((status) => {
      if (status === 'confirm') {
        // Handle confirm
      } else if (status === 'secondary') {
        // Handle secondary action
      }
    })
    .catch(() => {
      // Handle cancel or dismiss
    })
  ```

  **Note:** `AlertDialogResolveStatus` type no longer includes `'cancel'` - it now only contains `'confirm' | 'secondary'`.

## 0.78.5

### Patch Changes

- [#805](https://github.com/cube-js/cube-ui-kit/pull/805) [`5fa85184`](https://github.com/cube-js/cube-ui-kit/commit/5fa851840db023def82f1a3838576ba8fe0d65f8) Thanks [@tenphi](https://github.com/tenphi)! - Fix the return type of the TooltipProvider the second time :)

- [#805](https://github.com/cube-js/cube-ui-kit/pull/805) [`5fa85184`](https://github.com/cube-js/cube-ui-kit/commit/5fa851840db023def82f1a3838576ba8fe0d65f8) Thanks [@tenphi](https://github.com/tenphi)! - Fix DecimalDecreaseIcon and DecimalIncreaseIcon.

## 0.78.4

### Patch Changes

- [#803](https://github.com/cube-js/cube-ui-kit/pull/803) [`a4f59bb7`](https://github.com/cube-js/cube-ui-kit/commit/a4f59bb74066d1e900fb69ab3215584182a38cb1) Thanks [@tenphi](https://github.com/tenphi)! - Fix the return type of the TooltipProvider the second time :)

## 0.78.3

### Patch Changes

- [#801](https://github.com/cube-js/cube-ui-kit/pull/801) [`fae98647`](https://github.com/cube-js/cube-ui-kit/commit/fae98647f070ac69f6fa7abc80b5bb568896c81a) Thanks [@tenphi](https://github.com/tenphi)! - Fix the return type of TooltipProvider.

## 0.78.2

### Patch Changes

- [#799](https://github.com/cube-js/cube-ui-kit/pull/799) [`29163467`](https://github.com/cube-js/cube-ui-kit/commit/29163467292aa161131735448ad5e1b659d55abc) Thanks [@tenphi](https://github.com/tenphi)! - Fix tooltip implementation so it doesn't break item navigation.

- [#799](https://github.com/cube-js/cube-ui-kit/pull/799) [`29163467`](https://github.com/cube-js/cube-ui-kit/commit/29163467292aa161131735448ad5e1b659d55abc) Thanks [@tenphi](https://github.com/tenphi)! - Use auto tooltip in ItemBase component by default. See documentation to learn more.

- [#798](https://github.com/cube-js/cube-ui-kit/pull/798) [`17e4f7f7`](https://github.com/cube-js/cube-ui-kit/commit/17e4f7f77103d9c2678cbe6e7c01ab2ca7aa7aa7) Thanks [@tenphi](https://github.com/tenphi)! - Don't pass onPress prop to the element in ItemButton.

## 0.78.1

### Patch Changes

- [#795](https://github.com/cube-js/cube-ui-kit/pull/795) [`2e1a331d`](https://github.com/cube-js/cube-ui-kit/commit/2e1a331d6a02c377e8b8017efe3109574bdde03d) Thanks [@tenphi](https://github.com/tenphi)! - Condense the UI of Dialog component.

- [#796](https://github.com/cube-js/cube-ui-kit/pull/796) [`728f983d`](https://github.com/cube-js/cube-ui-kit/commit/728f983d66a68e78c8c17f6edfde5b0e3b0050cb) Thanks [@tenphi](https://github.com/tenphi)! - Set `disabled`, `checked`, `hidden` mods automatically.

## 0.78.0

### Minor Changes

- [#793](https://github.com/cube-js/cube-ui-kit/pull/793) [`a64ee513`](https://github.com/cube-js/cube-ui-kit/commit/a64ee513381c56b470ebca720a6ad3f21bc5fd3f) Thanks [@tenphi](https://github.com/tenphi)! - The new navigation API that relies on external `useHref` and `useNavigation` hooks.

### Patch Changes

- [#793](https://github.com/cube-js/cube-ui-kit/pull/793) [`a64ee513`](https://github.com/cube-js/cube-ui-kit/commit/a64ee513381c56b470ebca720a6ad3f21bc5fd3f) Thanks [@tenphi](https://github.com/tenphi)! - Add support for full navigation argument type in `to` prop in actions including object `{ pathname, search, hash }` and numbers for history navigation. Use `<Link to={-1}>...` to move back in history.

## 0.77.4

### Patch Changes

- [#791](https://github.com/cube-js/cube-ui-kit/pull/791) [`1ca1deb4`](https://github.com/cube-js/cube-ui-kit/commit/1ca1deb4211ec6a67a5d81fbd7606a76c69faa31) Thanks [@tenphi](https://github.com/tenphi)! - Actualize the interface of Item component.

- [#791](https://github.com/cube-js/cube-ui-kit/pull/791) [`1ca1deb4`](https://github.com/cube-js/cube-ui-kit/commit/1ca1deb4211ec6a67a5d81fbd7606a76c69faa31) Thanks [@tenphi](https://github.com/tenphi)! - Make Panel placeSelf stretch by default.

- [#791](https://github.com/cube-js/cube-ui-kit/pull/791) [`1ca1deb4`](https://github.com/cube-js/cube-ui-kit/commit/1ca1deb4211ec6a67a5d81fbd7606a76c69faa31) Thanks [@tenphi](https://github.com/tenphi)! - Fix Item interface for FilterPicker.

- [#791](https://github.com/cube-js/cube-ui-kit/pull/791) [`1ca1deb4`](https://github.com/cube-js/cube-ui-kit/commit/1ca1deb4211ec6a67a5d81fbd7606a76c69faa31) Thanks [@tenphi](https://github.com/tenphi)! - Add onClear callback for FilterPicker, Select, ComboBox and SearchInput.

- [#791](https://github.com/cube-js/cube-ui-kit/pull/791) [`1ca1deb4`](https://github.com/cube-js/cube-ui-kit/commit/1ca1deb4211ec6a67a5d81fbd7606a76c69faa31) Thanks [@tenphi](https://github.com/tenphi)! - Fix popover of FilterPicker to corretly flip on opening.

## 0.77.3

### Patch Changes

- [#787](https://github.com/cube-js/cube-ui-kit/pull/787) [`78dc7da2`](https://github.com/cube-js/cube-ui-kit/commit/78dc7da2983d1acb1ed32ad48e482a62758c093c) Thanks [@tenphi](https://github.com/tenphi)! - Add ItemAction component with a temporary implementation.

- [#787](https://github.com/cube-js/cube-ui-kit/pull/787) [`78dc7da2`](https://github.com/cube-js/cube-ui-kit/commit/78dc7da2983d1acb1ed32ad48e482a62758c093c) Thanks [@tenphi](https://github.com/tenphi)! - Add a clear button to FilterPicker, Select and ComboBox components. Redesign the clear button in SearchInput component.

- [#789](https://github.com/cube-js/cube-ui-kit/pull/789) [`1251a11b`](https://github.com/cube-js/cube-ui-kit/commit/1251a11b7a406cf960ed1a89115c2f9dd4bd3717) Thanks [@tenphi](https://github.com/tenphi)! - Add DecimalDecreaseIcon.tsx and DecimalIncreaseIcon.tsx.

- [#790](https://github.com/cube-js/cube-ui-kit/pull/790) [`f4e502d1`](https://github.com/cube-js/cube-ui-kit/commit/f4e502d19eae89334c8f2487f7c0a4acb9c3fde6) Thanks [@tenphi](https://github.com/tenphi)! - Make toasts and notifications more visible with a colorful border.

## 0.77.2

### Patch Changes

- [#784](https://github.com/cube-js/cube-ui-kit/pull/784) [`39be6b6b`](https://github.com/cube-js/cube-ui-kit/commit/39be6b6b7053001a36939d047d91dd1ef3d67db5) Thanks [@tenphi](https://github.com/tenphi)! - Fix tooltip condition in ItemBase.

- [#784](https://github.com/cube-js/cube-ui-kit/pull/784) [`39be6b6b`](https://github.com/cube-js/cube-ui-kit/commit/39be6b6b7053001a36939d047d91dd1ef3d67db5) Thanks [@tenphi](https://github.com/tenphi)! - Allow to rewrite the tooltip title in ItemBase.

## 0.77.1

### Patch Changes

- [#782](https://github.com/cube-js/cube-ui-kit/pull/782) [`01192708`](https://github.com/cube-js/cube-ui-kit/commit/01192708383c0e03921020bdeb1d5b5e3f0bc9e7) Thanks [@tenphi](https://github.com/tenphi)! - Fix FilterPicker's tooltip typings.

## 0.77.0

### Minor Changes

- [#780](https://github.com/cube-js/cube-ui-kit/pull/780) [`88accef2`](https://github.com/cube-js/cube-ui-kit/commit/88accef2beaadbdf2c2758de0c3aa961f619a0ca) Thanks [@tenphi](https://github.com/tenphi)! - Remove legacy Modal component.

### Patch Changes

- [#780](https://github.com/cube-js/cube-ui-kit/pull/780) [`88accef2`](https://github.com/cube-js/cube-ui-kit/commit/88accef2beaadbdf2c2758de0c3aa961f619a0ca) Thanks [@tenphi](https://github.com/tenphi)! - Add side border radius to the header and the footer of the menus.

## 0.76.2

### Patch Changes

- [#778](https://github.com/cube-js/cube-ui-kit/pull/778) [`0be20c83`](https://github.com/cube-js/cube-ui-kit/commit/0be20c83f07ff92dd65ba984cb309cdc16166bec) Thanks [@tenphi](https://github.com/tenphi)! - Fix form submission by Enter key.

## 0.76.1

### Patch Changes

- [#776](https://github.com/cube-js/cube-ui-kit/pull/776) [`3f8be8e5`](https://github.com/cube-js/cube-ui-kit/commit/3f8be8e5435e1f6fdcaf0976e27e8a6a3de4890d) Thanks [@tenphi](https://github.com/tenphi)! - Fix CSS total size calculation in debug tools.

## 0.76.0

### Minor Changes

- [#773](https://github.com/cube-js/cube-ui-kit/pull/773) [`d79517e8`](https://github.com/cube-js/cube-ui-kit/commit/d79517e82614fe3fe7c4e0d388ec4ef96ad00c88) Thanks [@tenphi](https://github.com/tenphi)! - Improved debug tools with better DX and simpler API.

### Patch Changes

- [#773](https://github.com/cube-js/cube-ui-kit/pull/773) [`d79517e8`](https://github.com/cube-js/cube-ui-kit/commit/d79517e82614fe3fe7c4e0d388ec4ef96ad00c88) Thanks [@tenphi](https://github.com/tenphi)! - Fix cleanup of style in the new style injector.

- [#773](https://github.com/cube-js/cube-ui-kit/pull/773) [`d79517e8`](https://github.com/cube-js/cube-ui-kit/commit/d79517e82614fe3fe7c4e0d388ec4ef96ad00c88) Thanks [@tenphi](https://github.com/tenphi)! - Optimize rule generation by sorting in cache keys.

- [#773](https://github.com/cube-js/cube-ui-kit/pull/773) [`d79517e8`](https://github.com/cube-js/cube-ui-kit/commit/d79517e82614fe3fe7c4e0d388ec4ef96ad00c88) Thanks [@tenphi](https://github.com/tenphi)! - Improve cache cleanup logic and cache checks.

## 0.75.0

### Minor Changes

- [#767](https://github.com/cube-js/cube-ui-kit/pull/767) [`a43815d8`](https://github.com/cube-js/cube-ui-kit/commit/a43815d8f2f660fd89b5fa7950574204e77158e4) Thanks [@tenphi](https://github.com/tenphi)! - A brand new style injector. Drop `styled-components` dependency.

### Patch Changes

- [#767](https://github.com/cube-js/cube-ui-kit/pull/767) [`a43815d8`](https://github.com/cube-js/cube-ui-kit/commit/a43815d8f2f660fd89b5fa7950574204e77158e4) Thanks [@tenphi](https://github.com/tenphi)! - Add @property definition support via `property` method.

- [#767](https://github.com/cube-js/cube-ui-kit/pull/767) [`a43815d8`](https://github.com/cube-js/cube-ui-kit/commit/a43815d8f2f660fd89b5fa7950574204e77158e4) Thanks [@tenphi](https://github.com/tenphi)! - Fix MenuItem prop passing.

- [#767](https://github.com/cube-js/cube-ui-kit/pull/767) [`a43815d8`](https://github.com/cube-js/cube-ui-kit/commit/a43815d8f2f660fd89b5fa7950574204e77158e4) Thanks [@tenphi](https://github.com/tenphi)! - Add `tastyDebug` tool for debugging.

## 0.74.3

### Patch Changes

- [#770](https://github.com/cube-js/cube-ui-kit/pull/770) [`21336718`](https://github.com/cube-js/cube-ui-kit/commit/21336718865a2e2c8e9a3753ae6961c0cfa83ba1) Thanks [@tenphi](https://github.com/tenphi)! - Add size observer for ItemBase.

## 0.74.2

### Patch Changes

- [#768](https://github.com/cube-js/cube-ui-kit/pull/768) [`fc039f5e`](https://github.com/cube-js/cube-ui-kit/commit/fc039f5e9ae8913908486d7115d86ce4285caa25) Thanks [@tenphi](https://github.com/tenphi)! - Fix checkbox opacity on hover in ListBox.

## 0.74.1

### Patch Changes

- [#765](https://github.com/cube-js/cube-ui-kit/pull/765) [`8310dc90`](https://github.com/cube-js/cube-ui-kit/commit/8310dc90209f14f301a8e60b71f5c2f9bfa27c73) Thanks [@tenphi](https://github.com/tenphi)! - Improve popover state sync.

## 0.74.0

### Minor Changes

- [#764](https://github.com/cube-js/cube-ui-kit/pull/764) [`5e1b4ecb`](https://github.com/cube-js/cube-ui-kit/commit/5e1b4ecb55537f41f9217ca3b20c7bfe81d03dcb) Thanks [@tenphi](https://github.com/tenphi)! - Add support for React 19.

### Patch Changes

- [#762](https://github.com/cube-js/cube-ui-kit/pull/762) [`ecfa2d3b`](https://github.com/cube-js/cube-ui-kit/commit/ecfa2d3b0c56880547093d4acb262adf050dabdc) Thanks [@tenphi](https://github.com/tenphi)! - Update React Aria deps.

- [#764](https://github.com/cube-js/cube-ui-kit/pull/764) [`5e1b4ecb`](https://github.com/cube-js/cube-ui-kit/commit/5e1b4ecb55537f41f9217ca3b20c7bfe81d03dcb) Thanks [@tenphi](https://github.com/tenphi)! - Fix ItemButton default type attribute (button).

## 0.73.2

### Patch Changes

- [#760](https://github.com/cube-js/cube-ui-kit/pull/760) [`2400dd2f`](https://github.com/cube-js/cube-ui-kit/commit/2400dd2f5a625f58da26e964c3833a684b953c61) Thanks [@tenphi](https://github.com/tenphi)! - Add support for loading state in ItemBase via `isLoading` and `loadingSlot` props.

- [#760](https://github.com/cube-js/cube-ui-kit/pull/760) [`2400dd2f`](https://github.com/cube-js/cube-ui-kit/commit/2400dd2f5a625f58da26e964c3833a684b953c61) Thanks [@tenphi](https://github.com/tenphi)! - Add loading state support to ItemButton.

## 0.73.1

### Patch Changes

- [#758](https://github.com/cube-js/cube-ui-kit/pull/758) [`b88c07a5`](https://github.com/cube-js/cube-ui-kit/commit/b88c07a500bc9984ce8b66c55b14166b28b86811) Thanks [@tenphi](https://github.com/tenphi)! - Avoid repetitive warnings in Buttons.

## 0.73.0

### Minor Changes

- [#752](https://github.com/cube-js/cube-ui-kit/pull/752) [`6f3b2616`](https://github.com/cube-js/cube-ui-kit/commit/6f3b2616a50bc1188e7166982e8e4bbff245f663) Thanks [@tenphi](https://github.com/tenphi)! - Add itemBase and ItemButton components packed with lots of features. ItemBase is now used as a base for all Item components in Menu, CommandMenu, ListBox, FilterListBox, FilterPicker, Select, ComboBox.

### Patch Changes

- [#752](https://github.com/cube-js/cube-ui-kit/pull/752) [`6f3b2616`](https://github.com/cube-js/cube-ui-kit/commit/6f3b2616a50bc1188e7166982e8e4bbff245f663) Thanks [@tenphi](https://github.com/tenphi)! - Make menu props optional for open method in `useAnchoredMenu`.

- [#752](https://github.com/cube-js/cube-ui-kit/pull/752) [`6f3b2616`](https://github.com/cube-js/cube-ui-kit/commit/6f3b2616a50bc1188e7166982e8e4bbff245f663) Thanks [@tenphi](https://github.com/tenphi)! - Increase search input size for FilterListBox and CommandMenu.

- [#752](https://github.com/cube-js/cube-ui-kit/pull/752) [`6f3b2616`](https://github.com/cube-js/cube-ui-kit/commit/6f3b2616a50bc1188e7166982e8e4bbff245f663) Thanks [@tenphi](https://github.com/tenphi)! - Add default menu props to `useAnchoredMenu`.

- [#752](https://github.com/cube-js/cube-ui-kit/pull/752) [`6f3b2616`](https://github.com/cube-js/cube-ui-kit/commit/6f3b2616a50bc1188e7166982e8e4bbff245f663) Thanks [@tenphi](https://github.com/tenphi)! - Add `allValueProps`, `customValueProps` and `newCustomValueProps` to customize the additional options in ListBox, FilterListBox and FilterPicker.

- [#752](https://github.com/cube-js/cube-ui-kit/pull/752) [`6f3b2616`](https://github.com/cube-js/cube-ui-kit/commit/6f3b2616a50bc1188e7166982e8e4bbff245f663) Thanks [@tenphi](https://github.com/tenphi)! - Sync opening state between FilterPicker instances and other triggers.

## 0.72.3

### Patch Changes

- [#755](https://github.com/cube-js/cube-ui-kit/pull/755) [`62ff1eed`](https://github.com/cube-js/cube-ui-kit/commit/62ff1eed53448c710348751a0c5716becf8e7c4d) Thanks [@tenphi](https://github.com/tenphi)! - Fix navigation for CommandMenu with sections.

## 0.72.2

### Patch Changes

- [#753](https://github.com/cube-js/cube-ui-kit/pull/753) [`2a7a61ea`](https://github.com/cube-js/cube-ui-kit/commit/2a7a61ea86551b83467a678c06bc9c8cd77f9d79) Thanks [@tenphi](https://github.com/tenphi)! - Fix \$label-width definition in Label component.

- [#753](https://github.com/cube-js/cube-ui-kit/pull/753) [`2a7a61ea`](https://github.com/cube-js/cube-ui-kit/commit/2a7a61ea86551b83467a678c06bc9c8cd77f9d79) Thanks [@tenphi](https://github.com/tenphi)! - Set isDismissable for DialogContainer to true by default.

- [#753](https://github.com/cube-js/cube-ui-kit/pull/753) [`2a7a61ea`](https://github.com/cube-js/cube-ui-kit/commit/2a7a61ea86551b83467a678c06bc9c8cd77f9d79) Thanks [@tenphi](https://github.com/tenphi)! - Fix LRU cache error in the style parser.

## 0.72.1

### Patch Changes

- [#750](https://github.com/cube-js/cube-ui-kit/pull/750) [`0ee6ac95`](https://github.com/cube-js/cube-ui-kit/commit/0ee6ac958946c5621a847d7982f16267b4d29526) Thanks [@tenphi](https://github.com/tenphi)! - Fix \$label-width definition in Label component.

## 0.72.0

### Minor Changes

- [#747](https://github.com/cube-js/cube-ui-kit/pull/747) [`27dc51b2`](https://github.com/cube-js/cube-ui-kit/commit/27dc51b2c3ab08693b02892f38787a3e90e238b9) Thanks [@tenphi](https://github.com/tenphi)! - New syntax for custom properties with fallback: `($prop-name, <fallback_value>)`.

### Patch Changes

- [#749](https://github.com/cube-js/cube-ui-kit/pull/749) [`6f40ed82`](https://github.com/cube-js/cube-ui-kit/commit/6f40ed82775976efecf7b2f99f7356c59b770284) Thanks [@tenphi](https://github.com/tenphi)! - Add SubMenuTrigger component for submenu support in Menu. CommandMenu is not supported.

## 0.71.2

### Patch Changes

- [#745](https://github.com/cube-js/cube-ui-kit/pull/745) [`1646e97f`](https://github.com/cube-js/cube-ui-kit/commit/1646e97f25b6fb8a3488460093ecbd75213ba191) Thanks [@tenphi](https://github.com/tenphi)! - Unescape keys in FilterPicker to support `:` and `=` symbols.

## 0.71.1

### Patch Changes

- [#742](https://github.com/cube-js/cube-ui-kit/pull/742) [`c383d295`](https://github.com/cube-js/cube-ui-kit/commit/c383d295c9a5d30c2931ccbb628d27d4b22715e3) Thanks [@tenphi](https://github.com/tenphi)! - Fix the FilterPicker sorting behavior in controlled mode.

## 0.71.0

### Minor Changes

- [#681](https://github.com/cube-js/cube-ui-kit/pull/681) [`c5f04fec`](https://github.com/cube-js/cube-ui-kit/commit/c5f04fec2c13cf511b6c45059884af94480a17ce) Thanks [@tenphi](https://github.com/tenphi)! - A brand new style parser that supports all kinds of css syntax and nested custom tasty syntax.

## 0.70.0

### Minor Changes

- [#739](https://github.com/cube-js/cube-ui-kit/pull/739) [`796e9bee`](https://github.com/cube-js/cube-ui-kit/commit/796e9bee035ad7246aa018868f0abae930309493) Thanks [@tenphi](https://github.com/tenphi)! - New syntax for custom properties: `$` instead of `@`. The old syntax is now deprecated.

### Patch Changes

- [#739](https://github.com/cube-js/cube-ui-kit/pull/739) [`796e9bee`](https://github.com/cube-js/cube-ui-kit/commit/796e9bee035ad7246aa018868f0abae930309493) Thanks [@tenphi](https://github.com/tenphi)! - Fix color for chart type icons.

## 0.69.3

### Patch Changes

- [#737](https://github.com/cube-js/cube-ui-kit/pull/737) [`45daa5de`](https://github.com/cube-js/cube-ui-kit/commit/45daa5de8c9fbaaa4eac86ef006862e71b2b53a6) Thanks [@tenphi](https://github.com/tenphi)! - Full items prop support in FilterPicker.

## 0.69.2

### Patch Changes

- [#735](https://github.com/cube-js/cube-ui-kit/pull/735) [`7fdc44b0`](https://github.com/cube-js/cube-ui-kit/commit/7fdc44b09e843b5400e86ed0c512616910ee05f5) Thanks [@tenphi](https://github.com/tenphi)! - Fix flipping of popover in FilterPicker if it's already open.

- [#735](https://github.com/cube-js/cube-ui-kit/pull/735) [`7fdc44b0`](https://github.com/cube-js/cube-ui-kit/commit/7fdc44b09e843b5400e86ed0c512616910ee05f5) Thanks [@tenphi](https://github.com/tenphi)! - Improved Button layout.

- [#735](https://github.com/cube-js/cube-ui-kit/pull/735) [`7fdc44b0`](https://github.com/cube-js/cube-ui-kit/commit/7fdc44b09e843b5400e86ed0c512616910ee05f5) Thanks [@tenphi](https://github.com/tenphi)! - Improved FilterPicker layout with additional wrapper for consistency.

- [#735](https://github.com/cube-js/cube-ui-kit/pull/735) [`7fdc44b0`](https://github.com/cube-js/cube-ui-kit/commit/7fdc44b09e843b5400e86ed0c512616910ee05f5) Thanks [@tenphi](https://github.com/tenphi)! - Fix initial state inconsistency in FilterPicker.

- [#735](https://github.com/cube-js/cube-ui-kit/pull/735) [`7fdc44b0`](https://github.com/cube-js/cube-ui-kit/commit/7fdc44b09e843b5400e86ed0c512616910ee05f5) Thanks [@tenphi](https://github.com/tenphi)! - Overflow text ellipsis in Buttons with icons by default.

- [#735](https://github.com/cube-js/cube-ui-kit/pull/735) [`7fdc44b0`](https://github.com/cube-js/cube-ui-kit/commit/7fdc44b09e843b5400e86ed0c512616910ee05f5) Thanks [@tenphi](https://github.com/tenphi)! - Add `showSelectAll` and `selectAllLabel` options for ListBox, FilterListBox, and FilterPicker to add "Select All" option. The label can be customized.

## 0.69.1

### Patch Changes

- [#733](https://github.com/cube-js/cube-ui-kit/pull/733) [`65849abc`](https://github.com/cube-js/cube-ui-kit/commit/65849abc4ef917437cccc1c796cf75680f0a0a7c) Thanks [@tenphi](https://github.com/tenphi)! - Fix minor issues with input styling.

- [#733](https://github.com/cube-js/cube-ui-kit/pull/733) [`65849abc`](https://github.com/cube-js/cube-ui-kit/commit/65849abc4ef917437cccc1c796cf75680f0a0a7c) Thanks [@tenphi](https://github.com/tenphi)! - Expose shouldFocusWrap for ListBox, FilterListBox, and FilterPicker to control whether keyboard navigation should wrap around.

## 0.69.0

### Minor Changes

- [#731](https://github.com/cube-js/cube-ui-kit/pull/731) [`1b57ef6c`](https://github.com/cube-js/cube-ui-kit/commit/1b57ef6c00e8e0fc8437aa92f02c57418cf7b048) Thanks [@tenphi](https://github.com/tenphi)! - More condensed UI. New sizes: medium (40) -> large (40), small (32) -> medium (32), large (48) -> xlarge (48), small (28), xsmall (24).

- [#731](https://github.com/cube-js/cube-ui-kit/pull/731) [`1b57ef6c`](https://github.com/cube-js/cube-ui-kit/commit/1b57ef6c00e8e0fc8437aa92f02c57418cf7b048) Thanks [@tenphi](https://github.com/tenphi)! - Add size prop for TextInputMapper.

## 0.68.0

### Minor Changes

- [#730](https://github.com/cube-js/cube-ui-kit/pull/730) [`5d627efa`](https://github.com/cube-js/cube-ui-kit/commit/5d627efafb1793f45ff8b8ba496b07e17227ac67) Thanks [@tenphi](https://github.com/tenphi)! - Add FilterPicker component for single and multiple picker experience with a filter.

- [#730](https://github.com/cube-js/cube-ui-kit/pull/730) [`5d627efa`](https://github.com/cube-js/cube-ui-kit/commit/5d627efafb1793f45ff8b8ba496b07e17227ac67) Thanks [@tenphi](https://github.com/tenphi)! - Split ListBox into two components: simple ListBox and FilterListBox with search input.

### Patch Changes

- [#730](https://github.com/cube-js/cube-ui-kit/pull/730) [`5d627efa`](https://github.com/cube-js/cube-ui-kit/commit/5d627efafb1793f45ff8b8ba496b07e17227ac67) Thanks [@tenphi](https://github.com/tenphi)! - Improve the layout of Menu component.

- [#727](https://github.com/cube-js/cube-ui-kit/pull/727) [`fa1397f2`](https://github.com/cube-js/cube-ui-kit/commit/fa1397f26e2f6ece95aec915f43e0815355d74f6) Thanks [@tenphi](https://github.com/tenphi)! - Add `fs` custom unit for stable fractions in grid layouts. `1sf` -> `minmax(0, 1fr)`.

- [#730](https://github.com/cube-js/cube-ui-kit/pull/730) [`5d627efa`](https://github.com/cube-js/cube-ui-kit/commit/5d627efafb1793f45ff8b8ba496b07e17227ac67) Thanks [@tenphi](https://github.com/tenphi)! - `wrapWithField` no longer wrap the input component with a field if no label is provided and `forceField` prop is not set.

- [#730](https://github.com/cube-js/cube-ui-kit/pull/730) [`5d627efa`](https://github.com/cube-js/cube-ui-kit/commit/5d627efafb1793f45ff8b8ba496b07e17227ac67) Thanks [@tenphi](https://github.com/tenphi)! - Add a new icon ChartKPI.

- [#727](https://github.com/cube-js/cube-ui-kit/pull/727) [`fa1397f2`](https://github.com/cube-js/cube-ui-kit/commit/fa1397f26e2f6ece95aec915f43e0815355d74f6) Thanks [@tenphi](https://github.com/tenphi)! - Improved tasty documentation.

## 0.67.0

### Minor Changes

- [#725](https://github.com/cube-js/cube-ui-kit/pull/725) [`4b789d2b`](https://github.com/cube-js/cube-ui-kit/commit/4b789d2bddc3bee1c91194c2d76b1c5946cc9cbc) Thanks [@tenphi](https://github.com/tenphi)! - Add useEventBus hook to emit global events and subscribe to them.

- [#725](https://github.com/cube-js/cube-ui-kit/pull/725) [`4b789d2b`](https://github.com/cube-js/cube-ui-kit/commit/4b789d2bddc3bee1c91194c2d76b1c5946cc9cbc) Thanks [@tenphi](https://github.com/tenphi)! - Add useContextMenu hook to invoke a context menu in the exact place of the click.

- [#725](https://github.com/cube-js/cube-ui-kit/pull/725) [`4b789d2b`](https://github.com/cube-js/cube-ui-kit/commit/4b789d2bddc3bee1c91194c2d76b1c5946cc9cbc) Thanks [@tenphi](https://github.com/tenphi)! - Add useAnchoredMenu hook to programmatically invoke a menu anchored to the specific element.

## 0.66.1

### Patch Changes

- [#722](https://github.com/cube-js/cube-ui-kit/pull/722) [`7eaf393`](https://github.com/cube-js/cube-ui-kit/commit/7eaf393cedb574237afee6579ab21b7abf57f83e) Thanks [@tenphi](https://github.com/tenphi)! - Fix a bug when CommandMenu is unable to be navigated via keys when the search input is filled with any value.

## 0.66.0

### Minor Changes

- [#720](https://github.com/cube-js/cube-ui-kit/pull/720) [`2275c30`](https://github.com/cube-js/cube-ui-kit/commit/2275c30a9e918c06d861a4c348057fb191566229) Thanks [@tenphi](https://github.com/tenphi)! - Add CommandMenu component.

- [#720](https://github.com/cube-js/cube-ui-kit/pull/720) [`2275c30`](https://github.com/cube-js/cube-ui-kit/commit/2275c30a9e918c06d861a4c348057fb191566229) Thanks [@tenphi](https://github.com/tenphi)! - Changed HotKeys API. Use `children` to pass hotkeys instead of `keys` prop.

## 0.65.1

### Patch Changes

- [#718](https://github.com/cube-js/cube-ui-kit/pull/718) [`eec1cde`](https://github.com/cube-js/cube-ui-kit/commit/eec1cde994d8087362c46c65636abe97030ad98e) Thanks [@tenphi](https://github.com/tenphi)! - Add `tooltip` prop to menu items. You can pass a `string` or a `TooltipProps` object with `title` prop there for advanced customization.

## 0.65.0

### Minor Changes

- [#716](https://github.com/cube-js/cube-ui-kit/pull/716) [`a42a468`](https://github.com/cube-js/cube-ui-kit/commit/a42a4686c4b9ad731dabe0bc513a335d5975a31c) Thanks [@tenphi](https://github.com/tenphi)! - Add HotKeys component to visualize hot keys combinations.

- [#716](https://github.com/cube-js/cube-ui-kit/pull/716) [`a42a468`](https://github.com/cube-js/cube-ui-kit/commit/a42a4686c4b9ad731dabe0bc513a335d5975a31c) Thanks [@tenphi](https://github.com/tenphi)! - Add `hotkeys` property for menu items to specify hot keys to trigger the action.

### Patch Changes

- [#716](https://github.com/cube-js/cube-ui-kit/pull/716) [`a42a468`](https://github.com/cube-js/cube-ui-kit/commit/a42a4686c4b9ad731dabe0bc513a335d5975a31c) Thanks [@tenphi](https://github.com/tenphi)! - Improve ListBox implementation and add support for the empty state with customization via `emptyLabel` property.

- [#716](https://github.com/cube-js/cube-ui-kit/pull/716) [`a42a468`](https://github.com/cube-js/cube-ui-kit/commit/a42a4686c4b9ad731dabe0bc513a335d5975a31c) Thanks [@tenphi](https://github.com/tenphi)! - Add new chart icons and update the old ones.

## 0.64.1

### Patch Changes

- [#712](https://github.com/cube-js/cube-ui-kit/pull/712) [`6612034`](https://github.com/cube-js/cube-ui-kit/commit/66120342e3c495e10227d3f77c6f43204034256c) Thanks [@tenphi](https://github.com/tenphi)! - Unify the focused state in Menu component.

- [#712](https://github.com/cube-js/cube-ui-kit/pull/712) [`6612034`](https://github.com/cube-js/cube-ui-kit/commit/66120342e3c495e10227d3f77c6f43204034256c) Thanks [@tenphi](https://github.com/tenphi)! - Fix errorMessage type.

## 0.64.0

### Minor Changes

- [#711](https://github.com/cube-js/cube-ui-kit/pull/711) [`ad733be`](https://github.com/cube-js/cube-ui-kit/commit/ad733be793cbadd7de6d21488d127676cd8ef766) Thanks [@tenphi](https://github.com/tenphi)! - The `message` field prop is now deprecated. Use `errorMessage` or `description` instead.

### Patch Changes

- [#713](https://github.com/cube-js/cube-ui-kit/pull/713) [`77275fb`](https://github.com/cube-js/cube-ui-kit/commit/77275fb656b6db7e94cda2e8f6598a149687f6a2) Thanks [@tenphi](https://github.com/tenphi)! - Add new horizontal chart icons.

## 0.63.3

### Patch Changes

- [#706](https://github.com/cube-js/cube-ui-kit/pull/706) [`d440c1e`](https://github.com/cube-js/cube-ui-kit/commit/d440c1e4408cd12ac02291d76d2dcf8c099c550e) Thanks [@tenphi](https://github.com/tenphi)! - Add more documentations for various components and concepts.

## 0.63.2

### Patch Changes

- [#708](https://github.com/cube-js/cube-ui-kit/pull/708) [`e7dad8d`](https://github.com/cube-js/cube-ui-kit/commit/e7dad8d639495934844f5361c715eab694dcd5ba) Thanks [@tenphi](https://github.com/tenphi)! - Update ChartBoxPlot and add Adjustment icons.

## 0.63.1

### Patch Changes

- [#705](https://github.com/cube-js/cube-ui-kit/pull/705) [`0f0b2b3`](https://github.com/cube-js/cube-ui-kit/commit/0f0b2b32badc19947bfed7ce0c69ad4af6cfb6cb) Thanks [@tenphi](https://github.com/tenphi)! - Add new chart icons.

## 0.63.0

### Minor Changes

- [#703](https://github.com/cube-js/cube-ui-kit/pull/703) [`79ab3db`](https://github.com/cube-js/cube-ui-kit/commit/79ab3db8ab185da4615312e3c0daf03cd288a588) Thanks [@tenphi](https://github.com/tenphi)! - Add sections support for Select.

- [#703](https://github.com/cube-js/cube-ui-kit/pull/703) [`79ab3db`](https://github.com/cube-js/cube-ui-kit/commit/79ab3db8ab185da4615312e3c0daf03cd288a588) Thanks [@tenphi](https://github.com/tenphi)! - Remove divider support in Menu but add dividers between sections.

## 0.62.3

### Patch Changes

- [#701](https://github.com/cube-js/cube-ui-kit/pull/701) [`9fc76b5`](https://github.com/cube-js/cube-ui-kit/commit/9fc76b5101bc98c102535a492b59f79334c494f4) Thanks [@tenphi](https://github.com/tenphi)! - Fix Menu type.

## 0.62.2

### Patch Changes

- [#699](https://github.com/cube-js/cube-ui-kit/pull/699) [`71d5328`](https://github.com/cube-js/cube-ui-kit/commit/71d5328bec048c4c6a054bd544d67ffc9b674ebe) Thanks [@tenphi](https://github.com/tenphi)! - Fix Menu with spread function inside.

## 0.62.1

### Patch Changes

- [#697](https://github.com/cube-js/cube-ui-kit/pull/697) [`408ea7b`](https://github.com/cube-js/cube-ui-kit/commit/408ea7bb027c5214d161ec8ef4d5ea72d391d07b) Thanks [@tenphi](https://github.com/tenphi)! - Add support for `description` item prop inside `<Menu/>`.

- [#697](https://github.com/cube-js/cube-ui-kit/pull/697) [`408ea7b`](https://github.com/cube-js/cube-ui-kit/commit/408ea7bb027c5214d161ec8ef4d5ea72d391d07b) Thanks [@tenphi](https://github.com/tenphi)! - Add support for `description` item prop in `<ComboBox/>`.

- [#697](https://github.com/cube-js/cube-ui-kit/pull/697) [`408ea7b`](https://github.com/cube-js/cube-ui-kit/commit/408ea7bb027c5214d161ec8ef4d5ea72d391d07b) Thanks [@tenphi](https://github.com/tenphi)! - Change disabled state of clear and neutral buttons.

- [#697](https://github.com/cube-js/cube-ui-kit/pull/697) [`408ea7b`](https://github.com/cube-js/cube-ui-kit/commit/408ea7bb027c5214d161ec8ef4d5ea72d391d07b) Thanks [@tenphi](https://github.com/tenphi)! - Add border to dialogs with popover type.

- [#697](https://github.com/cube-js/cube-ui-kit/pull/697) [`408ea7b`](https://github.com/cube-js/cube-ui-kit/commit/408ea7bb027c5214d161ec8ef4d5ea72d391d07b) Thanks [@tenphi](https://github.com/tenphi)! - Add border to popover of `<Select/>` and `<Combobox/>`.

- [#697](https://github.com/cube-js/cube-ui-kit/pull/697) [`408ea7b`](https://github.com/cube-js/cube-ui-kit/commit/408ea7bb027c5214d161ec8ef4d5ea72d391d07b) Thanks [@tenphi](https://github.com/tenphi)! - Add support for `<Divider/>` inside `<Menu/>`.

## 0.62.0

### Minor Changes

- [#695](https://github.com/cube-js/cube-ui-kit/pull/695) [`81281f1`](https://github.com/cube-js/cube-ui-kit/commit/81281f1b8f06d34f063f4e9ed899114b6f046078) Thanks [@tenphi](https://github.com/tenphi)! - Remove `ellipsis` flag from `<Select/>`. Text overflow ellipsis is now always used.

### Patch Changes

- [#695](https://github.com/cube-js/cube-ui-kit/pull/695) [`81281f1`](https://github.com/cube-js/cube-ui-kit/commit/81281f1b8f06d34f063f4e9ed899114b6f046078) Thanks [@tenphi](https://github.com/tenphi)! - Add support for description in `Select.Item`.

## 0.61.10

### Patch Changes

- [#693](https://github.com/cube-js/cube-ui-kit/pull/693) [`9b52be6`](https://github.com/cube-js/cube-ui-kit/commit/9b52be68eed3d9335a2b61889e98e8845dd4341e) Thanks [@tenphi](https://github.com/tenphi)! - Allow PrismCode to accept nullish values if they are passed.

## 0.61.9

### Patch Changes

- [#691](https://github.com/cube-js/cube-ui-kit/pull/691) [`31425c9`](https://github.com/cube-js/cube-ui-kit/commit/31425c9259eb968d844acfda15203b96ce0a1457) Thanks [@tenphi](https://github.com/tenphi)! - Fix `defaultContainerProps` in `useDialogContainer` hook.

## 0.61.8

### Patch Changes

- [#689](https://github.com/cube-js/cube-ui-kit/pull/689) [`dc2d451`](https://github.com/cube-js/cube-ui-kit/commit/dc2d451b8cd6df98f867659b55740ab29a90bd6c) Thanks [@tenphi](https://github.com/tenphi)! - Do not render the footer in AlertDialog if all button props are falsy

## 0.61.7

### Patch Changes

- [#687](https://github.com/cube-js/cube-ui-kit/pull/687) [`d6820d0`](https://github.com/cube-js/cube-ui-kit/commit/d6820d09d10aca57527a3578efddcf77f03c283e) Thanks [@tenphi](https://github.com/tenphi)! - Use react renderer for PrismCode.

## 0.61.6

### Patch Changes

- [#685](https://github.com/cube-js/cube-ui-kit/pull/685) [`eeaf472`](https://github.com/cube-js/cube-ui-kit/commit/eeaf472f5c561feec8557939e7152458ad2b3011) Thanks [@tenphi](https://github.com/tenphi)! - Add light version for Tooltip component. Use `isLight` prop to activate it.

## 0.61.5

### Patch Changes

- [#683](https://github.com/cube-js/cube-ui-kit/pull/683) [`e73acd5`](https://github.com/cube-js/cube-ui-kit/commit/e73acd5e27cec6ed5075cada06967c166465ef5d) Thanks [@tenphi](https://github.com/tenphi)! - Fix focused state styles on Menu items.

## 0.61.4

### Patch Changes

- [`56f9304`](https://github.com/cube-js/cube-ui-kit/commit/56f9304f8af3a9d88456ded269e7983e0dfed861) Thanks [@tenphi](https://github.com/tenphi)! - Fix missing aria-label on Close button in FileTabs.

## 0.61.3

### Patch Changes

- [#679](https://github.com/cube-js/cube-ui-kit/pull/679) [`ad55f41`](https://github.com/cube-js/cube-ui-kit/commit/ad55f4118ecaebf87ad05a482b1f0780b2090d6b) Thanks [@tenphi](https://github.com/tenphi)! - Migrate to `scrollbar` style.

## 0.61.2

### Patch Changes

- [#677](https://github.com/cube-js/cube-ui-kit/pull/677) [`f397cf2`](https://github.com/cube-js/cube-ui-kit/commit/f397cf2e602d1360e6ecd6af771392bf76dc2e83) Thanks [@tenphi](https://github.com/tenphi)! - Use native scrolls in Panel by default.

- [#677](https://github.com/cube-js/cube-ui-kit/pull/677) [`f397cf2`](https://github.com/cube-js/cube-ui-kit/commit/f397cf2e602d1360e6ecd6af771392bf76dc2e83) Thanks [@tenphi](https://github.com/tenphi)! - Apply various fixes to the new scrollbar style.

## 0.61.1

### Patch Changes

- [#675](https://github.com/cube-js/cube-ui-kit/pull/675) [`c3cb385`](https://github.com/cube-js/cube-ui-kit/commit/c3cb3859f8e9324ae8fa3ea8424138e73b313d85) Thanks [@tenphi](https://github.com/tenphi)! - Apply various fixes to the new scrollbar style.

## 0.61.0

### Minor Changes

- [#673](https://github.com/cube-js/cube-ui-kit/pull/673) [`2f12b93`](https://github.com/cube-js/cube-ui-kit/commit/2f12b93ae673403b640854f41cc906711fa3249d) Thanks [@tenphi](https://github.com/tenphi)! - Add `scrollbar` style deprecating `styledScrollbar` style.

### Patch Changes

- [#673](https://github.com/cube-js/cube-ui-kit/pull/673) [`2f12b93`](https://github.com/cube-js/cube-ui-kit/commit/2f12b93ae673403b640854f41cc906711fa3249d) Thanks [@tenphi](https://github.com/tenphi)! - Add support for the `offset` value in the `outline` style.

- [#673](https://github.com/cube-js/cube-ui-kit/pull/673) [`2f12b93`](https://github.com/cube-js/cube-ui-kit/commit/2f12b93ae673403b640854f41cc906711fa3249d) Thanks [@tenphi](https://github.com/tenphi)! - Add support for default container props in `useDialogContainer`.

## 0.60.5

### Patch Changes

- [#670](https://github.com/cube-js/cube-ui-kit/pull/670) [`927897d`](https://github.com/cube-js/cube-ui-kit/commit/927897d9bd12cc0075eee3aa33d51fe264efa65b) Thanks [@tenphi](https://github.com/tenphi)! - Thinner resizable panel handler.

- [#670](https://github.com/cube-js/cube-ui-kit/pull/670) [`927897d`](https://github.com/cube-js/cube-ui-kit/commit/927897d9bd12cc0075eee3aa33d51fe264efa65b) Thanks [@tenphi](https://github.com/tenphi)! - Fix issue in Panel component when style property could be applied to both outer and inner containers.

## 0.60.4

### Patch Changes

- [#668](https://github.com/cube-js/cube-ui-kit/pull/668) [`177339c`](https://github.com/cube-js/cube-ui-kit/commit/177339cff21176f640e53df5def47afcc5ddd183) Thanks [@tenphi](https://github.com/tenphi)! - Fix issue that throws an error if ResizablePanel is used in Safari.

## 0.60.3

### Patch Changes

- [#666](https://github.com/cube-js/cube-ui-kit/pull/666) [`bb8ad4e`](https://github.com/cube-js/cube-ui-kit/commit/bb8ad4e881299b213fa31f06f0acdce15ea86ab5) Thanks [@tenphi](https://github.com/tenphi)! - Fix focus state for multiple input components.

## 0.60.2

### Patch Changes

- [#664](https://github.com/cube-js/cube-ui-kit/pull/664) [`c7fdfb4`](https://github.com/cube-js/cube-ui-kit/commit/c7fdfb422c8d819f4078d08df25e9c27f14c0018) Thanks [@tenphi](https://github.com/tenphi)! - Fix Menu children typing.

## 0.60.1

### Patch Changes

- [#662](https://github.com/cube-js/cube-ui-kit/pull/662) [`a72f42f`](https://github.com/cube-js/cube-ui-kit/commit/a72f42f41c6a622aaea9b5454c0f9de6eed634d0) Thanks [@tenphi](https://github.com/tenphi)! - Optimize Button style generation via more variants.

- [#661](https://github.com/cube-js/cube-ui-kit/pull/661) [`6c18b43`](https://github.com/cube-js/cube-ui-kit/commit/6c18b43e680dfb927a79912bd6ad16f8996afead) Thanks [@tenphi](https://github.com/tenphi)! - Fixes Menu Item disabled styles.

## 0.60.0

### Minor Changes

- [#659](https://github.com/cube-js/cube-ui-kit/pull/659) [`2dfa908`](https://github.com/cube-js/cube-ui-kit/commit/2dfa908d16befd4eef0cf0acb957a4e35803959b) Thanks [@tenphi](https://github.com/tenphi)! - Add success theme for Button component.

- [#659](https://github.com/cube-js/cube-ui-kit/pull/659) [`2dfa908`](https://github.com/cube-js/cube-ui-kit/commit/2dfa908d16befd4eef0cf0acb957a4e35803959b) Thanks [@tenphi](https://github.com/tenphi)! - Decrease the line height of the h2 headers to 32px.

- [#659](https://github.com/cube-js/cube-ui-kit/pull/659) [`2dfa908`](https://github.com/cube-js/cube-ui-kit/commit/2dfa908d16befd4eef0cf0acb957a4e35803959b) Thanks [@tenphi](https://github.com/tenphi)! - Improved design of Switch component.

- [#659](https://github.com/cube-js/cube-ui-kit/pull/659) [`2dfa908`](https://github.com/cube-js/cube-ui-kit/commit/2dfa908d16befd4eef0cf0acb957a4e35803959b) Thanks [@tenphi](https://github.com/tenphi)! - Replace most of the icons with Tabler icons.

- [#659](https://github.com/cube-js/cube-ui-kit/pull/659) [`2dfa908`](https://github.com/cube-js/cube-ui-kit/commit/2dfa908d16befd4eef0cf0acb957a4e35803959b) Thanks [@tenphi](https://github.com/tenphi)! - Remove default custom fonts.

- [#659](https://github.com/cube-js/cube-ui-kit/pull/659) [`2dfa908`](https://github.com/cube-js/cube-ui-kit/commit/2dfa908d16befd4eef0cf0acb957a4e35803959b) Thanks [@tenphi](https://github.com/tenphi)! - Replace most of the colors by more contrast and consistent versions.

- [#659](https://github.com/cube-js/cube-ui-kit/pull/659) [`2dfa908`](https://github.com/cube-js/cube-ui-kit/commit/2dfa908d16befd4eef0cf0acb957a4e35803959b) Thanks [@tenphi](https://github.com/tenphi)! - Change neutral and outline types visually for Button component and set outline as the default type.

- [#659](https://github.com/cube-js/cube-ui-kit/pull/659) [`2dfa908`](https://github.com/cube-js/cube-ui-kit/commit/2dfa908d16befd4eef0cf0acb957a4e35803959b) Thanks [@tenphi](https://github.com/tenphi)! - Rework of all color palette.

- [#659](https://github.com/cube-js/cube-ui-kit/pull/659) [`2dfa908`](https://github.com/cube-js/cube-ui-kit/commit/2dfa908d16befd4eef0cf0acb957a4e35803959b) Thanks [@tenphi](https://github.com/tenphi)! - Improve Select and ComboBox styles and the size of their chevron icons.

- [#659](https://github.com/cube-js/cube-ui-kit/pull/659) [`2dfa908`](https://github.com/cube-js/cube-ui-kit/commit/2dfa908d16befd4eef0cf0acb957a4e35803959b) Thanks [@tenphi](https://github.com/tenphi)! - Add wrapperStyles to Select and ComboBox components and fix style props extraction.

### Patch Changes

- [#659](https://github.com/cube-js/cube-ui-kit/pull/659) [`2dfa908`](https://github.com/cube-js/cube-ui-kit/commit/2dfa908d16befd4eef0cf0acb957a4e35803959b) Thanks [@tenphi](https://github.com/tenphi)! - Allow numbers in more styles.

- [#659](https://github.com/cube-js/cube-ui-kit/pull/659) [`2dfa908`](https://github.com/cube-js/cube-ui-kit/commit/2dfa908d16befd4eef0cf0acb957a4e35803959b) Thanks [@tenphi](https://github.com/tenphi)! - Improve Dialog outline except for popovers.

- [#659](https://github.com/cube-js/cube-ui-kit/pull/659) [`2dfa908`](https://github.com/cube-js/cube-ui-kit/commit/2dfa908d16befd4eef0cf0acb957a4e35803959b) Thanks [@tenphi](https://github.com/tenphi)! - Add basic transitions for icons.

## 0.59.14

### Patch Changes

- [#657](https://github.com/cube-js/cube-ui-kit/pull/657) [`d7939cf`](https://github.com/cube-js/cube-ui-kit/commit/d7939cf3d6b6edf4ffece545e8c4604c0272f8d9) Thanks [@tenphi](https://github.com/tenphi)! - Fix drift in Resizable Panel in controllable state.

## 0.59.13

### Patch Changes

- [#655](https://github.com/cube-js/cube-ui-kit/pull/655) [`14986ac`](https://github.com/cube-js/cube-ui-kit/commit/14986acdd81006cc689d417ff09cac03a0f144fc) Thanks [@tenphi](https://github.com/tenphi)! - Fix minimum dialog size.

## 0.59.12

### Patch Changes

- [#653](https://github.com/cube-js/cube-ui-kit/pull/653) [`6cefdcc`](https://github.com/cube-js/cube-ui-kit/commit/6cefdcc8c92b215d118986dec22a1b1e640f6ea7) Thanks [@tenphi](https://github.com/tenphi)! - Fix the cursor type for resizing ResizablePanel in vertical direction.

## 0.59.11

### Patch Changes

- [#651](https://github.com/cube-js/cube-ui-kit/pull/651) [`ae277a7`](https://github.com/cube-js/cube-ui-kit/commit/ae277a785afeba0e5e580f2ef7882b8962ef6094) Thanks [@vasilev-alex](https://github.com/vasilev-alex)! - Pass props to the skeleton layout root.

## 0.59.10

### Patch Changes

- [#647](https://github.com/cube-js/cube-ui-kit/pull/647) [`762b604`](https://github.com/cube-js/cube-ui-kit/commit/762b604b916abe20932dbd0e9b59a39c61db971b) Thanks [@tenphi](https://github.com/tenphi)! - Faster overlay transition with 120ms duration instead of 180ms.

- [#647](https://github.com/cube-js/cube-ui-kit/pull/647) [`762b604`](https://github.com/cube-js/cube-ui-kit/commit/762b604b916abe20932dbd0e9b59a39c61db971b) Thanks [@tenphi](https://github.com/tenphi)! - Minor fixes for typings.

## 0.59.9

### Patch Changes

- [#648](https://github.com/cube-js/cube-ui-kit/pull/648) [`83c7a17`](https://github.com/cube-js/cube-ui-kit/commit/83c7a172987fc82f605e293bd66f63638e97070d) Thanks [@tenphi](https://github.com/tenphi)! - Fix inputRef for text inputs.

## 0.59.8

### Patch Changes

- [#645](https://github.com/cube-js/cube-ui-kit/pull/645) [`d3cf4a1`](https://github.com/cube-js/cube-ui-kit/commit/d3cf4a13a93a32da9021c79801fa8c387bfba5ca) Thanks [@vasilev-alex](https://github.com/vasilev-alex)! - Add maxRows prop to TextArea in control maximum visible rows in auto-size mode.

- [#645](https://github.com/cube-js/cube-ui-kit/pull/645) [`d3cf4a1`](https://github.com/cube-js/cube-ui-kit/commit/d3cf4a13a93a32da9021c79801fa8c387bfba5ca) Thanks [@vasilev-alex](https://github.com/vasilev-alex)! - Improved calculation of height in auto-sized TextArea.

## 0.59.7

### Patch Changes

- [#642](https://github.com/cube-js/cube-ui-kit/pull/642) [`fe2bc40`](https://github.com/cube-js/cube-ui-kit/commit/fe2bc406e82f183f4dfdfdb5c3bfd31fbefc81fc) Thanks [@tenphi](https://github.com/tenphi)! - Move qa attribute to the root wrapper in Switch component.

## 0.59.6

### Patch Changes

- [#640](https://github.com/cube-js/cube-ui-kit/pull/640) [`e3bc889`](https://github.com/cube-js/cube-ui-kit/commit/e3bc8895fd578c41282d715ab3999eaa325faf15) Thanks [@tenphi](https://github.com/tenphi)! - Switch the default Switch wrapper tag to label for better accessibility and e2e testing.

## 0.59.5

### Patch Changes

- [#637](https://github.com/cube-js/cube-ui-kit/pull/637) [`2822be0`](https://github.com/cube-js/cube-ui-kit/commit/2822be08e731d95b8a55b7ac5a699d2f8ef7a9c6) Thanks [@tenphi](https://github.com/tenphi)! - Change `note-text` to improve contrast.

- [#637](https://github.com/cube-js/cube-ui-kit/pull/637) [`2822be0`](https://github.com/cube-js/cube-ui-kit/commit/2822be08e731d95b8a55b7ac5a699d2f8ef7a9c6) Thanks [@tenphi](https://github.com/tenphi)! - Add `special` theme for components that use them.

- [#638](https://github.com/cube-js/cube-ui-kit/pull/638) [`267b203`](https://github.com/cube-js/cube-ui-kit/commit/267b203900dfad383556f212713de6e9b5c95c53) Thanks [@tenphi](https://github.com/tenphi)! - Throw an error if code prop in PrismCode is not a string and not falsy.

- [#637](https://github.com/cube-js/cube-ui-kit/pull/637) [`2822be0`](https://github.com/cube-js/cube-ui-kit/commit/2822be08e731d95b8a55b7ac5a699d2f8ef7a9c6) Thanks [@tenphi](https://github.com/tenphi)! - Allow to set mods for Tag component.

## 0.59.4

### Patch Changes

- [#635](https://github.com/cube-js/cube-ui-kit/pull/635) [`ac9100a`](https://github.com/cube-js/cube-ui-kit/commit/ac9100ae1e7ca0d38b9d077ccb2d63f6022e87f3) Thanks [@tenphi](https://github.com/tenphi)! - Fix outline styles after migration in various components.

- [#635](https://github.com/cube-js/cube-ui-kit/pull/635) [`ac9100a`](https://github.com/cube-js/cube-ui-kit/commit/ac9100ae1e7ca0d38b9d077ccb2d63f6022e87f3) Thanks [@tenphi](https://github.com/tenphi)! - Fix border radius in Action buttons in CopySnippet.

## 0.59.3

### Patch Changes

- [#633](https://github.com/cube-js/cube-ui-kit/pull/633) [`7250112`](https://github.com/cube-js/cube-ui-kit/commit/7250112d571c2391fc79ebe4da0e5a636e543a3a) Thanks [@tenphi](https://github.com/tenphi)! - Fix ComboBox behavior on choosing option via Enter press.

## 0.59.2

### Patch Changes

- [#631](https://github.com/cube-js/cube-ui-kit/pull/631) [`29d3499`](https://github.com/cube-js/cube-ui-kit/commit/29d3499177b817090d1994dd2aecee3c905d64c1) Thanks [@tenphi](https://github.com/tenphi)! - Fix ComboBox behavior outside the form.

## 0.59.1

### Patch Changes

- [#629](https://github.com/cube-js/cube-ui-kit/pull/629) [`d06c017`](https://github.com/cube-js/cube-ui-kit/commit/d06c017bb1dae18c60fe2d1b192c31373dcf5562) Thanks [@tenphi](https://github.com/tenphi)! - Reset the value of the ComboBox on Enter press if it's not an option and custom input is not allowed.

## 0.59.0

### Minor Changes

- [#627](https://github.com/cube-js/cube-ui-kit/pull/627) [`68e0bed`](https://github.com/cube-js/cube-ui-kit/commit/68e0bedd267fb24663ebf88e4f4f5d8432620761) Thanks [@tenphi](https://github.com/tenphi)! - Migration to modern rgb definition.

### Patch Changes

- [#627](https://github.com/cube-js/cube-ui-kit/pull/627) [`68e0bed`](https://github.com/cube-js/cube-ui-kit/commit/68e0bedd267fb24663ebf88e4f4f5d8432620761) Thanks [@tenphi](https://github.com/tenphi)! - Use native css outline for outline style.

## 0.58.0

### Minor Changes

- [#624](https://github.com/cube-js/cube-ui-kit/pull/624) [`954b26c`](https://github.com/cube-js/cube-ui-kit/commit/954b26c39d1a05840016200ea712b47c85c81f8b) Thanks [@tenphi](https://github.com/tenphi)! - Remove CJS support.

- [#624](https://github.com/cube-js/cube-ui-kit/pull/624) [`954b26c`](https://github.com/cube-js/cube-ui-kit/commit/954b26c39d1a05840016200ea712b47c85c81f8b) Thanks [@tenphi](https://github.com/tenphi)! - When a dialog is opened focus on the first input with autofocus or primary button.

- [#624](https://github.com/cube-js/cube-ui-kit/pull/624) [`954b26c`](https://github.com/cube-js/cube-ui-kit/commit/954b26c39d1a05840016200ea712b47c85c81f8b) Thanks [@tenphi](https://github.com/tenphi)! - Fixes various issues with ComboBox input typing and selection.

- [#624](https://github.com/cube-js/cube-ui-kit/pull/624) [`954b26c`](https://github.com/cube-js/cube-ui-kit/commit/954b26c39d1a05840016200ea712b47c85c81f8b) Thanks [@tenphi](https://github.com/tenphi)! - Remove inputValue abstraction from form fields.

### Patch Changes

- [#624](https://github.com/cube-js/cube-ui-kit/pull/624) [`954b26c`](https://github.com/cube-js/cube-ui-kit/commit/954b26c39d1a05840016200ea712b47c85c81f8b) Thanks [@tenphi](https://github.com/tenphi)! - Fix RadioGroup style typings.

- [#624](https://github.com/cube-js/cube-ui-kit/pull/624) [`954b26c`](https://github.com/cube-js/cube-ui-kit/commit/954b26c39d1a05840016200ea712b47c85c81f8b) Thanks [@tenphi](https://github.com/tenphi)! - Fixes the bug when ComboBox is cleared when bluring the input without making any change.

## 0.57.0

### Minor Changes

- [#622](https://github.com/cube-js/cube-ui-kit/pull/622) [`dbb6f35`](https://github.com/cube-js/cube-ui-kit/commit/dbb6f351c61b374087b3aeb977cd7ce578f84254) Thanks [@tenphi](https://github.com/tenphi)! - Add support for Combobox, TextArea and Password fields in TextInputMapper.

### Patch Changes

- [#622](https://github.com/cube-js/cube-ui-kit/pull/622) [`dbb6f35`](https://github.com/cube-js/cube-ui-kit/commit/dbb6f351c61b374087b3aeb977cd7ce578f84254) Thanks [@tenphi](https://github.com/tenphi)! - Show placeholder in TextInput or TextArea with type password.

- [#622](https://github.com/cube-js/cube-ui-kit/pull/622) [`dbb6f35`](https://github.com/cube-js/cube-ui-kit/commit/dbb6f351c61b374087b3aeb977cd7ce578f84254) Thanks [@tenphi](https://github.com/tenphi)! - Add support for `autocomplete` attribute in TextInput.

## 0.56.3

### Patch Changes

- [#620](https://github.com/cube-js/cube-ui-kit/pull/620) [`0080420`](https://github.com/cube-js/cube-ui-kit/commit/00804200a3cbb7fa64177578df4393f1fe1d1d04) Thanks [@tenphi](https://github.com/tenphi)! - Check the env before setting uikit version globally.

## 0.56.2

### Patch Changes

- [#617](https://github.com/cube-js/cube-ui-kit/pull/617) [`eb37f58`](https://github.com/cube-js/cube-ui-kit/commit/eb37f58319689f5b1042ebedcf54fc369a7c98ec) Thanks [@tenphi](https://github.com/tenphi)! - Fixes false error in useDialogContainer.

## 0.56.1

### Patch Changes

- [#615](https://github.com/cube-js/cube-ui-kit/pull/615) [`06090dc`](https://github.com/cube-js/cube-ui-kit/commit/06090dc05a465a598f9fe3b81154b35b8bfb26fa) Thanks [@tenphi](https://github.com/tenphi)! - Allow to pass props for DialogContainer in useDialogContainer hook.

## 0.56.0

### Minor Changes

- [#611](https://github.com/cube-js/cube-ui-kit/pull/611) [`4051fe9`](https://github.com/cube-js/cube-ui-kit/commit/4051fe90041d66c1419fdf3d2041fbd73b483160) Thanks [@tenphi](https://github.com/tenphi)! - Add useDialogContainer hook to manage dialogs.

### Patch Changes

- [#613](https://github.com/cube-js/cube-ui-kit/pull/613) [`7e1cffd`](https://github.com/cube-js/cube-ui-kit/commit/7e1cffd57cb67fd3259dfd7f7f3a5fae40b68519) Thanks [@tenphi](https://github.com/tenphi)! - Add DatabaseIcon.

- [#609](https://github.com/cube-js/cube-ui-kit/pull/609) [`d7a7759`](https://github.com/cube-js/cube-ui-kit/commit/d7a7759cdf52e2aea01c781e606103426ccd4b47) Thanks [@tenphi](https://github.com/tenphi)! - Add `isDirty` flag to Form instances.

- [#612](https://github.com/cube-js/cube-ui-kit/pull/612) [`a598267`](https://github.com/cube-js/cube-ui-kit/commit/a598267fdafd358b15e5e6515414e76da33ab4a3) Thanks [@tenphi](https://github.com/tenphi)! - Postpone form reset in DialogForm until closing transition is over.

- [#609](https://github.com/cube-js/cube-ui-kit/pull/609) [`d7a7759`](https://github.com/cube-js/cube-ui-kit/commit/d7a7759cdf52e2aea01c781e606103426ccd4b47) Thanks [@tenphi](https://github.com/tenphi)! - Do not extract inputStyles from props in Checkbox.

## 0.55.1

### Patch Changes

- [#607](https://github.com/cube-js/cube-ui-kit/pull/607) [`5615358`](https://github.com/cube-js/cube-ui-kit/commit/56153582e5699cbc54eec18e2032d8f5b5734440) Thanks [@tenphi](https://github.com/tenphi)! - Add PlayCircle and Report icons.

## 0.55.0

### Minor Changes

- [#603](https://github.com/cube-js/cube-ui-kit/pull/603) [`c5c6339`](https://github.com/cube-js/cube-ui-kit/commit/c5c63391d9cd894f5f950a797dfeb98aee655e02) Thanks [@tenphi](https://github.com/tenphi)! - Always wrap Switch in a Field.

- [#603](https://github.com/cube-js/cube-ui-kit/pull/603) [`c5c6339`](https://github.com/cube-js/cube-ui-kit/commit/c5c63391d9cd894f5f950a797dfeb98aee655e02) Thanks [@tenphi](https://github.com/tenphi)! - Always wrap Checkbox in a Field except checkbox group case.

## 0.54.4

### Patch Changes

- [#601](https://github.com/cube-js/cube-ui-kit/pull/601) [`26277fe`](https://github.com/cube-js/cube-ui-kit/commit/26277fe57ca004beb39c49e77b76c5a408d72e34) Thanks [@tenphi](https://github.com/tenphi)! - Unify label suffix gap in Field component.

## 0.54.3

### Patch Changes

- [#599](https://github.com/cube-js/cube-ui-kit/pull/599) [`2e04dba`](https://github.com/cube-js/cube-ui-kit/commit/2e04dba3a5a76fddea230b999acaba923a7a6d11) Thanks [@tenphi](https://github.com/tenphi)! - Reset field status on `setFieldValue()`.

## 0.54.2

### Patch Changes

- [#596](https://github.com/cube-js/cube-ui-kit/pull/596) [`4286858`](https://github.com/cube-js/cube-ui-kit/commit/4286858738b960706591c0de6887a0874031a388) Thanks [@tenphi](https://github.com/tenphi)! - Fix RangeSlider to avoid getting stuck at max or min values.

- [#596](https://github.com/cube-js/cube-ui-kit/pull/596) [`4286858`](https://github.com/cube-js/cube-ui-kit/commit/4286858738b960706591c0de6887a0874031a388) Thanks [@tenphi](https://github.com/tenphi)! - Fix Underlay's zIndex so modal dialogs can be stackable.

## 0.54.1

### Patch Changes

- [#594](https://github.com/cube-js/cube-ui-kit/pull/594) [`49396dc`](https://github.com/cube-js/cube-ui-kit/commit/49396dca69fe07513b2318970e16befbcc0a2737) Thanks [@tenphi](https://github.com/tenphi)! - Allow to get a state in menu trigger.

## 0.54.0

### Minor Changes

- [#592](https://github.com/cube-js/cube-ui-kit/pull/592) [`dae9246`](https://github.com/cube-js/cube-ui-kit/commit/dae92466a220dba57472fb3c926e72958354e024) Thanks [@tenphi](https://github.com/tenphi)! - Add DirectionIcon component.

### Patch Changes

- [#592](https://github.com/cube-js/cube-ui-kit/pull/592) [`dae9246`](https://github.com/cube-js/cube-ui-kit/commit/dae92466a220dba57472fb3c926e72958354e024) Thanks [@tenphi](https://github.com/tenphi)! - Add a visual gap between the field input and the message below.

## 0.53.6

### Patch Changes

- [#590](https://github.com/cube-js/cube-ui-kit/pull/590) [`07dd389`](https://github.com/cube-js/cube-ui-kit/commit/07dd389e516da7929c0c7de3af5284fb3f421cf8) Thanks [@tenphi](https://github.com/tenphi)! - Fix size prop for icons.

## 0.53.5

### Patch Changes

- [#588](https://github.com/cube-js/cube-ui-kit/pull/588) [`21c6b6a`](https://github.com/cube-js/cube-ui-kit/commit/21c6b6a10b12d56e00186f7b33d3a72056347108) Thanks [@tenphi](https://github.com/tenphi)! - Change vertical alignment of icons to sub.

- [#588](https://github.com/cube-js/cube-ui-kit/pull/588) [`21c6b6a`](https://github.com/cube-js/cube-ui-kit/commit/21c6b6a10b12d56e00186f7b33d3a72056347108) Thanks [@tenphi](https://github.com/tenphi)! - Add missing icon size tokens for header presets.

## 0.53.4

### Patch Changes

- [#586](https://github.com/cube-js/cube-ui-kit/pull/586) [`7bd4103`](https://github.com/cube-js/cube-ui-kit/commit/7bd4103bb2ce2c09ac15773bb39dc49c7e7e4e1a) Thanks [@tenphi](https://github.com/tenphi)! - Fix CopySnippet height in older safari version.

## 0.53.3

### Patch Changes

- [#584](https://github.com/cube-js/cube-ui-kit/pull/584) [`c6bd47e`](https://github.com/cube-js/cube-ui-kit/commit/c6bd47e7c13188bba749c421ed109f5db766a30f) Thanks [@tenphi](https://github.com/tenphi)! - Fix dependency issue with @internationalized/date.

## 0.53.2

### Patch Changes

- [#582](https://github.com/cube-js/cube-ui-kit/pull/582) [`8871512`](https://github.com/cube-js/cube-ui-kit/commit/887151206646607e8fdbe1659eae5690faa435fc) Thanks [@tenphi](https://github.com/tenphi)! - Add SchemeIcon and CodeIcon.

- [#582](https://github.com/cube-js/cube-ui-kit/pull/582) [`8871512`](https://github.com/cube-js/cube-ui-kit/commit/887151206646607e8fdbe1659eae5690faa435fc) Thanks [@tenphi](https://github.com/tenphi)! - Fix the bug that prevented blur and text selection inside a dialog.

## 0.53.1

### Patch Changes

- [#580](https://github.com/cube-js/cube-ui-kit/pull/580) [`ffb2dd1`](https://github.com/cube-js/cube-ui-kit/commit/ffb2dd1fd606f0c9d09d4a4e040dc47788753ccf) Thanks [@tenphi](https://github.com/tenphi)! - Set ThumbsUpIcon and ThumbsDownIcon color to currentColor.

## 0.53.0

### Minor Changes

- [#577](https://github.com/cube-js/cube-ui-kit/pull/577) [`5dbb99d`](https://github.com/cube-js/cube-ui-kit/commit/5dbb99d3a10ef931a6abd72a3801ffb78ce0edd4) Thanks [@tenphi](https://github.com/tenphi)! - Allow to pass numbers to {min/max}{Width/Height} styles.

- [#577](https://github.com/cube-js/cube-ui-kit/pull/577) [`5dbb99d`](https://github.com/cube-js/cube-ui-kit/commit/5dbb99d3a10ef931a6abd72a3801ffb78ce0edd4) Thanks [@tenphi](https://github.com/tenphi)! - Change default font color to dark-02.

### Patch Changes

- [#577](https://github.com/cube-js/cube-ui-kit/pull/577) [`5dbb99d`](https://github.com/cube-js/cube-ui-kit/commit/5dbb99d3a10ef931a6abd72a3801ffb78ce0edd4) Thanks [@tenphi](https://github.com/tenphi)! - Fix style property leakage in Panel component.

- [#577](https://github.com/cube-js/cube-ui-kit/pull/577) [`5dbb99d`](https://github.com/cube-js/cube-ui-kit/commit/5dbb99d3a10ef931a6abd72a3801ffb78ce0edd4) Thanks [@tenphi](https://github.com/tenphi)! - Fix transition aliases.

## 0.52.3

### Patch Changes

- [#575](https://github.com/cube-js/cube-ui-kit/pull/575) [`60eb4bf`](https://github.com/cube-js/cube-ui-kit/commit/60eb4bfca7541f8cf95a7ce77da5a53c55434b0e) Thanks [@tenphi](https://github.com/tenphi)! - Add PlayIcon, PauseIcon and StopIcon.

## 0.52.2

### Patch Changes

- [#573](https://github.com/cube-js/cube-ui-kit/pull/573) [`4375c19`](https://github.com/cube-js/cube-ui-kit/commit/4375c19d4ea096c24407e103470a5d02358f4e19) Thanks [@tenphi](https://github.com/tenphi)! - Fix diff calculation in PrismDiffCode.

- [#573](https://github.com/cube-js/cube-ui-kit/pull/573) [`4375c19`](https://github.com/cube-js/cube-ui-kit/commit/4375c19d4ea096c24407e103470a5d02358f4e19) Thanks [@tenphi](https://github.com/tenphi)! - Fix the bug when an empty line might appear in PrismDiffCode.

## 0.52.1

### Patch Changes

- [#571](https://github.com/cube-js/cube-ui-kit/pull/571) [`c2904de`](https://github.com/cube-js/cube-ui-kit/commit/c2904debe3310c43632515c9ec0d1913d48d16ba) Thanks [@tenphi](https://github.com/tenphi)! - Fix PrismDiffCode export.

## 0.52.0

### Minor Changes

- [#569](https://github.com/cube-js/cube-ui-kit/pull/569) [`ac2f4af`](https://github.com/cube-js/cube-ui-kit/commit/ac2f4af7457bf8d02410f8d079d90fe50aed18ac) Thanks [@tenphi](https://github.com/tenphi)! - Add support for diff in PrismCode and add a separate PrismDiffCode component that shows a diff between two strings.

## 0.51.0

### Minor Changes

- [#567](https://github.com/cube-js/cube-ui-kit/pull/567) [`c9f76f5`](https://github.com/cube-js/cube-ui-kit/commit/c9f76f5c1400dc96774ed18769ee951be4b1a687) Thanks [@tenphi](https://github.com/tenphi)! - Remove underlay from dialogs with type `panel`.

- [#567](https://github.com/cube-js/cube-ui-kit/pull/567) [`c9f76f5`](https://github.com/cube-js/cube-ui-kit/commit/c9f76f5c1400dc96774ed18769ee951be4b1a687) Thanks [@tenphi](https://github.com/tenphi)! - Add ReturnIcon component.

## 0.50.0

### Minor Changes

- [#564](https://github.com/cube-js/cube-ui-kit/pull/564) [`106f4b2`](https://github.com/cube-js/cube-ui-kit/commit/106f4b28f47783b8e258bd4bc2fb8cdd9b6a0c88) Thanks [@tenphi](https://github.com/tenphi)! - Apply form `defaultValues` change synchronously to avoid inconsistency.

## 0.49.1

### Patch Changes

- [#562](https://github.com/cube-js/cube-ui-kit/pull/562) [`381c3bd`](https://github.com/cube-js/cube-ui-kit/commit/381c3bdf5498b681a78728cca49457dd55153293) Thanks [@tenphi](https://github.com/tenphi)! - Change PrismCode default font and add selection styles.

- [#562](https://github.com/cube-js/cube-ui-kit/pull/562) [`381c3bd`](https://github.com/cube-js/cube-ui-kit/commit/381c3bdf5498b681a78728cca49457dd55153293) Thanks [@tenphi](https://github.com/tenphi)! - Improve CopySnippet formatting to clear CR symbols and remove spaces at the end of each line.

## 0.49.0

### Minor Changes

- [#560](https://github.com/cube-js/cube-ui-kit/pull/560) [`268867e`](https://github.com/cube-js/cube-ui-kit/commit/268867efd99c14161732b0bbb42b88951ac06bf7) Thanks [@tenphi](https://github.com/tenphi)! - Rename Submit to SubmitButton.

- [#560](https://github.com/cube-js/cube-ui-kit/pull/560) [`268867e`](https://github.com/cube-js/cube-ui-kit/commit/268867efd99c14161732b0bbb42b88951ac06bf7) Thanks [@tenphi](https://github.com/tenphi)! - Form's resetFields() method now resets errors and touched status as well.

- [#560](https://github.com/cube-js/cube-ui-kit/pull/560) [`268867e`](https://github.com/cube-js/cube-ui-kit/commit/268867efd99c14161732b0bbb42b88951ac06bf7) Thanks [@tenphi](https://github.com/tenphi)! - Add `resetFieldsValidation()` and `setFieldError()` methods to form to replace deprecated `setFields()`.

- [#560](https://github.com/cube-js/cube-ui-kit/pull/560) [`268867e`](https://github.com/cube-js/cube-ui-kit/commit/268867efd99c14161732b0bbb42b88951ac06bf7) Thanks [@tenphi](https://github.com/tenphi)! - Add ResetButton component.

- [#560](https://github.com/cube-js/cube-ui-kit/pull/560) [`268867e`](https://github.com/cube-js/cube-ui-kit/commit/268867efd99c14161732b0bbb42b88951ac06bf7) Thanks [@tenphi](https://github.com/tenphi)! - Simplify API of CopySnippet and improve its design.

- [#560](https://github.com/cube-js/cube-ui-kit/pull/560) [`268867e`](https://github.com/cube-js/cube-ui-kit/commit/268867efd99c14161732b0bbb42b88951ac06bf7) Thanks [@tenphi](https://github.com/tenphi)! - Allow to pass base styles to Alert as props.

- [#560](https://github.com/cube-js/cube-ui-kit/pull/560) [`268867e`](https://github.com/cube-js/cube-ui-kit/commit/268867efd99c14161732b0bbb42b88951ac06bf7) Thanks [@tenphi](https://github.com/tenphi)! - Add `isInvalid` and `isValid` props to form instance. First one checks if the form has at least one field that is verified and invalid. The second one checks if ALL fields are verified and valid. Be careful: `isValid` and `!isInvalid` are not the same.

- [#560](https://github.com/cube-js/cube-ui-kit/pull/560) [`268867e`](https://github.com/cube-js/cube-ui-kit/commit/268867efd99c14161732b0bbb42b88951ac06bf7) Thanks [@tenphi](https://github.com/tenphi)! - More flexible and easier control over disable state of Reset and Submit buttons.

### Patch Changes

- [#560](https://github.com/cube-js/cube-ui-kit/pull/560) [`268867e`](https://github.com/cube-js/cube-ui-kit/commit/268867efd99c14161732b0bbb42b88951ac06bf7) Thanks [@tenphi](https://github.com/tenphi)! - Recalculate the sidebar position on container resize.

- [#560](https://github.com/cube-js/cube-ui-kit/pull/560) [`268867e`](https://github.com/cube-js/cube-ui-kit/commit/268867efd99c14161732b0bbb42b88951ac06bf7) Thanks [@tenphi](https://github.com/tenphi)! - Fix pressed state in primary type Button.

- [#560](https://github.com/cube-js/cube-ui-kit/pull/560) [`268867e`](https://github.com/cube-js/cube-ui-kit/commit/268867efd99c14161732b0bbb42b88951ac06bf7) Thanks [@tenphi](https://github.com/tenphi)! - Fix bug that prevents `onSizeChange()` callback from being fired when ResizablePanel resized beyond its constraints.

- [#560](https://github.com/cube-js/cube-ui-kit/pull/560) [`268867e`](https://github.com/cube-js/cube-ui-kit/commit/268867efd99c14161732b0bbb42b88951ac06bf7) Thanks [@tenphi](https://github.com/tenphi)! - Fix Radio.Button styles.

## 0.48.1

### Patch Changes

- [#558](https://github.com/cube-js/cube-ui-kit/pull/558) [`9dc27fe`](https://github.com/cube-js/cube-ui-kit/commit/9dc27fe943ce3891d1eac40a728562492c3c5e0b) Thanks [@tenphi](https://github.com/tenphi)! - Update border radius size for Card and CopySnippet components.

## 0.48.0

### Minor Changes

- [#556](https://github.com/cube-js/cube-ui-kit/pull/556) [`7c70da6`](https://github.com/cube-js/cube-ui-kit/commit/7c70da6469a6db3a4446ef01ce99e3f886cc4085) Thanks [@tenphi](https://github.com/tenphi)! - Change default border radius to 6px.

## 0.47.0

### Minor Changes

- [#554](https://github.com/cube-js/cube-ui-kit/pull/554) [`4c47412`](https://github.com/cube-js/cube-ui-kit/commit/4c47412d68364fc2f6f19a7df4503c6823102745) Thanks [@tenphi](https://github.com/tenphi)! - Rename IconContainer -> Icon.

## 0.46.7

### Patch Changes

- [#552](https://github.com/cube-js/cube-ui-kit/pull/552) [`2ddc0fa`](https://github.com/cube-js/cube-ui-kit/commit/2ddc0fa9205deed428bb19b56f1301a80de0e751) Thanks [@tenphi](https://github.com/tenphi)! - Optimize icon exports.

## 0.46.6

### Patch Changes

- [#550](https://github.com/cube-js/cube-ui-kit/pull/550) [`ad94f27`](https://github.com/cube-js/cube-ui-kit/commit/ad94f2740336a9b34d11337d15ced5efa28ef2d1) Thanks [@tenphi](https://github.com/tenphi)! - Add new icons: Folder, FolderFilled, FolderOpen, FolderOpenFilled, Hierarchy.

## 0.46.5

### Patch Changes

- [#548](https://github.com/cube-js/cube-ui-kit/pull/548) [`bc16ca4`](https://github.com/cube-js/cube-ui-kit/commit/bc16ca4c9284227d47fe0a418399ac9b0c50a2ed) Thanks [@tenphi](https://github.com/tenphi)! - Add ShieldIcon, ShieldFilledIcon and UserLockIcon components.

- [#547](https://github.com/cube-js/cube-ui-kit/pull/547) [`273f757`](https://github.com/cube-js/cube-ui-kit/commit/273f757b04962805bc9e4fdb903b29de6838d1ef) Thanks [@tenphi](https://github.com/tenphi)! - Fix props propagation in ResizablePanel.

## 0.46.4

### Patch Changes

- [#545](https://github.com/cube-js/cube-ui-kit/pull/545) [`8a460c3`](https://github.com/cube-js/cube-ui-kit/commit/8a460c326e1271c9fbba3b163b84142b968a440f) Thanks [@tenphi](https://github.com/tenphi)! - New drag appearance for ResizablePanel to avoid confusion with a scrollbar.

## 0.46.3

### Patch Changes

- [#543](https://github.com/cube-js/cube-ui-kit/pull/543) [`b813f22`](https://github.com/cube-js/cube-ui-kit/commit/b813f2207f3e332160a76f483dd38305d5643c47) Thanks [@tenphi](https://github.com/tenphi)! - Prevent ResizablePanel from infinite switching state loop in controllable mode.

## 0.46.2

### Patch Changes

- [#541](https://github.com/cube-js/cube-ui-kit/pull/541) [`40c6072`](https://github.com/cube-js/cube-ui-kit/commit/40c607213543557359c3fe9ee976cd42d85331ea) Thanks [@tenphi](https://github.com/tenphi)! - Smoother transition for ResizablePanel.'

- [#541](https://github.com/cube-js/cube-ui-kit/pull/541) [`40c6072`](https://github.com/cube-js/cube-ui-kit/commit/40c607213543557359c3fe9ee976cd42d85331ea) Thanks [@tenphi](https://github.com/tenphi)! - Round the output size style in ResizablePanel.

## 0.46.1

### Patch Changes

- [#538](https://github.com/cube-js/cube-ui-kit/pull/538) [`7ba6e5e`](https://github.com/cube-js/cube-ui-kit/commit/7ba6e5e5066ceaae6f119eb6dab0264ae3e74ad2) Thanks [@tenphi](https://github.com/tenphi)! - Stabilize ResizablePanel & remove requirement for the flex layout.

## 0.46.0

### Minor Changes

- [#536](https://github.com/cube-js/cube-ui-kit/pull/536) [`b10e55e`](https://github.com/cube-js/cube-ui-kit/commit/b10e55ee6adca81763280f5a72dde7c2e4ad1534) Thanks [@tenphi](https://github.com/tenphi)! - Add Panel component.

- [#536](https://github.com/cube-js/cube-ui-kit/pull/536) [`b10e55e`](https://github.com/cube-js/cube-ui-kit/commit/b10e55ee6adca81763280f5a72dde7c2e4ad1534) Thanks [@tenphi](https://github.com/tenphi)! - Add ResizablePanel component.

## 0.45.0

### Minor Changes

- [#533](https://github.com/cube-js/cube-ui-kit/pull/533) [`e6246bd`](https://github.com/cube-js/cube-ui-kit/commit/e6246bd8fdefa98bf37ec5f23c88435c60d33fe8) Thanks [@tenphi](https://github.com/tenphi)! - Fix for Combobox input inside Form.

## 0.44.0

### Minor Changes

- [#529](https://github.com/cube-js/cube-ui-kit/pull/529) [`dfc6298`](https://github.com/cube-js/cube-ui-kit/commit/dfc62981a1940d5053222228347617e4e60588ba) Thanks [@tenphi](https://github.com/tenphi)! - Add support for more complex selectors in mods.

- [#529](https://github.com/cube-js/cube-ui-kit/pull/529) [`dfc6298`](https://github.com/cube-js/cube-ui-kit/commit/dfc62981a1940d5053222228347617e4e60588ba) Thanks [@tenphi](https://github.com/tenphi)! - Improve typings and add support for the most html attributes and event handlers.

### Patch Changes

- [#529](https://github.com/cube-js/cube-ui-kit/pull/529) [`dfc6298`](https://github.com/cube-js/cube-ui-kit/commit/dfc62981a1940d5053222228347617e4e60588ba) Thanks [@tenphi](https://github.com/tenphi)! - Futher improvement of typings.

## 0.43.0

### Minor Changes

- [#527](https://github.com/cube-js/cube-ui-kit/pull/527) [`3aad044`](https://github.com/cube-js/cube-ui-kit/commit/3aad044eef077b19a82f2422f2e929ee2358aee3) Thanks [@tenphi](https://github.com/tenphi)! - Do not create field instance for non-exist fields in Form. Use default values from Form when creating new fields.

### Patch Changes

- [#527](https://github.com/cube-js/cube-ui-kit/pull/527) [`3aad044`](https://github.com/cube-js/cube-ui-kit/commit/3aad044eef077b19a82f2422f2e929ee2358aee3) Thanks [@tenphi](https://github.com/tenphi)! - Add input trimming and keyboard interaction for TextInputMapper.

- [#527](https://github.com/cube-js/cube-ui-kit/pull/527) [`3aad044`](https://github.com/cube-js/cube-ui-kit/commit/3aad044eef077b19a82f2422f2e929ee2358aee3) Thanks [@tenphi](https://github.com/tenphi)! - Add support for all html attributes in basic components.

## 0.42.1

### Patch Changes

- [#525](https://github.com/cube-js/cube-ui-kit/pull/525) [`4846f53`](https://github.com/cube-js/cube-ui-kit/commit/4846f53906f3054b9699efa6a2e45c5479fdbb45) Thanks [@tenphi](https://github.com/tenphi)! - Improve TextInputMapper styles inside Form.'

## 0.42.0

### Minor Changes

- [#523](https://github.com/cube-js/cube-ui-kit/pull/523) [`e684da6`](https://github.com/cube-js/cube-ui-kit/commit/e684da698ab6ac28ba97daab0d69ce4c47fab8b3) Thanks [@tenphi](https://github.com/tenphi)! - Add support for object values in Form.

- [#523](https://github.com/cube-js/cube-ui-kit/pull/523) [`e684da6`](https://github.com/cube-js/cube-ui-kit/commit/e684da698ab6ac28ba97daab0d69ce4c47fab8b3) Thanks [@tenphi](https://github.com/tenphi)! - Add TextInputMapper component.

## 0.41.3

### Patch Changes

- [#521](https://github.com/cube-js/cube-ui-kit/pull/521) [`6f6737f`](https://github.com/cube-js/cube-ui-kit/commit/6f6737fde7ce84ba1c0d4641ffe1623070cf66fd) Thanks [@tenphi](https://github.com/tenphi)! - Remove trailing space in CopySnippet.

## 0.41.2

### Patch Changes

- [#519](https://github.com/cube-js/cube-ui-kit/pull/519) [`b7505ee`](https://github.com/cube-js/cube-ui-kit/commit/b7505ee615ed36c73eb5f5d04890f90590ae2578) Thanks [@tenphi](https://github.com/tenphi)! - Add UserIcon and UserGroupIcon.

## 0.41.1

### Patch Changes

- [#517](https://github.com/cube-js/cube-ui-kit/pull/517) [`6e17c77`](https://github.com/cube-js/cube-ui-kit/commit/6e17c77b94ab81c3b1aef9da071d6623f9d83057) Thanks [@tenphi](https://github.com/tenphi)! - Fix version declaration.

- [#517](https://github.com/cube-js/cube-ui-kit/pull/517) [`6e17c77`](https://github.com/cube-js/cube-ui-kit/commit/6e17c77b94ab81c3b1aef9da071d6623f9d83057) Thanks [@tenphi](https://github.com/tenphi)! - Fix warning about incorrectly rendered component in SliderBase.

- [#517](https://github.com/cube-js/cube-ui-kit/pull/517) [`6e17c77`](https://github.com/cube-js/cube-ui-kit/commit/6e17c77b94ab81c3b1aef9da071d6623f9d83057) Thanks [@tenphi](https://github.com/tenphi)! - Correctly pass focusWithinProps in Slider.

- [#517](https://github.com/cube-js/cube-ui-kit/pull/517) [`6e17c77`](https://github.com/cube-js/cube-ui-kit/commit/6e17c77b94ab81c3b1aef9da071d6623f9d83057) Thanks [@tenphi](https://github.com/tenphi)! - Do not pass invalid isDisabled prop in Action.

## 0.41.0

### Minor Changes

- [#515](https://github.com/cube-js/cube-ui-kit/pull/515) [`79ae983`](https://github.com/cube-js/cube-ui-kit/commit/79ae9839878232e4654441fe8ffb986a79189ccc) Thanks [@tenphi](https://github.com/tenphi)! - Declare uikit version globally.

## 0.40.0

### Minor Changes

- [#511](https://github.com/cube-js/cube-ui-kit/pull/511) [`384b41a`](https://github.com/cube-js/cube-ui-kit/commit/384b41a087d2965bbd4dc815c73435ed357ca576) Thanks [@tenphi](https://github.com/tenphi)! - Add field support for FileInput.

- [#511](https://github.com/cube-js/cube-ui-kit/pull/511) [`384b41a`](https://github.com/cube-js/cube-ui-kit/commit/384b41a087d2965bbd4dc815c73435ed357ca576) Thanks [@tenphi](https://github.com/tenphi)! - Remove @react-types typings and rely solely on react-aria package.

### Patch Changes

- [#511](https://github.com/cube-js/cube-ui-kit/pull/511) [`384b41a`](https://github.com/cube-js/cube-ui-kit/commit/384b41a087d2965bbd4dc815c73435ed357ca576) Thanks [@tenphi](https://github.com/tenphi)! - Add isTouched flag to Form.

- [#511](https://github.com/cube-js/cube-ui-kit/pull/511) [`384b41a`](https://github.com/cube-js/cube-ui-kit/commit/384b41a087d2965bbd4dc815c73435ed357ca576) Thanks [@tenphi](https://github.com/tenphi)! - Support "accept" attribute in FileInput component.

- [#511](https://github.com/cube-js/cube-ui-kit/pull/511) [`384b41a`](https://github.com/cube-js/cube-ui-kit/commit/384b41a087d2965bbd4dc815c73435ed357ca576) Thanks [@tenphi](https://github.com/tenphi)! - Reinitialize Field on name change.

## 0.39.1

### Patch Changes

- [#512](https://github.com/cube-js/cube-ui-kit/pull/512) [`0a1d52e`](https://github.com/cube-js/cube-ui-kit/commit/0a1d52ef8249e892a6b242bbcc2a586e20718315) Thanks [@tenphi](https://github.com/tenphi)! - Add UnlockIcon.

## 0.39.0

### Minor Changes

- [#425](https://github.com/cube-js/cube-ui-kit/pull/425) [`d31976e`](https://github.com/cube-js/cube-ui-kit/commit/d31976eccdfba4517057c699bbc921a00b02d9c5) Thanks [@tenphi](https://github.com/tenphi)! - Add casting property to Field component to cast Field value to different type that input allows

## 0.38.0

### Minor Changes

- [#507](https://github.com/cube-js/cube-ui-kit/pull/507) [`c2b126e`](https://github.com/cube-js/cube-ui-kit/commit/c2b126e3b6d9e46a75025c334066f777acd8106c) Thanks [@tenphi](https://github.com/tenphi)! - Change MenuItem API to support isDisabled and onAction props.

### Patch Changes

- [#507](https://github.com/cube-js/cube-ui-kit/pull/507) [`c2b126e`](https://github.com/cube-js/cube-ui-kit/commit/c2b126e3b6d9e46a75025c334066f777acd8106c) Thanks [@tenphi](https://github.com/tenphi)! - Fix unresponsive Menu Item on tap to click.

## 0.37.5

### Patch Changes

- [#504](https://github.com/cube-js/cube-ui-kit/pull/504) [`b83122e`](https://github.com/cube-js/cube-ui-kit/commit/b83122e01f9cc1ff1febf4eaa451044106b8c202) Thanks [@tenphi](https://github.com/tenphi)! - Add support for dark schema for Underlay.

- [#504](https://github.com/cube-js/cube-ui-kit/pull/504) [`b83122e`](https://github.com/cube-js/cube-ui-kit/commit/b83122e01f9cc1ff1febf4eaa451044106b8c202) Thanks [@tenphi](https://github.com/tenphi)! - Fix FileTabs Pane max size.

- [#504](https://github.com/cube-js/cube-ui-kit/pull/504) [`b83122e`](https://github.com/cube-js/cube-ui-kit/commit/b83122e01f9cc1ff1febf4eaa451044106b8c202) Thanks [@tenphi](https://github.com/tenphi)! - Fix typings for SearchInput to support onSubmit and onClear callbacks.

## 0.37.4

### Patch Changes

- [#501](https://github.com/cube-js/cube-ui-kit/pull/501) [`90cfd16`](https://github.com/cube-js/cube-ui-kit/commit/90cfd1601924f49f5393d8a712ad10e5dba5f6fc) Thanks [@tenphi](https://github.com/tenphi)! - Add CalendarEditIcon

## 0.37.3

### Patch Changes

- [#498](https://github.com/cube-js/cube-ui-kit/pull/498) [`77e7ab7`](https://github.com/cube-js/cube-ui-kit/commit/77e7ab77c2797e1f5f986e0e6b40c760689eb25c) Thanks [@tenphi](https://github.com/tenphi)! - Pass `qa` prop for fields.

## 0.37.2

### Patch Changes

- [#495](https://github.com/cube-js/cube-ui-kit/pull/495) [`743d5fa`](https://github.com/cube-js/cube-ui-kit/commit/743d5fa8b242bd60acd55d94d3d01450bd7bcbfb) Thanks [@tenphi](https://github.com/tenphi)! - Add StatsIcon.

## 0.37.1

### Patch Changes

- [#492](https://github.com/cube-js/cube-ui-kit/pull/492) [`84002df`](https://github.com/cube-js/cube-ui-kit/commit/84002df9f8bbbacd48e4cac51ae568749f8781e9) Thanks [@tenphi](https://github.com/tenphi)! - Support multiple directions in fade style.

## 0.37.0

### Minor Changes

- [#487](https://github.com/cube-js/cube-ui-kit/pull/487) [`07350da`](https://github.com/cube-js/cube-ui-kit/commit/07350da1032b59659b6d207548ad23eb2c4d0bbe) Thanks [@tenphi](https://github.com/tenphi)! - Add lots of new icons.

## 0.36.0

### Minor Changes

- [#485](https://github.com/cube-js/cube-ui-kit/pull/485) [`8104857`](https://github.com/cube-js/cube-ui-kit/commit/8104857cc27223977fc35ca324341ed342e1aa0b) Thanks [@tenphi](https://github.com/tenphi)! - Add `fade` and `inset` styles.

### Patch Changes

- [#485](https://github.com/cube-js/cube-ui-kit/pull/485) [`8104857`](https://github.com/cube-js/cube-ui-kit/commit/8104857cc27223977fc35ca324341ed342e1aa0b) Thanks [@tenphi](https://github.com/tenphi)! - Add `position` style to `position` style list.

## 0.35.10

### Patch Changes

- [#483](https://github.com/cube-js/cube-ui-kit/pull/483) [`e8e9a7e`](https://github.com/cube-js/cube-ui-kit/commit/e8e9a7e4ba43261f5a562932a404f719d9e2a41b) Thanks [@tenphi](https://github.com/tenphi)! - Export ProviderProps type.

## 0.35.9

### Patch Changes

- [#481](https://github.com/cube-js/cube-ui-kit/pull/481) [`c02d7ea`](https://github.com/cube-js/cube-ui-kit/commit/c02d7eaf05714e9afd64705ead4cb8f775c1aecc) Thanks [@tenphi](https://github.com/tenphi)! - Fix RadioButton layout flow.

## 0.35.8

### Patch Changes

- [#479](https://github.com/cube-js/cube-ui-kit/pull/479) [`f31f3cc`](https://github.com/cube-js/cube-ui-kit/commit/f31f3cce82304389efc22c8c6f99d81c8acc9e91) Thanks [@tenphi](https://github.com/tenphi)! - Export useProviderProps and UIKitContext.

- [#479](https://github.com/cube-js/cube-ui-kit/pull/479) [`f31f3cc`](https://github.com/cube-js/cube-ui-kit/commit/f31f3cce82304389efc22c8c6f99d81c8acc9e91) Thanks [@tenphi](https://github.com/tenphi)! - Improve styles for Radio.Button

- [#479](https://github.com/cube-js/cube-ui-kit/pull/479) [`f31f3cc`](https://github.com/cube-js/cube-ui-kit/commit/f31f3cce82304389efc22c8c6f99d81c8acc9e91) Thanks [@tenphi](https://github.com/tenphi)! - Export useProviderProps hook.

## 0.35.7

### Patch Changes

- [#476](https://github.com/cube-js/cube-ui-kit/pull/476) [`5bf114c`](https://github.com/cube-js/cube-ui-kit/commit/5bf114c636f380e4ac17b1472197e0409b09d2ed) Thanks [@tenphi](https://github.com/tenphi)! - Export useProviderProps hook.

## 0.35.6

### Patch Changes

- [#474](https://github.com/cube-js/cube-ui-kit/pull/474) [`827ca5b`](https://github.com/cube-js/cube-ui-kit/commit/827ca5b111e0def5546252a211b106ca7f3f6d95) Thanks [@tenphi](https://github.com/tenphi)! - Add StringIcon component.

## 0.35.5

### Patch Changes

- [#472](https://github.com/cube-js/cube-ui-kit/pull/472) [`70782a2`](https://github.com/cube-js/cube-ui-kit/commit/70782a2310e51cee946232c3c39dd06add9ffeac) Thanks [@tenphi](https://github.com/tenphi)! - Add Sparkles icon.

## 0.35.4

### Patch Changes

- [#470](https://github.com/cube-js/cube-ui-kit/pull/470) [`66a69c7`](https://github.com/cube-js/cube-ui-kit/commit/66a69c7ced6cada44cc76344749c66ceb37ba691) Thanks [@tenphi](https://github.com/tenphi)! - Add ThumbsUp and ThumbsDown icons.

## 0.35.3

### Patch Changes

- [#468](https://github.com/cube-js/cube-ui-kit/pull/468) [`2bd3b1d`](https://github.com/cube-js/cube-ui-kit/commit/2bd3b1d383c83f65be411dcf445cbce712fe11c9) Thanks [@tenphi](https://github.com/tenphi)! - Fix Root component so it can accept style object.'

## 0.35.2

### Patch Changes

- [#465](https://github.com/cube-js/cube-ui-kit/pull/465) [`3597635`](https://github.com/cube-js/cube-ui-kit/commit/3597635b770a57be18f8388fab07251cec5c227a) Thanks [@tenphi](https://github.com/tenphi)! - Fix passing breakpoints property to the Root component.

- [#463](https://github.com/cube-js/cube-ui-kit/pull/463) [`bc3acb1`](https://github.com/cube-js/cube-ui-kit/commit/bc3acb147966e8bbaf2b8b3f3325cd423a11cd9d) Thanks [@tenphi](https://github.com/tenphi)! - Change icon container inner placement to center. Suitable for icons that are smaller than default size.

- [#463](https://github.com/cube-js/cube-ui-kit/pull/463) [`bc3acb1`](https://github.com/cube-js/cube-ui-kit/commit/bc3acb147966e8bbaf2b8b3f3325cd423a11cd9d) Thanks [@tenphi](https://github.com/tenphi)! - Fix passing styles from DialogTrigger to Popver component.

## 0.35.1

### Patch Changes

- [#461](https://github.com/cube-js/cube-ui-kit/pull/461) [`820de13`](https://github.com/cube-js/cube-ui-kit/commit/820de130bbd27077b3067496e2d21602dcdfd847) Thanks [@tenphi](https://github.com/tenphi)! - Add SlashIcon.

## 0.35.0

### Minor Changes

- [#460](https://github.com/cube-js/cube-ui-kit/pull/460) [`de511ca`](https://github.com/cube-js/cube-ui-kit/commit/de511ca4e83fdd659888e8c7e058b293774ef45e) Thanks [@tenphi](https://github.com/tenphi)! - Add even more icons.

### Patch Changes

- [#460](https://github.com/cube-js/cube-ui-kit/pull/460) [`de511ca`](https://github.com/cube-js/cube-ui-kit/commit/de511ca4e83fdd659888e8c7e058b293774ef45e) Thanks [@tenphi](https://github.com/tenphi)! - Allow icons to fill all available vertical space in complex layouts.

- [#458](https://github.com/cube-js/cube-ui-kit/pull/458) [`4740e98`](https://github.com/cube-js/cube-ui-kit/commit/4740e987ab71ce20ee7d2a4a6affd15c0f117e0b) Thanks [@tenphi](https://github.com/tenphi)! - Export wrapIcon helper.

## 0.34.0

### Minor Changes

- [#456](https://github.com/cube-js/cube-ui-kit/pull/456) [`6371914`](https://github.com/cube-js/cube-ui-kit/commit/6371914e3a03f55b1ff57f1db715480cec5c6970) Thanks [@tenphi](https://github.com/tenphi)! - Add a new set icons.

## 0.33.4

### Patch Changes

- [#453](https://github.com/cube-js/cube-ui-kit/pull/453) [`cc85ee4`](https://github.com/cube-js/cube-ui-kit/commit/cc85ee4c5c1dc032526cfa178ca9b0b9b8c979b7) Thanks [@tenphi](https://github.com/tenphi)! - Use smaller horizontal paddings buttons.

- [#455](https://github.com/cube-js/cube-ui-kit/pull/455) [`d72f96c`](https://github.com/cube-js/cube-ui-kit/commit/d72f96c7086dca45499fe8b8e96f40740effb017) Thanks [@tenphi](https://github.com/tenphi)! - Set default gap inside Button layout to 6px instead of 8px.

- [#453](https://github.com/cube-js/cube-ui-kit/pull/453) [`cc85ee4`](https://github.com/cube-js/cube-ui-kit/commit/cc85ee4c5c1dc032526cfa178ca9b0b9b8c979b7) Thanks [@tenphi](https://github.com/tenphi)! - Use --icon-size property as the default size for the icon set.

## 0.33.3

### Patch Changes

- [#450](https://github.com/cube-js/cube-ui-kit/pull/450) [`70ada53`](https://github.com/cube-js/cube-ui-kit/commit/70ada5326791bf73c16f3fa137fac720eef7cde3) Thanks [@tenphi](https://github.com/tenphi)! - Support `download` attribute in Button and Link components.

- [#451](https://github.com/cube-js/cube-ui-kit/pull/451) [`889660f`](https://github.com/cube-js/cube-ui-kit/commit/889660f2cb4f084ea93d6157456a7046af46ebc0) Thanks [@tenphi](https://github.com/tenphi)! - Fix styled scrollbar styles to return background.

- [#451](https://github.com/cube-js/cube-ui-kit/pull/451) [`889660f`](https://github.com/cube-js/cube-ui-kit/commit/889660f2cb4f084ea93d6157456a7046af46ebc0) Thanks [@tenphi](https://github.com/tenphi)! - Add typings for outer style props in the Radio component.

## 0.33.2

### Patch Changes

- [#448](https://github.com/cube-js/cube-ui-kit/pull/448) [`9d60269`](https://github.com/cube-js/cube-ui-kit/commit/9d60269d6bfc33c6953eef5ad5d2e591ba7aae89) Thanks [@tenphi](https://github.com/tenphi)! - Add aria-hidden to all icons.

- [#448](https://github.com/cube-js/cube-ui-kit/pull/448) [`9d60269`](https://github.com/cube-js/cube-ui-kit/commit/9d60269d6bfc33c6953eef5ad5d2e591ba7aae89) Thanks [@tenphi](https://github.com/tenphi)! - Make all icons spans and change layout to inline-grid.

## 0.33.1

### Patch Changes

- [#445](https://github.com/cube-js/cube-ui-kit/pull/445) [`0b7f5fe`](https://github.com/cube-js/cube-ui-kit/commit/0b7f5fe6e8f6f7b5eed152223205cf54a75c948f) Thanks [@tenphi](https://github.com/tenphi)! - Fix LockIcon component.

## 0.33.0

### Minor Changes

- [#442](https://github.com/cube-js/cube-ui-kit/pull/442) [`d887177`](https://github.com/cube-js/cube-ui-kit/commit/d887177d0684fd994e92b1638ed5b7f1f3e95bae) Thanks [@tenphi](https://github.com/tenphi)! - Add icon set. Import icons like components: `CloseIcon`, `PlusIcon`, etc.

- [#443](https://github.com/cube-js/cube-ui-kit/pull/443) [`c2701c2`](https://github.com/cube-js/cube-ui-kit/commit/c2701c2e8dfc9ee073501bb99ffe100149b9f32e) Thanks [@tenphi](https://github.com/tenphi)! - Fix tip position for Tooltip component in right/left placement.

## 0.32.0

### Minor Changes

- [#440](https://github.com/cube-js/cube-ui-kit/pull/440) [`853e3e2`](https://github.com/cube-js/cube-ui-kit/commit/853e3e2692b1bd5adb158f825e4f816df1758548) Thanks [@tenphi](https://github.com/tenphi)! - Add full React 18 support. UI Kit now requires React 18 to run.

## 0.31.2

### Patch Changes

- [#437](https://github.com/cube-js/cube-ui-kit/pull/437) [`5411b86`](https://github.com/cube-js/cube-ui-kit/commit/5411b86a40139bbb68cee322ef3642a3e96486c5) Thanks [@ovr](https://github.com/ovr)! - fix(deps): Make storybook as dev dependencies

## 0.31.1

### Patch Changes

- [#435](https://github.com/cube-js/cube-ui-kit/pull/435) [`902c1f9`](https://github.com/cube-js/cube-ui-kit/commit/902c1f9fdf393fbacc851247c122ea714f674f59) Thanks [@tenphi](https://github.com/tenphi)! - Add correct type exports to the published package.

## 0.31.0

### Minor Changes

- [#432](https://github.com/cube-js/cube-ui-kit/pull/432) [`46b8354`](https://github.com/cube-js/cube-ui-kit/commit/46b8354457c24807e0920993be4ff1e445aeb86c) Thanks [@tenphi](https://github.com/tenphi)! - Add license field to the published package.json

## 0.30.1

### Patch Changes

- [#428](https://github.com/cube-js/cube-ui-kit/pull/428) [`95c56f7`](https://github.com/cube-js/cube-ui-kit/commit/95c56f7877140eef58014c12d2824d9fa0c69355) Thanks [@tenphi](https://github.com/tenphi)! - Add `isStatic` property to active static mode without animation in Placeholder and Skeleton components.

## 0.30.0

### Minor Changes

- [#426](https://github.com/cube-js/cube-ui-kit/pull/426) [`b20cb7f`](https://github.com/cube-js/cube-ui-kit/commit/b20cb7f91c07a933e524477b274a96ac144985cf) Thanks [@tenphi](https://github.com/tenphi)! - Add support for `styled-components` v6.

## 0.29.1

### Patch Changes

- [#423](https://github.com/cube-js/cube-ui-kit/pull/423) [`d40fc1f`](https://github.com/cube-js/cube-ui-kit/commit/d40fc1f290d54935382b55017d4de5cc5977cbf7) Thanks [@tenphi](https://github.com/tenphi)! - Add a compact view for the Result component

## 0.29.0

### Minor Changes

- [#421](https://github.com/cube-js/cube-ui-kit/pull/421) [`c6ce743`](https://github.com/cube-js/cube-ui-kit/commit/c6ce743fab1db7d0daeb9bd017e1338b8cdd565a) Thanks [@tenphi](https://github.com/tenphi)! - Added new DateRangeSeparatedPicker component for better UX while selecting date ranges

## 0.28.0

### Minor Changes

- [#419](https://github.com/cube-js/cube-ui-kit/pull/419) [`910a8d4`](https://github.com/cube-js/cube-ui-kit/commit/910a8d424330c38941b0a86585c13baffc1016f4) Thanks [@tenphi](https://github.com/tenphi)! - Migration to the combined `react-aria` and `react-stately` packages.

### Patch Changes

- [#413](https://github.com/cube-js/cube-ui-kit/pull/413) [`76d9fd7`](https://github.com/cube-js/cube-ui-kit/commit/76d9fd70b51efa7108456df2611d981e5a2a22b4) Thanks [@tenphi](https://github.com/tenphi)! - Fix Field label sizing.

## 0.27.2

### Patch Changes

- [#414](https://github.com/cube-js/cube-ui-kit/pull/414) [`ec4f294`](https://github.com/cube-js/cube-ui-kit/commit/ec4f294c6fa8e264f69188e2a9fdaf012db99c62) Thanks [@tenphi](https://github.com/tenphi)! - Disable text wrapping inside Menu elements.

## 0.27.1

### Patch Changes

- [#410](https://github.com/cube-js/cube-ui-kit/pull/410) [`f4c958a`](https://github.com/cube-js/cube-ui-kit/commit/f4c958a0fd625ba651d4d6bcfea933afbd95571b) Thanks [@tenphi](https://github.com/tenphi)! - Fixes border colors in the hover state for solid Radio Buttons.

## 0.27.0

### Minor Changes

- [#409](https://github.com/cube-js/cube-ui-kit/pull/409) [`9289732`](https://github.com/cube-js/cube-ui-kit/commit/928973274ee6f748b3475ab3adb29dc1d43552cf) Thanks [@tenphi](https://github.com/tenphi)! - Add support for initial value properties for fields that are linked to a form.

### Patch Changes

- [#407](https://github.com/cube-js/cube-ui-kit/pull/407) [`886e521`](https://github.com/cube-js/cube-ui-kit/commit/886e52195d8db6f8fa3fea514e6921d333770dc5) Thanks [@tenphi](https://github.com/tenphi)! - Fix "for" attribute in field labels.

- [#407](https://github.com/cube-js/cube-ui-kit/pull/407) [`886e521`](https://github.com/cube-js/cube-ui-kit/commit/886e52195d8db6f8fa3fea514e6921d333770dc5) Thanks [@tenphi](https://github.com/tenphi)! - Show warning if a field is linked to a form but default value is provided. And in case when a field is unlinked but validation rules are provided.'

## 0.26.4

### Patch Changes

- [#405](https://github.com/cube-js/cube-ui-kit/pull/405) [`9201d17`](https://github.com/cube-js/cube-ui-kit/commit/9201d17faffdfdba10783d8a6717a96fed6db68e) Thanks [@tenphi](https://github.com/tenphi)! - Return name attribute of input element in Radio component.

## 0.26.3

### Patch Changes

- [#402](https://github.com/cube-js/cube-ui-kit/pull/402) [`a9674c2`](https://github.com/cube-js/cube-ui-kit/commit/a9674c26de7f36aab137cc086d590d5bf06836a6) Thanks [@tenphi](https://github.com/tenphi)! - Add ability to customize mods for the Badge component.

## 0.26.2

### Patch Changes

- [#400](https://github.com/cube-js/cube-ui-kit/pull/400) [`fcb2b6d`](https://github.com/cube-js/cube-ui-kit/commit/fcb2b6db7fcc307b9dfac4f451f4909c21f2d5f6) Thanks [@tenphi](https://github.com/tenphi)! - Change field tooltip color to `#purple-text`.

## 0.26.1

### Patch Changes

- [#397](https://github.com/cube-js/cube-ui-kit/pull/397) [`4fb9227`](https://github.com/cube-js/cube-ui-kit/commit/4fb9227634f74a03898d5ddc62e8a11eb00cb9e6) Thanks [@tenphi](https://github.com/tenphi)! - Improve focus ring behaviour on DatePicker and DateRangePicker.

- [#399](https://github.com/cube-js/cube-ui-kit/pull/399) [`67b8af3`](https://github.com/cube-js/cube-ui-kit/commit/67b8af384a8a4b0c4272fff9dcdc8977b4b868c8) Thanks [@tenphi](https://github.com/tenphi)! - Increase `zIndex` style for Modals.

## 0.26.0

### Minor Changes

- [#395](https://github.com/cube-js/cube-ui-kit/pull/395) [`e6c5f09`](https://github.com/cube-js/cube-ui-kit/commit/e6c5f0944aee83b471aa8106c714da04a22b0afb) Thanks [@tenphi](https://github.com/tenphi)! - Use standard date format for all date inputs.

## 0.25.0

### Minor Changes

- [#393](https://github.com/cube-js/cube-ui-kit/pull/393) [`bff7e10`](https://github.com/cube-js/cube-ui-kit/commit/bff7e10ad2d2076c9d4dd15019a8b27387271365) Thanks [@tenphi](https://github.com/tenphi)! - Add solid type of radio button group.

### Patch Changes

- [#393](https://github.com/cube-js/cube-ui-kit/pull/393) [`bff7e10`](https://github.com/cube-js/cube-ui-kit/commit/bff7e10ad2d2076c9d4dd15019a8b27387271365) Thanks [@tenphi](https://github.com/tenphi)! - Share mods between Radio wrapper and the input elements. So now you can change styles of wrapper depending on checked state

## 0.24.4

### Patch Changes

- [#389](https://github.com/cube-js/cube-ui-kit/pull/389) [`b60f790`](https://github.com/cube-js/cube-ui-kit/commit/b60f790a0e4590ddc22a6afda4c6382fea426b7e) Thanks [@tenphi](https://github.com/tenphi)! - Move Vite and some storybook addons to dev dependencies.

- [#390](https://github.com/cube-js/cube-ui-kit/pull/390) [`e0c0fc1`](https://github.com/cube-js/cube-ui-kit/commit/e0c0fc190b3509b21c4002e4d92ca4f0aee677e0) Thanks [@tenphi](https://github.com/tenphi)! - Do not wrap text inside Radio.Group

## 0.24.3

### Patch Changes

- [#387](https://github.com/cube-js/cube-ui-kit/pull/387) [`446801f`](https://github.com/cube-js/cube-ui-kit/commit/446801f9be024b61f0c31709d5d4874b855a59b4) Thanks [@tenphi](https://github.com/tenphi)! - Fix `kbd` tag text color style.

## 0.24.2

### Patch Changes

- [#385](https://github.com/cube-js/cube-ui-kit/pull/385) [`b85b0b2`](https://github.com/cube-js/cube-ui-kit/commit/b85b0b260c035dddca39cade68e8875e65095336) Thanks [@tenphi](https://github.com/tenphi)! - Fix styles for the CopyPasteBlock component.

## 0.24.1

### Patch Changes

- [#382](https://github.com/cube-js/cube-ui-kit/pull/382) [`eec5e0e`](https://github.com/cube-js/cube-ui-kit/commit/eec5e0e534f195ec8a3fb47775d1af0bcd8f2aeb) Thanks [@tenphi](https://github.com/tenphi)! - Add `size` property and position style properties for the CopyPasteBlock component.

## 0.24.0

### Minor Changes

- [#380](https://github.com/cube-js/cube-ui-kit/pull/380) [`ca81a3a`](https://github.com/cube-js/cube-ui-kit/commit/ca81a3af4f91e53abd07dfcb133169d5c095c083) Thanks [@tenphi](https://github.com/tenphi)! - Add CopyPasteBlock component

## 0.23.2

### Patch Changes

- [#377](https://github.com/cube-js/cube-ui-kit/pull/377) [`ad00f76`](https://github.com/cube-js/cube-ui-kit/commit/ad00f762d8f3d8a5270afbfd815a3d0518c80b68) Thanks [@tenphi](https://github.com/tenphi)! - Remove label duplicates passed via the `children` property from Checkbox and Switch components.

## 0.23.1

### Patch Changes

- [#375](https://github.com/cube-js/cube-ui-kit/pull/375) [`28ca840`](https://github.com/cube-js/cube-ui-kit/commit/28ca8401c31396f8a08e3ae4cdb95ccf6ac91dba) Thanks [@tenphi](https://github.com/tenphi)! - Fix popover position of DatePicker and DateRangePicker

## 0.23.0

### Minor Changes

- [#373](https://github.com/cube-js/cube-ui-kit/pull/373) [`a204af6`](https://github.com/cube-js/cube-ui-kit/commit/a204af648b411b79a151e69f255045918b968ffc) Thanks [@tenphi](https://github.com/tenphi)! - Add date & time inputs: DateInput, TimeInput, DatePicker, DateRangePicker.
  Change default transition time from 120ms to 80ms.

## 0.22.8

### Patch Changes

- [#371](https://github.com/cube-js/cube-ui-kit/pull/371) [`2b2e45d`](https://github.com/cube-js/cube-ui-kit/commit/2b2e45d1d1e6b1b1e777b67050fa61dd644591af) Thanks [@tenphi](https://github.com/tenphi)! - Bundle styles that disable overflow behavior.

## 0.22.7

### Patch Changes

- [#369](https://github.com/cube-js/cube-ui-kit/pull/369) [`3d702c9`](https://github.com/cube-js/cube-ui-kit/commit/3d702c9d58b66e9871d129270e49bb278b46c64c) Thanks [@tenphi](https://github.com/tenphi)! - Fix DialogTrigger's `type` prop typing.

## 0.22.6

### Patch Changes

- [#367](https://github.com/cube-js/cube-ui-kit/pull/367) [`611336d`](https://github.com/cube-js/cube-ui-kit/commit/611336d07acb5ad1dd436b9384135f119e40b30c) Thanks [@tenphi](https://github.com/tenphi)! - Allow scrolling inside the Menu component.

## 0.22.5

### Patch Changes

- [#359](https://github.com/cube-js/cube-ui-kit/pull/359) [`2a07328`](https://github.com/cube-js/cube-ui-kit/commit/2a0732876c2352831acdd52f8f5f7097ff6f1244) Thanks [@tenphi](https://github.com/tenphi)! - Fix the `inputRef` prop in the NumberInput component.

- [#361](https://github.com/cube-js/cube-ui-kit/pull/361) [`3759837`](https://github.com/cube-js/cube-ui-kit/commit/3759837dd49283a285aa87ee58d31e3dc477fb21) Thanks [@tenphi](https://github.com/tenphi)! - Remove transform in the base state for all modal components. That fixes `fixed` positioning inside.

## 0.22.4

### Patch Changes

- [#357](https://github.com/cube-js/cube-ui-kit/pull/357) [`4f5f4d6`](https://github.com/cube-js/cube-ui-kit/commit/4f5f4d660fa2955b19f1333932caeff5e13dd3c4) Thanks [@tenphi](https://github.com/tenphi)! - Fix suffix support in NumberInput.

## 0.22.3

### Patch Changes

- [#355](https://github.com/cube-js/cube-ui-kit/pull/355) [`20387c7`](https://github.com/cube-js/cube-ui-kit/commit/20387c752f36c1923b6dac806160ffd055ecc696) Thanks [@tenphi](https://github.com/tenphi)! - Avoid creating form fields with empty names.

## 0.22.2

### Patch Changes

- [#352](https://github.com/cube-js/cube-ui-kit/pull/352) [`f302128`](https://github.com/cube-js/cube-ui-kit/commit/f3021284abc7b2c7e3d5a0523737adf4c19a96bf) Thanks [@tenphi](https://github.com/tenphi)! - Add element attribute for loading icon in the Button component to fix styling.

## 0.22.1

### Patch Changes

- [#350](https://github.com/cube-js/cube-ui-kit/pull/350) [`53ea3fe`](https://github.com/cube-js/cube-ui-kit/commit/53ea3feddd0afc5ead0b14c5847dcf2daa594a8d) Thanks [@tenphi](https://github.com/tenphi)! - Add `showValid` prop to Form and Field component. If `true` the field shows its valid status.

- [#350](https://github.com/cube-js/cube-ui-kit/pull/350) [`53ea3fe`](https://github.com/cube-js/cube-ui-kit/commit/53ea3feddd0afc5ead0b14c5847dcf2daa594a8d) Thanks [@tenphi](https://github.com/tenphi)! - Optimize forms to avoid unnecessary field validations.

## 0.22.0

### Minor Changes

- [#347](https://github.com/cube-js/cube-ui-kit/pull/347) [`34410df`](https://github.com/cube-js/cube-ui-kit/commit/34410dfe1771d1285a8a0a4dd1f9b3ef170ded1a) Thanks [@tenphi](https://github.com/tenphi)! - Fix support of field props on input elements.

- [#348](https://github.com/cube-js/cube-ui-kit/pull/348) [`7da9b7b`](https://github.com/cube-js/cube-ui-kit/commit/7da9b7ba7931240e046e38af40c9a1c2bb1cd9d6) Thanks [@tenphi](https://github.com/tenphi)! - Add support for debounce in async validation via `validationDelay` property.

## 0.21.0

### Minor Changes

- [#344](https://github.com/cube-js/cube-ui-kit/pull/344) [`2ea241e`](https://github.com/cube-js/cube-ui-kit/commit/2ea241e2a902c858b3bbcab00c609458123d3622) Thanks [@tenphi](https://github.com/tenphi)! - Update Storybook to version 7

## 0.20.8

### Patch Changes

- [#340](https://github.com/cube-js/cube-ui-kit/pull/340) [`2cf93ce`](https://github.com/cube-js/cube-ui-kit/commit/2cf93ce0db9b3c6d95e33ef6a1cd383f62f9747d) Thanks [@tenphi](https://github.com/tenphi)! - Improve styles in PrismCode component.

- [#341](https://github.com/cube-js/cube-ui-kit/pull/341) [`24a6ce9`](https://github.com/cube-js/cube-ui-kit/commit/24a6ce9e2ecbd28bd5f6dfabefba287174174f89) Thanks [@tenphi](https://github.com/tenphi)! - Add styling properties for the Menu component: `itemStyles`, `sectionStyles` and `sectionHeadingStyles`.

## 0.20.7

### Patch Changes

- [#338](https://github.com/cube-js/cube-ui-kit/pull/338) [`ba4a73f`](https://github.com/cube-js/cube-ui-kit/commit/ba4a73fbde7d7556e211793289851a6b1b9eeba1) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Fixed missing data-\* attribiutes on `<Combobox />` component

## 0.20.6

### Patch Changes

- [#337](https://github.com/cube-js/cube-ui-kit/pull/337) [`62280c4`](https://github.com/cube-js/cube-ui-kit/commit/62280c4c84bfb6c9819662ba01056b162aaf8e22) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Fixed false positive a11y warnings in Button component

- [#333](https://github.com/cube-js/cube-ui-kit/pull/333) [`79b72a1`](https://github.com/cube-js/cube-ui-kit/commit/79b72a199983b73d626ef15a2c189bd6551fe5be) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Fix regression when Field's childen might be nullish

- [#335](https://github.com/cube-js/cube-ui-kit/pull/335) [`8e2c86a`](https://github.com/cube-js/cube-ui-kit/commit/8e2c86ab7d9ae231e229a8806c533c14011da0f4) Thanks [@tenphi](https://github.com/tenphi)! - Fix paddings for the Badge component.

- [#336](https://github.com/cube-js/cube-ui-kit/pull/336) [`a6ce43d`](https://github.com/cube-js/cube-ui-kit/commit/a6ce43de18707a13b4339483b0627348eed3b6dc) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Fix types of Combobox

- [#336](https://github.com/cube-js/cube-ui-kit/pull/336) [`a6ce43d`](https://github.com/cube-js/cube-ui-kit/commit/a6ce43de18707a13b4339483b0627348eed3b6dc) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Fix filtering in Combobox

## 0.20.5

### Patch Changes

- [#331](https://github.com/cube-js/cube-ui-kit/pull/331) [`9b06ba7`](https://github.com/cube-js/cube-ui-kit/commit/9b06ba7400f8cbfbc145357d647c723380c42109) Thanks [@tenphi](https://github.com/tenphi)! - Update CloudLogo to support dark schema in Safari

## 0.20.4

### Patch Changes

- [#327](https://github.com/cube-js/cube-ui-kit/pull/327) [`ab9564d`](https://github.com/cube-js/cube-ui-kit/commit/ab9564d8e378df1d355746a4478aed797b7c3bc9) Thanks [@tenphi](https://github.com/tenphi)! - Add dark schema support for CloudLogo.

## 0.20.3

### Patch Changes

- [#325](https://github.com/cube-js/cube-ui-kit/pull/325) [`01ca4c4`](https://github.com/cube-js/cube-ui-kit/commit/01ca4c48506cd5d17d18839c151db40753768d1a) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Fix rerenders of window resize

## 0.20.2

### Patch Changes

- [#323](https://github.com/cube-js/cube-ui-kit/pull/323) [`40b4401`](https://github.com/cube-js/cube-ui-kit/commit/40b4401472fbb074306c1cfd168eeaf40afa9370) Thanks [@tenphi](https://github.com/tenphi)! - Fix aria-label passing in CopySnippet component

## 0.20.1

### Patch Changes

- [#321](https://github.com/cube-js/cube-ui-kit/pull/321) [`c8784ab`](https://github.com/cube-js/cube-ui-kit/commit/c8784ab98e5b1816d6bdc3f861d22044af9f7f5e) Thanks [@tenphi](https://github.com/tenphi)! - Show the Clear Button in the SearchInput component even if the `suffix` prop provided.

- [#321](https://github.com/cube-js/cube-ui-kit/pull/321) [`c8784ab`](https://github.com/cube-js/cube-ui-kit/commit/c8784ab98e5b1816d6bdc3f861d22044af9f7f5e) Thanks [@tenphi](https://github.com/tenphi)! - Add the `hideText` property to hide parts of `CodeSnippet` text.
  Add the `actions` property and `CodeSnippet.Button` component to allow adding new actions to the `CodeSnippet` compoonent.

## 0.20.0

### Minor Changes

- [#317](https://github.com/cube-js/cube-ui-kit/pull/317) [`5487b12`](https://github.com/cube-js/cube-ui-kit/commit/5487b12ddcca823a5efc5954244720e1687bc1bf) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - [CUK-5](https://cubedevinc.atlassian.net/browse/CC-1485) Migrate all form components on new `useFieldProps` hook

### Patch Changes

- [#319](https://github.com/cube-js/cube-ui-kit/pull/319) [`a53cedf`](https://github.com/cube-js/cube-ui-kit/commit/a53cedf8ffdc283bc0d280a82689835f210c6c4d) Thanks [@tenphi](https://github.com/tenphi)! - Show the Clear Button in the SearchInput component even if the `suffix` prop provided.

- [#318](https://github.com/cube-js/cube-ui-kit/pull/318) [`e3afdbe`](https://github.com/cube-js/cube-ui-kit/commit/e3afdbe2e872db4f03160ff4d25d28bdeaaf8900) Thanks [@tenphi](https://github.com/tenphi)! - Draw range connection link for RangeSlider component.

## 0.19.0

### Minor Changes

- [#267](https://github.com/cube-js/cube-ui-kit/pull/267) [`86a2f11`](https://github.com/cube-js/cube-ui-kit/commit/86a2f118e09e0a37cdfe3ea2dd7a27ac780138f3) Thanks [@tenphi](https://github.com/tenphi)! - Change letter spacing in typography presets. Remove `h5s`, `h5m`, `t3s` and `t4m` presets for good.

### Patch Changes

- [#314](https://github.com/cube-js/cube-ui-kit/pull/314) [`c59fa27`](https://github.com/cube-js/cube-ui-kit/commit/c59fa27911dfbbb058842dc2f3ba2a2af8e0f97b) Thanks [@tenphi](https://github.com/tenphi)! - Fix danger primary text color for Button.

- [#316](https://github.com/cube-js/cube-ui-kit/pull/316) [`c09a431`](https://github.com/cube-js/cube-ui-kit/commit/c09a4317a0330558c74b59fedec0dd8a06b1af5c) Thanks [@tenphi](https://github.com/tenphi)! - Add the small size to the Switch component.

## 0.18.2

### Patch Changes

- [#311](https://github.com/cube-js/cube-ui-kit/pull/311) [`3cf56c8`](https://github.com/cube-js/cube-ui-kit/commit/3cf56c86584cf4435f5d98304791055d4edda9c1) Thanks [@tenphi](https://github.com/tenphi)! - Limit the size of the Field items to avoid overflow in the real layouts.

## 0.18.1

### Patch Changes

- [#308](https://github.com/cube-js/cube-ui-kit/pull/308) [`d044698`](https://github.com/cube-js/cube-ui-kit/commit/d044698a9b8d303b409fad9df4c0493458c38e7d) Thanks [@tenphi](https://github.com/tenphi)! - Fix TrackingProvider api to pass element instead of ref.

## 0.18.0

### Minor Changes

- [#305](https://github.com/cube-js/cube-ui-kit/pull/305) [`89c18da`](https://github.com/cube-js/cube-ui-kit/commit/89c18da9c457e5ed4d19a94d73e40f71ceb4bf20) Thanks [@tenphi](https://github.com/tenphi)! - Remove legacy `styled` and `StyleProvider`. Add `TrackingProvider` for analytics purposes.

### Patch Changes

- [#304](https://github.com/cube-js/cube-ui-kit/pull/304) [`c663fd1`](https://github.com/cube-js/cube-ui-kit/commit/c663fd1c0e0d8cd1e53f94f9ee2a4a2c02b0cf36) Thanks [@dangreen](https://github.com/dangreen)! - upgrade production dependencies

## 0.17.0

### Minor Changes

- [#300](https://github.com/cube-js/cube-ui-kit/pull/300) [`c631c5b`](https://github.com/cube-js/cube-ui-kit/commit/c631c5b5070739fa592c22a84dd90758d2cb175c) Thanks [@tenphi](https://github.com/tenphi)! - Variants API, camelCase support for mods, nested mods support.

### Patch Changes

- [#296](https://github.com/cube-js/cube-ui-kit/pull/296) [`3e23428`](https://github.com/cube-js/cube-ui-kit/commit/3e234289aa707ea8dcaac28e08a938cd71e26005) Thanks [@dangreen](https://github.com/dangreen)! - @react-stately/selection added as a direct dependency

## 0.16.4

### Patch Changes

- [#297](https://github.com/cube-js/cube-ui-kit/pull/297) [`67eafd9`](https://github.com/cube-js/cube-ui-kit/commit/67eafd918d50d847d9c789dec9453b7face78b19) Thanks [@tenphi](https://github.com/tenphi)! - Merge passed `mods` with the default one for all components instead of replacing it.

- [#294](https://github.com/cube-js/cube-ui-kit/pull/294) [`e22815b`](https://github.com/cube-js/cube-ui-kit/commit/e22815b3623f115309ce526cfa67a60bc3e7e3bd) Thanks [@tenphi](https://github.com/tenphi)! - Fix bug when null `value` prop is passing to SearchInput component but the value remains the same.

## 0.16.3

### Patch Changes

- [#292](https://github.com/cube-js/cube-ui-kit/pull/292) [`842836f`](https://github.com/cube-js/cube-ui-kit/commit/842836faf77af9e966235bed6e731527f02d5436) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Added new prop in `<DialogTrigger />` - `shouldCloseOnInteractOutside`, which gives you a chance to filter out interaction with elements that should not dismiss the overlay.

## 0.16.2

### Patch Changes

- [#290](https://github.com/cube-js/cube-ui-kit/pull/290) [`79adb32`](https://github.com/cube-js/cube-ui-kit/commit/79adb32ae90b6e65bdd1815c2eb5b679cb9abcc2) Thanks [@tenphi](https://github.com/tenphi)! - Add an `inputStyles` prop to the `CheckboxGroup` component to customize styles of a checkbox group itself.
  Improve Tasty caching.

## 0.16.1

### Patch Changes

- [#274](https://github.com/cube-js/cube-ui-kit/pull/274) [`43b7913`](https://github.com/cube-js/cube-ui-kit/commit/43b791387f1797d3a9ec7622a63d60e8248bb3d0) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - added ability to specify the way how we'd like to hide a dialog: by unmounting or by hiding in css

## 0.16.0

### Minor Changes

- [#287](https://github.com/cube-js/cube-ui-kit/pull/287) [`15d83f0`](https://github.com/cube-js/cube-ui-kit/commit/15d83f0394deddaa1e2226582bde627d5943726e) Thanks [@tenphi](https://github.com/tenphi)! - Change RangeSlider API to accept only array with two numbers as a value.

## 0.15.0

### Minor Changes

- [#285](https://github.com/cube-js/cube-ui-kit/pull/285) [`01a08ac`](https://github.com/cube-js/cube-ui-kit/commit/01a08acdd83678a2072200847ccafb7da028c0db) Thanks [@tenphi](https://github.com/tenphi)! - Full rework of Slider component. Split it into two separate components: Slider and RangeSlider. Add `gradation` property. Fix styling and accessibility issues.

## 0.14.16

### Patch Changes

- [#283](https://github.com/cube-js/cube-ui-kit/pull/283) [`f07722e`](https://github.com/cube-js/cube-ui-kit/commit/f07722e11a3b61edf16a7ec67d23ba39abccee4f) Thanks [@tenphi](https://github.com/tenphi)! - Fix label positioning for side layout in Form.
  Fix RangeSlider's usage inside forms with `labelPosition="side"`.

## 0.14.15

### Patch Changes

- [#281](https://github.com/cube-js/cube-ui-kit/pull/281) [`a30cf7d`](https://github.com/cube-js/cube-ui-kit/commit/a30cf7d8966a52a5a5c90af4875de6bd9eae1a00) Thanks [@tenphi](https://github.com/tenphi)! - Checkbox now has an abilility to have both a label and a text value inside forms.

## 0.14.14

### Patch Changes

- [#279](https://github.com/cube-js/cube-ui-kit/pull/279) [`14120c8`](https://github.com/cube-js/cube-ui-kit/commit/14120c8d6e651db1d79c22214952d7aa9befdc41) Thanks [@tenphi](https://github.com/tenphi)! - The `border` style now explicitly sets zero-width border for all border that are not mentioned by modifiers. So that it always overrides default values.

## 0.14.13

### Patch Changes

- [#277](https://github.com/cube-js/cube-ui-kit/pull/277) [`86061ce`](https://github.com/cube-js/cube-ui-kit/commit/86061cea6aa42c852d46013ad168b1eda9f72345) Thanks [@tenphi](https://github.com/tenphi)! - Fix NumberInput default width

- [#277](https://github.com/cube-js/cube-ui-kit/pull/277) [`86061ce`](https://github.com/cube-js/cube-ui-kit/commit/86061cea6aa42c852d46013ad168b1eda9f72345) Thanks [@tenphi](https://github.com/tenphi)! - The `border` style now explicitly sets zero-width border for all border that are not mentioned by modifiers. So that it always overrides default values.

## 0.14.12

### Patch Changes

- [#271](https://github.com/cube-js/cube-ui-kit/pull/271) [`90cc2f8`](https://github.com/cube-js/cube-ui-kit/commit/90cc2f876233c3341206536b7f27f78b831e4e92) Thanks [@tenphi](https://github.com/tenphi)! - Add new `special` theme for `Button` and `Select` components.
  Allow single input layout for `RangeSlider` component.
  Add `ellipsis` property to `Select` component to allow text overflow of selected value.

## 0.14.11

### Patch Changes

- [#269](https://github.com/cube-js/cube-ui-kit/pull/269) [`a339fa6`](https://github.com/cube-js/cube-ui-kit/commit/a339fa634c7e68b7e59fa6d5483c5b787d722293) Thanks [@tenphi](https://github.com/tenphi)! - Add support for `icon-size` property in preset style.

- [#273](https://github.com/cube-js/cube-ui-kit/pull/273) [`32d062a`](https://github.com/cube-js/cube-ui-kit/commit/32d062a84d2410259911323b90bda998bdbe1bb8) Thanks [@tenphi](https://github.com/tenphi)! - Add optional ellipsis support for the `Title` component. Make it consistent with the `Text` component.

## 0.14.10

### Patch Changes

- [#265](https://github.com/cube-js/cube-ui-kit/pull/265) [`e96fc55`](https://github.com/cube-js/cube-ui-kit/commit/e96fc55c16d2061039b403905cc7bc26b9419988) Thanks [@tenphi](https://github.com/tenphi)! - Increase the specificity of generated styles.

- [#266](https://github.com/cube-js/cube-ui-kit/pull/266) [`abb4db7`](https://github.com/cube-js/cube-ui-kit/commit/abb4db7fd26dca35609a489548d1d0c9bfb04c97) Thanks [@tenphi](https://github.com/tenphi)! - Change preset style of the Select component and its options to `t3` to match TextInput.

## 0.14.9

### Patch Changes

- [#263](https://github.com/cube-js/cube-ui-kit/pull/263) [`1a57278`](https://github.com/cube-js/cube-ui-kit/commit/1a5727834ade61ba2b837f409d5bce789b117ea3) Thanks [@tenphi](https://github.com/tenphi)! - Apply the correct preset style to all action components.

## 0.14.8

### Patch Changes

- [#260](https://github.com/cube-js/cube-ui-kit/pull/260) [`deee752`](https://github.com/cube-js/cube-ui-kit/commit/deee7526cba3a3f6925a5f3a2a15cbf8be148c8f) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Added new color token: "Warning"

## 0.14.7

### Patch Changes

- [#257](https://github.com/cube-js/cube-ui-kit/pull/257) [`cd3d251`](https://github.com/cube-js/cube-ui-kit/commit/cd3d2512c21b9a3e064edcd09825b1ca37e8645e) Thanks [@tenphi](https://github.com/tenphi)! - Fix font presets on action elements.

## 0.14.6

### Patch Changes

- [#255](https://github.com/cube-js/cube-ui-kit/pull/255) [`30d52f9`](https://github.com/cube-js/cube-ui-kit/commit/30d52f97fde22374df285b00f1febec93b842ed6) Thanks [@tenphi](https://github.com/tenphi)! - Reduce the distance between radio buttons inside Radio.Group

## 0.14.5

### Patch Changes

- [#253](https://github.com/cube-js/cube-ui-kit/pull/253) [`4aba492`](https://github.com/cube-js/cube-ui-kit/commit/4aba49270a26808e4fa2173ed192571253606cf1) Thanks [@tenphi](https://github.com/tenphi)! - Fix styles for disabled option in Select & ComboBox components.

- [#252](https://github.com/cube-js/cube-ui-kit/pull/252) [`fe6526d`](https://github.com/cube-js/cube-ui-kit/commit/fe6526d3cec03a1ab40cc240339e6e6eadf75f3d) Thanks [@tenphi](https://github.com/tenphi)! - SubmitError is removed when any value in the form is changed.

## 0.14.4

### Patch Changes

- [#249](https://github.com/cube-js/cube-ui-kit/pull/249) [`da3bfe8`](https://github.com/cube-js/cube-ui-kit/commit/da3bfe8a07761efadef5ff9c2cfe8185c302eccb) Thanks [@tenphi](https://github.com/tenphi)! - Fixes wrapper prop support on Menu Item.
  Fixes styles of Tooltip's Tip to better match the geometry of a tooltip.

- [#247](https://github.com/cube-js/cube-ui-kit/pull/247) [`c001216`](https://github.com/cube-js/cube-ui-kit/commit/c001216dd674b3a3e3cc66961a26c34667b1e903) Thanks [@tenphi](https://github.com/tenphi)! - Improve performance of style caching for raw tasty components.

## 0.14.3

### Patch Changes

- [#245](https://github.com/cube-js/cube-ui-kit/pull/245) [`bd9d88f`](https://github.com/cube-js/cube-ui-kit/commit/bd9d88f0b52ba3e1ed09aa0208a3cb5ea14fb303) Thanks [@tenphi](https://github.com/tenphi)! - Fix incorrect custom property binding in Menu component.

- [#243](https://github.com/cube-js/cube-ui-kit/pull/243) [`27b8198`](https://github.com/cube-js/cube-ui-kit/commit/27b8198db2c9a549b537a857964dca9fd590e82a) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - [CC-1616](https://cubedevinc.atlassian.net/browse/CC-1635) Recalculate position of a drodown on filter change

## 0.14.2

### Patch Changes

- [#240](https://github.com/cube-js/cube-ui-kit/pull/240) [`d2369ba`](https://github.com/cube-js/cube-ui-kit/commit/d2369baae76de2abecfc865a91e2cac8d06d4d05) Thanks [@tenphi](https://github.com/tenphi)! - Add text security support in the TextArea component for Firefox

## 0.14.1

### Patch Changes

- [#239](https://github.com/cube-js/cube-ui-kit/pull/239) [`8a31e19`](https://github.com/cube-js/cube-ui-kit/commit/8a31e1970eaed1a4afd77360b8d9e2ed85934be6) Thanks [@tenphi](https://github.com/tenphi)! - Fix `inherit` token values, so they mean what is meant.

- [#237](https://github.com/cube-js/cube-ui-kit/pull/237) [`c079e38`](https://github.com/cube-js/cube-ui-kit/commit/c079e38fa9cac4e89554ae7d440f175106d4286c) Thanks [@tenphi](https://github.com/tenphi)! - Add ellipsis for long filenames in FileInput and prevent wrapping.

- [#233](https://github.com/cube-js/cube-ui-kit/pull/233) [`4578e97`](https://github.com/cube-js/cube-ui-kit/commit/4578e97b3ec5790b88850b5310b67a8fa983411e) Thanks [@tenphi](https://github.com/tenphi)! - [BUMP] Upgrade tiny-invariant from 1.2.0 to 1.3.1

## 0.14.0

### Minor Changes

- [#212](https://github.com/cube-js/cube-ui-kit/pull/212) [`66cece1`](https://github.com/cube-js/cube-ui-kit/commit/66cece1f6156a87f8fe16bc35a04dec54c2c2761) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Bump react-aria and react-stately to their latest versions

### Patch Changes

- [#230](https://github.com/cube-js/cube-ui-kit/pull/230) [`9578486`](https://github.com/cube-js/cube-ui-kit/commit/9578486f497e207bce25da4cffc84307bfb91a13) Thanks [@tenphi](https://github.com/tenphi)! - The Form component set `submitError` no more on failed validation.
  `SubmitError` component now handles non-valid errors as `Internal error`.

## 0.13.6

### Patch Changes

- [#227](https://github.com/cube-js/cube-ui-kit/pull/227) [`19c1adf`](https://github.com/cube-js/cube-ui-kit/commit/19c1adf7b5142dca8bb81def3be1e90e378b3199) Thanks [@tenphi](https://github.com/tenphi)! - Add `SubmitError` component to display error that throws onSubmit callback.
  Allow to manually visualize a submit error.

## 0.13.5

### Patch Changes

- [#224](https://github.com/cube-js/cube-ui-kit/pull/224) [`6f58989`](https://github.com/cube-js/cube-ui-kit/commit/6f58989b15fb24c0d105d3c24f909f356b925e55) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - [CC-1327](https://cubedevinc.atlassian.net/browse/CC-1327): Fixed bug when `onDismiss` doesn't trigger on `ESC` press within `AlertDialog`

- [#221](https://github.com/cube-js/cube-ui-kit/pull/221) [`2721552`](https://github.com/cube-js/cube-ui-kit/commit/2721552429f06e89d05c865c391f629f81da8763) Thanks [@nikolaykost](https://github.com/nikolaykost)! - Add `RangeSlider` component

  ```jsx
  <RangeSlider defaultValue={[10, 40]} minValue={0} maxValue={100} step={2} />
  ```

- [#226](https://github.com/cube-js/cube-ui-kit/pull/226) [`7d9b2d0`](https://github.com/cube-js/cube-ui-kit/commit/7d9b2d0c814371c8e0805fdde3b63f7c7c8a128f) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - [CC-1364](https://cubedevinc.atlassian.net/browse/CC-1364) - fixed bug when useNotificationObserver calls callback with already removed notification

## 0.13.4

### Patch Changes

- [#222](https://github.com/cube-js/cube-ui-kit/pull/222) [`b3057c9`](https://github.com/cube-js/cube-ui-kit/commit/b3057c953c5947ed21c327acaca0dca67163f9e8) Thanks [@tenphi](https://github.com/tenphi)! - Fix for the small size of the NumberInput.

## 0.13.3

### Patch Changes

- [#219](https://github.com/cube-js/cube-ui-kit/pull/219) [`d178c72`](https://github.com/cube-js/cube-ui-kit/commit/d178c72abf4d890c9bfbc644961a6aa5bfb2a143) Thanks [@tenphi](https://github.com/tenphi)! - Fix overlapping of LegacyTabs' fades with dialogs.

## 0.13.2

### Patch Changes

- [#218](https://github.com/cube-js/cube-ui-kit/pull/218) [`121e4a0`](https://github.com/cube-js/cube-ui-kit/commit/121e4a0ebdf4ed64720cbc89ce61be8eb2fd3f8d) Thanks [@tenphi](https://github.com/tenphi)! - Set default bold font weight to 700.

- [#217](https://github.com/cube-js/cube-ui-kit/pull/217) [`91092dd`](https://github.com/cube-js/cube-ui-kit/commit/91092dd81c80ab25242cd558214033dcdb7629d3) Thanks [@tenphi](https://github.com/tenphi)! - Fix the bug that didn't allow to type into a ComboBox to the initial value inside a Form.

- [#215](https://github.com/cube-js/cube-ui-kit/pull/215) [`f5b707e`](https://github.com/cube-js/cube-ui-kit/commit/f5b707ebf3b26b9b8f37b5032b0417afb2c0f801) Thanks [@tenphi](https://github.com/tenphi)! - Fix SSR support

## 0.13.1

### Patch Changes

- [#213](https://github.com/cube-js/cube-ui-kit/pull/213) [`04852be`](https://github.com/cube-js/cube-ui-kit/commit/04852be0b17cb2d7ecab80c530128ec957e5cf3e) Thanks [@tenphi](https://github.com/tenphi)! - Fix that allows notifications to be dismissed correctly when they are off the display limit.

## 0.13.0

### Minor Changes

- [#207](https://github.com/cube-js/cube-ui-kit/pull/207) [`fa16cd6`](https://github.com/cube-js/cube-ui-kit/commit/fa16cd6f74190b238583312aec6343a9258bb9b4) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Redesigned close button in `<Notification />` component.

  Added ability to dismiss a notification in `<NotificationList />` component.

  ```typescript jsx
  import { NotificationsList } from '@cube-dev/ui-kit';

  <NotificationList onDismiss={() => console.log('dismissed')}>
    <NotificationsList.Item
      header="Notification title"
      description="Notification description"
    />
  </NotificationList>;
  ```

  Now notifications generates more uniq ids by default.

### Patch Changes

- [#206](https://github.com/cube-js/cube-ui-kit/pull/206) [`11f14c3`](https://github.com/cube-js/cube-ui-kit/commit/11f14c3b8c65c39a91dd6dac6d094a7bd9bfe549) Thanks [@nikolaykost](https://github.com/nikolaykost)! - Added support of keyboard navigation inside Menu component

- [#211](https://github.com/cube-js/cube-ui-kit/pull/211) [`e74374d`](https://github.com/cube-js/cube-ui-kit/commit/e74374d2e9b9bd8b52a0e80ef561815f08d185c3) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Do not render more than 5 notificaitons at the same time

## 0.12.7

### Patch Changes

- [#203](https://github.com/cube-js/cube-ui-kit/pull/203) [`f50b93a`](https://github.com/cube-js/cube-ui-kit/commit/f50b93aa6651f2feca7762345a3c4d54fe3d8ae4) Thanks [@tenphi](https://github.com/tenphi)! - On form submission the `isSubmitting` flag now set to true before the start of the validation.

- [#202](https://github.com/cube-js/cube-ui-kit/pull/202) [`8e6767a`](https://github.com/cube-js/cube-ui-kit/commit/8e6767acc57670e0b7c3e47bcb4f0090cbb1e322) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Improve typings of `onSubmit` and `onValuesChange` callbacks in `<Form />` component. Now they properly match with `FormInstance` and `useForm`.

## 0.12.6

### Patch Changes

- [#200](https://github.com/cube-js/cube-ui-kit/pull/200) [`6b7448a`](https://github.com/cube-js/cube-ui-kit/commit/6b7448a65e8112df2c0b079dbfaae9802922d065) Thanks [@tenphi](https://github.com/tenphi)! - Form is no longer validated on field removal (bugfix)

- [#200](https://github.com/cube-js/cube-ui-kit/pull/200) [`6b7448a`](https://github.com/cube-js/cube-ui-kit/commit/6b7448a65e8112df2c0b079dbfaae9802922d065) Thanks [@tenphi](https://github.com/tenphi)! - Validation rules in Form now allows to return complex markup in error messages.

## 0.12.5

### Patch Changes

- [#198](https://github.com/cube-js/cube-ui-kit/pull/198) [`dec5c65`](https://github.com/cube-js/cube-ui-kit/commit/dec5c65a121a06391d0757b7aee1a43cd17342c6) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Fixed input width in `<Combobox />` and `<Select />` components

## 0.12.4

### Patch Changes

- [#181](https://github.com/cube-js/cube-ui-kit/pull/181) [`1f6220e`](https://github.com/cube-js/cube-ui-kit/commit/1f6220eeb7fc9c28f83f02eb113e92b8542fec89) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Improve display names across all components

- [#195](https://github.com/cube-js/cube-ui-kit/pull/195) [`ee8ab23`](https://github.com/cube-js/cube-ui-kit/commit/ee8ab238ac9d0ca6ed2b35c816cbf155c6eefcf8) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Reduced gap between `label` and `labelSuffix` in `<Field />`

## 0.12.3

### Patch Changes

- [#182](https://github.com/cube-js/cube-ui-kit/pull/182) [`6db0491`](https://github.com/cube-js/cube-ui-kit/commit/6db04916412cbf0150b0cc730451fd7c595571a5) Thanks [@tenphi](https://github.com/tenphi)! - Add `icon` property to Input components. You should use it instead `prefix` property to ensure your icon will have correct paddings.
  Styles of Input components have been rewritten to improve consistency and maintenance.

- [#193](https://github.com/cube-js/cube-ui-kit/pull/193) [`5c3ed68`](https://github.com/cube-js/cube-ui-kit/commit/5c3ed682a967d6bcaa26765b2c839b1d04a0f182) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Fixed alignment between label and suffix in Field component

- [#177](https://github.com/cube-js/cube-ui-kit/pull/177) [`16a213a`](https://github.com/cube-js/cube-ui-kit/commit/16a213a616c4e5d328e344797323abdf910e7a53) Thanks [@tenphi](https://github.com/tenphi)! - ComboBox now respects `onSelectionChange` event while working inside a form.

- [#185](https://github.com/cube-js/cube-ui-kit/pull/185) [`7a7b861`](https://github.com/cube-js/cube-ui-kit/commit/7a7b861ff2f0f50c751b0b73e4da3b4a682379c3) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Fixed types in `onSubmit` and `onValuesChange` types in `Form`

## 0.12.2

### Patch Changes

- [`dcc4edc`](https://github.com/cube-js/cube-ui-kit/commit/dcc4edc3ef560d25062277b5e4f2fcee7afe4168) - Pass `labelSuffix` to all form components

## 0.12.1

### Patch Changes

- [#178](https://github.com/cube-js/cube-ui-kit/pull/178) [`932d401`](https://github.com/cube-js/cube-ui-kit/commit/932d401f5100b92b7635f51054049e6176d672ff) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Fixed bug in button when `isLoading` prop didn't affect on mods

## 0.12.0

### Minor Changes

- [#174](https://github.com/cube-js/cube-ui-kit/pull/174) [`76a9f37`](https://github.com/cube-js/cube-ui-kit/commit/76a9f373253dea98e2099ee2a39199064da7a3d6) Thanks [@tenphi](https://github.com/tenphi)! - Rename `default` size to `medium` and `default` type to `secondary` in the Button component.
  Add `rightIcon` property to the Button component.

- [#175](https://github.com/cube-js/cube-ui-kit/pull/175) [`34b680e`](https://github.com/cube-js/cube-ui-kit/commit/34b680eae60a4fbf9d310a048a8bb53d41cbf1ce) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Added new prop `labelSuffix` in Field component. Using this prop you can add any adornment after the label.

- [#176](https://github.com/cube-js/cube-ui-kit/pull/176) [`4239ef6`](https://github.com/cube-js/cube-ui-kit/commit/4239ef6889956523409c9ff67696331e5ba2229c) Thanks [@tenphi](https://github.com/tenphi)! - Add a loading modifier and `placeholder` property to Select and ComboBox components.

### Patch Changes

- [#163](https://github.com/cube-js/cube-ui-kit/pull/163) [`644812c`](https://github.com/cube-js/cube-ui-kit/commit/644812cef1c6ca8f9e16d614641603a45e23a42b) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Now all icon only buttons have proper sizes

- [#175](https://github.com/cube-js/cube-ui-kit/pull/175) [`34b680e`](https://github.com/cube-js/cube-ui-kit/commit/34b680eae60a4fbf9d310a048a8bb53d41cbf1ce) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Reduced default delay in tooltip to 250ms

- [#169](https://github.com/cube-js/cube-ui-kit/pull/169) [`fe67fcc`](https://github.com/cube-js/cube-ui-kit/commit/fe67fcc96499505dfa31a581eaff9385d06aab6d) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Add `disableRemoveOnUnmount` prop in `<Notificaiton />` and `<Toast />` components

- [#171](https://github.com/cube-js/cube-ui-kit/pull/171) [`3f99948`](https://github.com/cube-js/cube-ui-kit/commit/3f999483bc1cf54f73cd9099f3226e00041eafde) Thanks [@nikolaykost](https://github.com/nikolaykost)! - Adds customization form Menu.Item.
  Now you can pass props like `icon` even if any react element inside `Menu.Item`

- [#166](https://github.com/cube-js/cube-ui-kit/pull/166) [`c9226c6`](https://github.com/cube-js/cube-ui-kit/commit/c9226c68e73f7343c69c27972253ae1e9ac7a532) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Bugfixes in `<Notification />` and `<Toast />` components:

  - Fixed width of notifications in bar
  - Nofifications and toasts now respects duration property
  - Fixed bug when user were unable to select a text inside a description

- [#162](https://github.com/cube-js/cube-ui-kit/pull/162) [`328b664`](https://github.com/cube-js/cube-ui-kit/commit/328b664faff7894f91d34cbaac6e9abaad564a44) Thanks [@tenphi](https://github.com/tenphi)! - Fix font family fallback for `preset` style.

- [#173](https://github.com/cube-js/cube-ui-kit/pull/173) [`34fdefb`](https://github.com/cube-js/cube-ui-kit/commit/34fdefba170c32f091df52ac895bc08f439655a2) Thanks [@nikolaykost](https://github.com/nikolaykost)! - Fixes `childrenchildrenchildren` bug when use `TooltipProvider` component

- [#165](https://github.com/cube-js/cube-ui-kit/pull/165) [`6c53550`](https://github.com/cube-js/cube-ui-kit/commit/6c535506e649c42033d3c0508c5844e8987188b5) Thanks [@nikolaykost](https://github.com/nikolaykost)! - Fixed bug when menu doesn't open within a modal

- [#167](https://github.com/cube-js/cube-ui-kit/pull/167) [`89899c2`](https://github.com/cube-js/cube-ui-kit/commit/89899c220e1cf1b00395f610a17b5bbc0fbaa307) Thanks [@tenphi](https://github.com/tenphi)! - fix(Switch): thumb disabled styles

## 0.11.2

### Patch Changes

- [#161](https://github.com/cube-js/cube-ui-kit/pull/161) [`f5976df`](https://github.com/cube-js/cube-ui-kit/commit/f5976df3e318006ce62b325393f2f86aa9dce9e1) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Fixed description preset in notificaiton

- [#156](https://github.com/cube-js/cube-ui-kit/pull/156) [`f0ac89a`](https://github.com/cube-js/cube-ui-kit/commit/f0ac89aff31626f9aea61cf99dfd397e5ccb7d1a) Thanks [@nikolaykost](https://github.com/nikolaykost)! - pass `isLoading` and `isDisabled` from `Form.Item` to childs

  ```jsx
  <Form.Item isLoading isDisabled>
    <Input />
  </Form.Item>
  ```

## 0.11.1

### Patch Changes

- [#158](https://github.com/cube-js/cube-ui-kit/pull/158) [`e03992b`](https://github.com/cube-js/cube-ui-kit/commit/e03992bcbd79e2ebcfd187b1d9478ac1a4e3c18e) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Fixed bug when notifications displays below the legacy `<Modal />` component

## 0.11.0

### Minor Changes

- [#154](https://github.com/cube-js/cube-ui-kit/pull/154) [`1555c0d`](https://github.com/cube-js/cube-ui-kit/commit/1555c0d454939cebb7dc547d8290165450a7ce5d) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - [CUK-65](https://cubedevinc.atlassian.net/browse/CUK-65) - Notification component

### Patch Changes

- [#154](https://github.com/cube-js/cube-ui-kit/pull/154) [`1555c0d`](https://github.com/cube-js/cube-ui-kit/commit/1555c0d454939cebb7dc547d8290165450a7ce5d) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Toast Component

## 0.10.13

### Patch Changes

- [#151](https://github.com/cube-js/cube-ui-kit/pull/151) [`e3eaeba`](https://github.com/cube-js/cube-ui-kit/commit/e3eaebac88a3826ad7b1bb542e72e25af563d367) Thanks [@nikolaykost](https://github.com/nikolaykost)! - Adds prop `selectionType` for `Menu` component. That stands for values `checkbox` or `radio`.

  ```jsx
  <Menu selectionType="checkbox" selectionMode="single">
    <Item key="1">Item 1</Item>
    <Item key="2">Item 2</Item>
  </Menu>
  ```

- [#111](https://github.com/cube-js/cube-ui-kit/pull/111) [`f45b927`](https://github.com/cube-js/cube-ui-kit/commit/f45b927bb34dbc9bd0374a5d55c039bd37fa899e) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - [CC-677](https://cubedevinc.atlassian.net/browse/CC-677) significantly improved performance of the `Spin` component in all browsers.

## 0.10.12

### Patch Changes

- [#149](https://github.com/cube-js/cube-ui-kit/pull/149) [`3ea195c`](https://github.com/cube-js/cube-ui-kit/commit/3ea195c713f880e7d4e45e19b72cc6f4a1b4d5b4) Thanks [@tenphi](https://github.com/tenphi)! - fix(Combobox): error on trigger

## 0.10.11

### Patch Changes

- [#133](https://github.com/cube-js/cube-ui-kit/pull/133) [`943dbc6`](https://github.com/cube-js/cube-ui-kit/commit/943dbc69e7225c9f80c85cc887a1928a9b29b09f) Thanks [@tenphi](https://github.com/tenphi)! - fix(FileTabs): styles

- [#146](https://github.com/cube-js/cube-ui-kit/pull/146) [`77a9c29`](https://github.com/cube-js/cube-ui-kit/commit/77a9c29b2fcefe1d49904b170c133dea530f33e7) Thanks [@tenphi](https://github.com/tenphi)! - fix(tasty): style merging while wrapping
  feat(preset.style): add bold-font-weight token

## 0.10.10

### Patch Changes

- [#140](https://github.com/cube-js/cube-ui-kit/pull/140) [`2b12419`](https://github.com/cube-js/cube-ui-kit/commit/2b12419446e001eb69d923ba0ec4523a87999452) Thanks [@tenphi](https://github.com/tenphi)! - fix(Space): items alignment

## 0.10.9

### Patch Changes

- [#138](https://github.com/cube-js/cube-ui-kit/pull/138) [`e7861d3`](https://github.com/cube-js/cube-ui-kit/commit/e7861d33fd480439a9bbbab3a1a0659ec3af8422) Thanks [@tenphi](https://github.com/tenphi)! - Fix extractStyles() logic.
  Fix label position inside a field.

## 0.10.8

### Patch Changes

- [#131](https://github.com/cube-js/cube-ui-kit/pull/131) [`0f4e39a`](https://github.com/cube-js/cube-ui-kit/commit/0f4e39a98e469ee0ed0757d6fc76a2a0eb9591e1) Thanks [@tenphi](https://github.com/tenphi)! - fix(Field): pass labelStyles prop

## 0.10.7

### Patch Changes

- [#129](https://github.com/cube-js/cube-ui-kit/pull/129) [`facd201`](https://github.com/cube-js/cube-ui-kit/commit/facd2013b2130aa44dcdc3e55540742df464c923) Thanks [@tenphi](https://github.com/tenphi)! - fix(Field): pass labelStyles prop

## 0.10.6

### Patch Changes

- [#127](https://github.com/cube-js/cube-ui-kit/pull/127) [`3c875d6`](https://github.com/cube-js/cube-ui-kit/commit/3c875d60e4bc41be17e12926648c9dcfd2ca858c) Thanks [@tenphi](https://github.com/tenphi)! - fix(Field): pass labelPosition prop

## 0.10.5

### Patch Changes

- [#125](https://github.com/cube-js/cube-ui-kit/pull/125) [`7c457f5`](https://github.com/cube-js/cube-ui-kit/commit/7c457f5cb85983f0ed3870d9b2f78b1bdfd81f9f) Thanks [@tenphi](https://github.com/tenphi)! - fix(Card): pass style props

- [#124](https://github.com/cube-js/cube-ui-kit/pull/124) [`f4ed612`](https://github.com/cube-js/cube-ui-kit/commit/f4ed612289bff0526b61696e3d5c054a2cb578fc) Thanks [@tenphi](https://github.com/tenphi)! - fix(Space): condition for the vertical modifier

## 0.10.4

### Patch Changes

- [#119](https://github.com/cube-js/cube-ui-kit/pull/119) [`bdccbf8`](https://github.com/cube-js/cube-ui-kit/commit/bdccbf8d0bd4762659185b9571efbdc1c1e97f09) Thanks [@tenphi](https://github.com/tenphi)! - Allow `tasty` to extend components with required properties.

## 0.10.3

### Patch Changes

- [#120](https://github.com/cube-js/cube-ui-kit/pull/120) [`6aa6e26`](https://github.com/cube-js/cube-ui-kit/commit/6aa6e2645fc92bd8d7d6ed86f4e2ddff5fc7df62) Thanks [@tenphi](https://github.com/tenphi)! - Fix the display style default value in gap style generator.

## 0.10.2

### Patch Changes

- [#116](https://github.com/cube-js/cube-ui-kit/pull/116) [`3967bd0`](https://github.com/cube-js/cube-ui-kit/commit/3967bd05c7a810ab4d83b71236b33f9382f00329) Thanks [@tenphi](https://github.com/tenphi)! - Pass `styles` prop to Field component.
  Add stories for Field component.
  Export `CubeRadioGroupProps` type.

## 0.10.1

### Patch Changes

- [#113](https://github.com/cube-js/cube-ui-kit/pull/113) [`d6e2f46`](https://github.com/cube-js/cube-ui-kit/commit/d6e2f46c15aad30a102e070412e570fbc39ac725) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - Fixed transparent background of `<Select />` component

- [#112](https://github.com/cube-js/cube-ui-kit/pull/112) [`7432820`](https://github.com/cube-js/cube-ui-kit/commit/743282055b923d841d9caab34361a4f4df2e987f) Thanks [@tenphi](https://github.com/tenphi)! - Stabilize Form behavior.
  Fix Switch component styles.

## 0.10.0

### Minor Changes

- [#84](https://github.com/cube-js/cube-ui-kit/pull/84) [`9af598c`](https://github.com/cube-js/cube-ui-kit/commit/9af598c08a0f1e2ea2a5e4a00118367428262e27) Thanks [@tenphi](https://github.com/tenphi)! - [CUK-72](https://cubedevinc.atlassian.net/jira/software/projects/CUK/boards/3?selectedIssue=CUK-72) Move all style engine logic into a single folder `tasty` and export new `tasty()` helper as `styled` replacement but with simplified and optimized API.

- [#99](https://github.com/cube-js/cube-ui-kit/pull/99) [`8be45cd`](https://github.com/cube-js/cube-ui-kit/commit/8be45cddb565cc093b4d3b421de6984d5646a91b) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - [CC-484](https://cubedevinc.atlassian.net/browse/CC-484) This PR removes several organisms from ui-kit: TopBar, StatsCard, SearchResults, DirectoryTree.

### Patch Changes

- [#110](https://github.com/cube-js/cube-ui-kit/pull/110) [`52fbee3`](https://github.com/cube-js/cube-ui-kit/commit/52fbee3bef49c96182ca735770db5dca1e7338f4) Thanks [@tenphi](https://github.com/tenphi)! - Update `Select` & `Combobox` selected option styles.

- [#105](https://github.com/cube-js/cube-ui-kit/pull/105) [`8ce1f2d`](https://github.com/cube-js/cube-ui-kit/commit/8ce1f2dd84a0f4f1e11b7e0e65212ac73bdf3cd0) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - [CUK-33](https://cubedevinc.atlassian.net/browse/CUK-33) Now you can use the `<DialogForm />` component together with `<DialogTrigger />` 🎉

  ```tsx
  <DialogTrigger>
    <Button>Open dialog</Button>
    <DialogForm>...</DialogForm>
  </DialogTrigger>
  ```

- [#105](https://github.com/cube-js/cube-ui-kit/pull/105) [`8ce1f2d`](https://github.com/cube-js/cube-ui-kit/commit/8ce1f2dd84a0f4f1e11b7e0e65212ac73bdf3cd0) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - [CUK-33](https://cubedevinc.atlassian.net/browse/CUK-33) Removed unused `type` property in the `<DialogForm />`component

- [#104](https://github.com/cube-js/cube-ui-kit/pull/104) [`cead470`](https://github.com/cube-js/cube-ui-kit/commit/cead4704c8fb03bfba70c8652fde7cd8c814bf9a) Thanks [@tenphi](https://github.com/tenphi)! - Deprecation of StyleProvider

- [#104](https://github.com/cube-js/cube-ui-kit/pull/104) [`cead470`](https://github.com/cube-js/cube-ui-kit/commit/cead4704c8fb03bfba70c8652fde7cd8c814bf9a) Thanks [@tenphi](https://github.com/tenphi)! - Fix paddings and `size` prop typings in Dialog Component.

- [#105](https://github.com/cube-js/cube-ui-kit/pull/105) [`8ce1f2d`](https://github.com/cube-js/cube-ui-kit/commit/8ce1f2dd84a0f4f1e11b7e0e65212ac73bdf3cd0) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - [CUK-33](https://cubedevinc.atlassian.net/browse/CUK-33) Added documentation for the `<DialogForm />` component

- [#104](https://github.com/cube-js/cube-ui-kit/pull/104) [`cead470`](https://github.com/cube-js/cube-ui-kit/commit/cead4704c8fb03bfba70c8652fde7cd8c814bf9a) Thanks [@tenphi](https://github.com/tenphi)! - Fix neutral pressed fill style for Button component

- [#109](https://github.com/cube-js/cube-ui-kit/pull/109) [`57a4cd3`](https://github.com/cube-js/cube-ui-kit/commit/57a4cd319eb8f7a9259772c289c218fce8a6e649) Thanks [@nikolaykost](https://github.com/nikolaykost)! - Rework design of `Menu` component with _sections_.
  Now _sections_ more readable and has convenient design.

- [#104](https://github.com/cube-js/cube-ui-kit/pull/104) [`cead470`](https://github.com/cube-js/cube-ui-kit/commit/cead4704c8fb03bfba70c8652fde7cd8c814bf9a) Thanks [@tenphi](https://github.com/tenphi)! - Support for `element` prop in `tasty` helper.

- [#104](https://github.com/cube-js/cube-ui-kit/pull/104) [`cead470`](https://github.com/cube-js/cube-ui-kit/commit/cead4704c8fb03bfba70c8652fde7cd8c814bf9a) Thanks [@tenphi](https://github.com/tenphi)! - Fix Legacy Modal component to correctly pass theme prop

## 0.9.12

### Patch Changes

- [#90](https://github.com/cube-js/cube-ui-kit/pull/90) [`ed07084`](https://github.com/cube-js/cube-ui-kit/commit/ed070842d46e5b448d1f88a9eeaee01b27d46467) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - this is a test release. will be removed

## 0.9.11

### Patch Changes

- [#89](https://github.com/cube-js/cube-ui-kit/pull/89) [`da511c5`](https://github.com/cube-js/cube-ui-kit/commit/da511c5749c6cb85272852fc323caf02a9177eba) Thanks [@MrFlashAccount](https://github.com/MrFlashAccount)! - this is a test release
