/** What `onAction` of `Menu` and `CommandMenu` learns about an activation. */
export interface MenuActionDetails {
  /**
   * The browser opened the link item in another tab or window, or downloaded
   * it, so the user stays on this page: a modifier key (Cmd/Ctrl, Shift or
   * Alt with a click, Enter or Space) asked for it, or the item's own
   * `target`, `!` prefix on `to` or `download` did. A palette that closes
   * after an action can stay open for the next one.
   */
  opensElsewhere: boolean;
}

// Keyed by the menu's tree state: `MenuItem` records the activation, and its
// menu's `onAction` reads it in the same click, after React Aria's handler.
const activations = new WeakMap<object, MenuActionDetails>();

/** Records the activation a menu item's click is about to run. */
export function recordMenuActivation(
  state: object,
  details: MenuActionDetails,
) {
  activations.set(state, details);
}

/** The activation the menu's `onAction` reports. */
export function takeMenuActivation(state: object): MenuActionDetails {
  const details = activations.get(state) ?? { opensElsewhere: false };

  activations.delete(state);

  return details;
}
