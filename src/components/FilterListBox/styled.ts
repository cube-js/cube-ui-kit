import { mergeStyles, tasty } from '@tenphi/tasty';

import { StyledHeader } from '../Menu/styled';
import {
  DEFAULT_INPUT_STYLES,
  INPUT_WRAPPER_STYLES,
} from '../TextInput/TextInputBase';

import type { Styles } from '@tenphi/tasty';
import type { ReactNode } from 'react';

/**
 * The chrome FilterListBox draws around its list: the frame, the search row
 * and the header above it. FilterPicker's tree mode draws the same chrome
 * around a `Tree`, so both read as one control.
 */

export const FilterListBoxWrapperElement = tasty({
  styles: {
    display: 'grid',
    flow: 'column',
    gridColumns: '1sf',
    gridRows: 'max-content max-content 1sf',
    gap: 0,
    position: 'relative',
    radius: true,
    // The inner corners the header and footer round to: inside the border,
    // or, in a popover, the dialog's, as a `popover` ListBox's are.
    '$list-inner-radius': {
      '': '(1r - 1bw)',
      popover: '(1cr - 1bw)',
    },
    color: '#dark-02',
    transition: 'theme',
    outline: {
      '': '#purple-03.0',
      'invalid & focused': '#danger.50',
      focused: '#purple-03',
    },
    border: {
      '': true,
      focused: '#primary-text',
      valid: '#success-text.50',
      invalid: '#danger-text.50',
      disabled: true,
      popover: false,
    },
  },
});

export const SearchWrapperElement = tasty({
  qa: 'FilterListBoxSearchWrapper',
  styles: mergeStyles(INPUT_WRAPPER_STYLES, {
    border: 'bottom',
    radius: '1r top',
    fill: '#clear',
    height: '($size + 1x)',
    $size: {
      '': '$size-md',
      'size=small': '$size-sm',
      'size=medium': '$size-md',
      'size=large': '$size-lg',
    },
  }),
});

export const SearchInputElement = tasty({
  as: 'input',
  styles: mergeStyles(DEFAULT_INPUT_STYLES, {
    fill: '#clear',
    padding: {
      '': '.5x 1.5x',
      prefix: '0 1.5x 0 .5x',
      suffix: '.5x .5x .5x 1.5x',
      'prefix & suffix': '0 .5x 0 .5x',
    },
  }),
});

/**
 * The search row under a filled header takes the header's fill, so the title
 * and the search read as one area above the list's divider; the input stays
 * transparent. Its top corners are then the header's, so it squares them.
 * Without a header, or with an unfilled one, the row keeps its own styles.
 */
export function searchRowStyles(
  header: ReactNode,
  headerStyles: Styles | undefined,
): Styles | undefined {
  const fill = header ? headerStyles?.fill : undefined;

  return fill == null ? undefined : { fill, radius: 0 };
}

export const StyledHeaderWithoutBorder = tasty(StyledHeader, {
  styles: {
    border: false,
  },
});
