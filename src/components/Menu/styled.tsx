import { mergeStyles, tasty } from '@tenphi/tasty';

import { DEFAULT_CLEAR_STYLES } from '../../themes/item-themes';
import { DEFAULT_BUTTON_STYLES } from '../Button/Button';
import { CubeSpaceProps, Space } from '../Space/Space';

import type { Styles } from '@tenphi/tasty';
import type { ReactNode } from 'react';

export const StyledMenuWrapper = tasty({
  qa: 'Menu',
  styles: {
    display: 'grid',
    gridRows: 'max-content 1sf max-content',
    fill: '#surface',
    margin: 0,
    padding: 0,
    border: true,
    radius: '(1cr + 1bw)',
    width: {
      '': 'auto',
      // Never wider than the viewport, as a submenu over its parent on a phone.
      popover: 'initial max-content (100vw - 3x)',
      tray: '100%',
    },
    shadow: {
      '': '',
      // Use the design-system `$shadow` token (resolves to
      // `0 .5x 2x #shadow-md`) so the popover shadow follows the
      // scheme-aware Glaze `#shadow-md` color. The previous literal
      // `0px 5px 15px #dark.05` baked in `#dark` (now aliased to the
      // adaptive `#surface-text`) which inverts to a *light* shadow on
      // dark surfaces.
      'popover | tray': '$shadow',
    },
    height: {
      '': 'initial',
      popover: 'initial max-content (50vh - 4x)',
      // The tray caps the height, and the menu scrolls inside it.
      tray: 'initial max-content inherit',
    },
    boxSizing: 'border-box',
    // The header and footer round to the box's inner corners.
    '$list-inner-radius': '1cr',
  },
});

export const StyledMenu = tasty({
  as: 'ul',
  qa: 'MenuList',
  styles: {
    display: 'flex',
    flow: 'column',
    gap: {
      '': '$item-gap',
      sections: false,
    },
    boxSizing: 'border-box',
    margin: 0,
    padding: {
      '': '0.5x',
      section: 0, // section menu
    },
    overflow: {
      '': 'auto',
      section: '',
    },
    scrollbar: 'styled',
  },
});

export const StyledDivider = tasty({
  qa: 'Divider',
  as: 'li',
  styles: {
    display: 'flex',
    flow: 'column',
    margin: '.5x',
    listStyle: 'none',
    fill: '#border',
    height: '1bw',
    flexShrink: 0,
  },
});

// No `heading` role: a header can hold controls, and a heading would read
// them as part of its title.
//
// A header or footer closes the box it sits in: Menu, CommandMenu, ListBox or
// FilterListBox. Each sets `$list-inner-radius` to the inner corner radius of
// the box a user sees: its own radius less its border, or, for a box with no
// border in a popover, the dialog's. FilterListBox's own list inherits it. So
// a fill a consumer gives the header or footer meets that border at the
// corners.
export const StyledHeader = tasty(Space, {
  qa: 'Header',
  as: 'div',
  styles: {
    color: '#dark-02',
    preset: 't3',
    placeContent: 'space-between',
    placeItems: 'center',
    whiteSpace: 'nowrap',
    padding: '.5x 1.5x',
    height: 'min $size',
    boxSizing: 'border-box',
    border: 'bottom',
    radius: '($list-inner-radius, 1cr) top',

    $size: {
      '': '$size-md',
      'size=small': '$size-sm',
      'size=medium': '$size-md',
      'size=large': '$size-lg',
    },
  },
});

/**
 * A search row under a header (FilterListBox, FilterPicker's tree,
 * CommandMenu) takes a filled header's fill, so the title and the search read
 * as one area above the list's divider. The row is square and its input
 * transparent, so the fill is all it needs. Without a header, or with an
 * unfilled one, the row keeps its own styles.
 */
export function searchRowStyles(
  header: ReactNode,
  headerStyles: Styles | undefined,
): Styles | undefined {
  const fill = header ? headerStyles?.fill : undefined;

  return fill == null ? undefined : { fill };
}

export const StyledFooter = tasty(Space, {
  qa: 'Footer',
  as: 'div',
  styles: {
    color: '#dark-02',
    preset: 't3',
    placeContent: 'space-between',
    placeItems: 'center',
    whiteSpace: 'nowrap',
    padding: '.5x 1.5x',
    height: {
      '': 'min $size-md',
      'size=large': 'min $size-lg',
    },
    boxSizing: 'border-box',
    border: 'top',
    radius: '($list-inner-radius, 1cr) bottom',
  },
});

export const StyledSection = tasty({
  qa: 'Section',
  as: 'li',
  styles: {
    display: 'flex',
    flow: 'column',
    margin: '0',
    padding: '0',
    listStyle: 'none',
    fill: '#surface',
  },
});

export const StyledItem = tasty({
  qa: 'Item',
  as: 'li',
  // Button's defaults with its `default.clear` theme, merged the way Button
  // applies that variant, then the menu-specific overrides.
  styles: mergeStyles(DEFAULT_BUTTON_STYLES, DEFAULT_CLEAR_STYLES, {
    // Override specifics for menu context
    display: 'flex',
    flow: 'row',
    justifyContent: 'stretch',
    listStyle: 'none',
    flexShrink: 0,
    height: {
      '': 'min $size-md',
      'size=large': 'min $size-lg',
    },
    border: false,
    boxSizing: 'border-box',
    fill: {
      '': '#clear',
      focused: '#dark.03',
      selected: '#dark.09',
      'selected & focused': '#dark.12',
      pressed: '#dark.09',
      disabled: '#clear',
    },
    color: {
      '': '#dark-02',
      'selected | pressed': '#dark',
      disabled: '#disabled-surface-text',
    },
    cursor: {
      '': 'default',
      disabled: 'not-allowed',
    },
    shadow: '#clear',
    padding: {
      '': '.5x 1x',
      'selectionIcon & selectable & !selected': '.5x 1x .5x (1x + 3x)',
    },
    gap: '.75x',
    outline: false,

    Description: {
      preset: 't4',
      color: '#dark-03',
    },
  }),
});

export const StyledSectionHeading = tasty<
  CubeSpaceProps & { size?: 'small' | 'medium' | (string & {}) }
>(Space, {
  qa: 'SectionHeading',
  as: 'div',
  styles: {
    color: '#dark-04',
    preset: 'c2',
    height: '3x',
    placeContent: 'center space-between',
    padding: {
      '': '.5x .75x',
      prefix: '0 .75x 0 .5x',
    },

    $size: {
      '': '$size-md',
      'size=small': '$size-sm',
      'size=medium': '$size-md',
      'size=large': '$size-lg',
    },
  },
});
