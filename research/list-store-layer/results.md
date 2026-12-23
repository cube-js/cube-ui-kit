# Results

2026-12-23, UI Kit `03ed62c`, React Aria 3.54.0, React 19.3.0, production build, headless Chromium 159, shared 4-core cloud machine. Per key press, median of 5 runs of 20. `Task` is all main-thread work.

## Arrow key, `ListBox` and the pickers on it

| Scene | Variant | Renders | Script, ms | Task, ms |
| --- | --- | --- | --- | --- |
| listbox:15 | main | ListBox 2.15, Option 18 | 15.6 | 21.3 |
| listbox:15 | store | ListBox 1.15, Option 2 | 5.1 | 10.7 |
| listbox:15 | held | ListBox 2.15, Option 2 | 5.8 | 11.4 |
| listbox:200 | main | ListBox 2.15, Option 31.95 | 21.5 | 28.5 |
| listbox:200 | store | ListBox 1.15, Option 2.1 | 5.3 | 11.6 |
| listbox:200 | held | ListBox 2.15, Option 2.1 | 6.2 | 12.5 |
| listbox:15:sections | main | ListBox 2.1, Option 17.25 | 13.6 | 19.4 |
| listbox:15:sections | store | ListBox 1.1, Option 2 | 5.1 | 9.9 |
| listbox:15:sections | held | ListBox 2.1, Option 2 | 5.4 | 10.1 |
| listbox:200:sections | main | ListBox 2.3, Option 290 | 98.5 | 105.1 |
| listbox:200:sections | store | ListBox 1.1, Option 2 | 5.1 | 11.1 |
| listbox:200:sections | held | ListBox 2.1, Option 2 | 6.7 | 12.7 |
| reorderable:200 | main | ListBox 2.2, Option 260 | 144.4 | 166.8 |
| reorderable:200 | store | ListBox 1.1, Option 2 | 7.5 | 23.6 |
| reorderable:200 | held | ListBox 2.1, Option 2 | 8.1 | 22.9 |
| filterlistbox:200:sections | main | ListBox 1.2, Option 260 | 158.5 | 175.7 |
| filterlistbox:200:sections | store | ListBox 1.15, Option 2 | 6.4 | 13 |
| filterlistbox:200:sections | held | ListBox 1.15, Option 2 | 6.1 | 12.8 |
| picker:200:sections | main | ListBox 1.4, Option 320 | 142.1 | 152 |
| picker:200:sections | store | ListBox 1.15, Option 2 | 5.7 | 11.1 |
| picker:200:sections | held | ListBox 1.15, Option 2 | 5.8 | 11 |
| searchcombobox:200 | main | ListBox 1, Option 33 | 22.5 | 28.8 |
| searchcombobox:200 | store | ListBox 1, Option 2 | 5.1 | 10.7 |
| searchcombobox:200 | held | ListBox 1, Option 2 | 4.9 | 10.2 |

## Arrow key that also scrolls

| Scene       | Variant | Renders                  | Script, ms | Task, ms |
| ----------- | ------- | ------------------------ | ---------- | -------- |
| listbox:200 | main    | ListBox 2.6, Option 48.7 | 33.3       | 42.2     |
| listbox:200 | store   | ListBox 1.6, Option 3.1  | 7.4        | 15.4     |
| listbox:200 | held    | ListBox 2.6, Option 3.1  | 7.8        | 14.9     |

## Space, a selection in a controlled multiple list

| Scene | Variant | Renders | Script, ms | Task, ms |
| --- | --- | --- | --- | --- |
| multiple:200 | main | ListBox 1, Option 26.95 | 20 | 33.3 |
| multiple:200 | store | ListBox 2, Option 3 | 7.9 | 19.1 |
| multiple:200 | held | ListBox 2, Option 25 | 22.1 | 35.5 |
| multiple:200:sections | main | ListBox 1, Option 202.95 | 97.6 | 115.1 |
| multiple:200:sections | store | ListBox 2, Option 3 | 7.3 | 19 |
| multiple:200:sections | held | ListBox 2, Option 201 | 92.7 | 107.1 |

## Arrow key, other collections, `main`

| Scene           | Variant | Renders           | Script, ms | Task, ms |
| --------------- | ------- | ----------------- | ---------- | -------- |
| menu:15         | main    | MenuItem 15       | 10.5       | 16       |
| menu:200        | main    | MenuItem 200      | 64.1       | 76.2     |
| commandmenu:15  | main    | MenuItem 15       | 8.1        | 13.1     |
| commandmenu:200 | main    | MenuItem 200      | 43.7       | 53.1     |
| tree:15         | main    | TreeNodeInner 15  | 8.1        | 12.8     |
| tree:200        | main    | TreeNodeInner 200 | 45.1       | 52.5     |
| tabs:15         | main    | TabButton 37.15   | 18         | 34.7     |
| tabs:50         | main    | TabButton 103.9   | 35         | 54.1     |
| select:15       | main    | Option 17         | 10.9       | 15.5     |
| select:200      | main    | Option 202        | 62.3       | 69       |
| taginput:15     | main    | TagRow 19         | 9.7        | 14       |
| taginput:50     | main    | TagRow 54         | 21.3       | 29.2     |
| treetable:15    | main    | TableRow 17.25    | 7.6        | 14.4     |
| treetable:200   | main    | TableRow 57.5     | 9.6        | 15.5     |
| datatable:200   | main    | TableRow 46.75    | 8.4        | 14.5     |
