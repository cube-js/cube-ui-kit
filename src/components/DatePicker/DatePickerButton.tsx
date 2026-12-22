import { tasty } from '@tenphi/tasty';

import { CalendarIcon } from '../../icons/CalendarIcon';
import { ItemActionProvider } from '../../providers/ItemActionContext';
import { getReadOnlyTriggerMods } from '../../utils/read-only-trigger';
import { CubeItemActionProps, ItemAction } from '../ItemAction/ItemAction';

const StyledDatePickerButton = tasty(ItemAction, {
  icon: <CalendarIcon />,
  styles: {
    // As faded as a disabled action, since a press does nothing here either.
    // oxlint-disable-next-line tasty/require-default-state -- extends the action's own map
    color: { 'readonly & !disabled': '#current.4' },
    // oxlint-disable-next-line tasty/require-default-state -- extends the action's own map
    cursor: { 'readonly & !disabled': 'default' },
  },
});

export interface CubeDatePickerButtonProps extends CubeItemActionProps {
  /**
   * Whether a press does nothing because the field is read-only. For a field
   * whose calendar doesn't open then, and that has no other element to focus.
   */
  isReadOnly?: boolean;
}

/**
 * The calendar button every date field renders in its suffix.
 *
 * The default `current` theme paints from the color it inherits, so the two
 * states that fade it differ:
 *
 * - A disabled FIELD goes through `ItemActionProvider`, which marks the state
 *   inherited. The field has already faded its text to a translucent `#dark.30`,
 *   so the button must NOT fade again — doing both multiplied down to `.12`, all
 *   but invisible.
 * - READ-ONLY leaves the field's text fully opaque, so the button fades itself.
 *   It stays enabled: it holds the field's only tab stop, and a screen reader
 *   reads the value from it.
 *
 * Handled here rather than at the call sites so the distinction cannot be
 * dropped by the next one. No `type` is passed to the provider, so the `context`
 * mod stays off and the button keeps its margins.
 */
export function DatePickerButton({
  isDisabled,
  isReadOnly,
  mods,
  ...props
}: CubeDatePickerButtonProps) {
  return (
    <ItemActionProvider isDisabled={isDisabled}>
      <StyledDatePickerButton
        {...props}
        mods={{ ...getReadOnlyTriggerMods(isReadOnly), ...mods }}
      />
    </ItemActionProvider>
  );
}
