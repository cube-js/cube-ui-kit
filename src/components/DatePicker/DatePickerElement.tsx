import { tasty } from '@tenphi/tasty';

import { Space } from '../Space/Space';

export const DatePickerElement = tasty(Space, {
  styles: {
    // Too narrow for one row, the end date wraps under the start date, and the
    // picker is never narrower than its widest row.
    flow: 'row wrap',
    gap: '.5x 0',
    // oxlint-disable-next-line tasty/prefer-shorthand-property -- a consumer's `width` replaces this element's, and must not drop the floor with it
    minWidth: 'min-content',
    outline: {
      '': '#primary-accent-text.0',
      focused: '#primary-accent-text',
    },
    radius: true,
  },
});
