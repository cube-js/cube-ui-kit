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

/** A control that is disabled, natively or for assistive technology only. */
export const DISABLED_SELECTOR = ':disabled, [aria-disabled="true"]';

/**
 * The attributes `CONTROL_SELECTOR` reads, so an observer can re-check when an
 * element turns into a control or stops being one after mount.
 */
export const CONTROL_ATTRIBUTES = ['href', 'role', 'tabindex'];
