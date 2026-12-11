import { createContext } from 'react';

/**
 * Set by `SearchComboBox` around its list: suggestions with a destination
 * render as link rows there. Every other list holds a value, so it drops
 * destinations and keeps its options selectable.
 */
export const ListBoxLinksContext = createContext(false);
