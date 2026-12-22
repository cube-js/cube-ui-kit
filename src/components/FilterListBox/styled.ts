import { mergeStyles, tasty } from '@tenphi/tasty';

import { StyledHeader } from '../Menu/styled';
import {
  DEFAULT_INPUT_STYLES,
  INPUT_WRAPPER_STYLES,
} from '../TextInput/TextInputBase';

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
    fill: {
      '': false,
      readonly: '#surface-2',
      disabled: false,
    },
    color: '#dark-02',
    transition: 'theme',
    outline: {
      '': '#primary-accent-text.0',
      'invalid & focused': '#danger.50',
      focused: '#primary-accent-text',
    },
    border: {
      '': true,
      readonly: '#border.5',
      'readonly & @hc': true,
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
    // Square: a header can sit above it, and its fill is then the
    // header's (`searchRowStyles`).
    radius: 0,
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

export const StyledHeaderWithoutBorder = tasty(StyledHeader, {
  styles: {
    border: false,
  },
});
