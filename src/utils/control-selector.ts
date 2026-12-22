/**
 * The header of a table's data column or column group sets `data-click-focus`
 * when only a click or a script can focus it and it has no action of its own:
 * it isn't sortable, has no menu, can't be dragged, and cell navigation is off.
 * Its `tabindex="-1"` looks like that of a cell the arrow keys reach, but it
 * owns no focus.
 */
const NOT_CLICK_FOCUS = ':not([data-click-focus])';

/**
 * The elements that own the focus and the presses of what sits inside them: a
 * native control, an element with a widget role, or a row or cell that takes
 * focus, unless only a click gives it (`data-click-focus`). A `<label>` is
 * not one.
 */
export const CONTROL_SELECTOR = [
  'a[href]',
  'button',
  'input',
  'select',
  'textarea',
  'summary',
  ...[
    'button',
    'link',
    'checkbox',
    'radio',
    'switch',
    'tab',
    'option',
    'menuitem',
    'menuitemcheckbox',
    'menuitemradio',
    'treeitem',
    'combobox',
    'slider',
    'spinbutton',
    'textbox',
    'searchbox',
  ].map((role) => `[role="${role}"]`),
  ...['row', 'gridcell', 'columnheader', 'rowheader'].map(
    (role) => `[role="${role}"][tabindex]${NOT_CLICK_FOCUS}`,
  ),
  ...['tr', 'td', 'th'].map((tag) => `${tag}[tabindex]${NOT_CLICK_FOCUS}`),
].join(', ');

/** A control that is disabled, natively or for assistive technology only. */
export const DISABLED_SELECTOR = ':disabled, [aria-disabled="true"]';

/**
 * The attributes `CONTROL_SELECTOR` reads, so an observer can re-check when an
 * element turns into a control or stops being one after mount.
 */
export const CONTROL_ATTRIBUTES = [
  'href',
  'role',
  'tabindex',
  'data-click-focus',
];
