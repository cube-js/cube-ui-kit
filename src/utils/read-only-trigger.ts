import { Mods, Styles } from '@tenphi/tasty';

/**
 * The mods of a field's button while the field is read-only, spread over the
 * button's own. It stays focusable, but a press does nothing, so it takes no
 * hovered or pressed look, which `useAction` would set.
 */
export function getReadOnlyTriggerMods(isReadOnly: boolean | undefined): Mods {
  return isReadOnly ? { readonly: true, hovered: false, pressed: false } : {};
}

/**
 * How the trigger button of a field such as `Select` or `ColorPicker` looks
 * read-only: flat, and the neutral outline one in the softer border of a
 * read-only text input. Its fill is already the recessed one. The first style
 * layer of the trigger, so a caller's `triggerStyles` still replace it, and each
 * map extends the trigger's own.
 */
export const READ_ONLY_TRIGGER_STYLES: Styles = {
  '@readonly-outline':
    'readonly & !disabled & !invalid & !valid & theme=default & (type=outline | type=outline-2)',
  // oxlint-disable-next-line tasty/require-default-state -- extends the trigger's own map (see above)
  shadow: {
    readonly: false,
  },
  // oxlint-disable-next-line tasty/require-default-state -- extends the trigger's own map (see above)
  border: {
    '@readonly-outline': '#border.5',
    '@readonly-outline & @hc': true,
  },
  // oxlint-disable-next-line tasty/require-default-state -- extends the trigger's own map (see above)
  cursor: {
    'readonly & !disabled': 'default',
  },
};
