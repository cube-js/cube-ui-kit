/**
 * The elements that own the focus and the presses of what sits inside them: a
 * native control, an element with a widget role, or a row or cell that takes
 * focus. A `<label>` is not one.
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
    (role) => `[role="${role}"][tabindex]`,
  ),
  ...['tr', 'td', 'th'].map((tag) => `${tag}[tabindex]`),
].join(', ');
