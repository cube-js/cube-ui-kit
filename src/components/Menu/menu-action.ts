/** What `onAction` of `Menu` and `CommandMenu` learns about an activation. */
export interface MenuActionDetails {
  /**
   * A modifier key (Cmd/Ctrl, Shift or Alt with a click or Enter) made the
   * browser open the link item in a new tab or window, or download it: the
   * user stays on this page. A palette that closes after an action can stay
   * open for the next one.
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
