import { Styles } from '@tenphi/tasty';

import { getValidationMods } from '../../utils/resolve-validation-props';

import { SliderTrackContainerElement } from './elements';

import type { SliderState } from 'react-stately';

export type SliderTrackProps = {
  state: SliderState;
  orientation?: 'horizontal' | 'vertical';
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isInvalid?: boolean;
  isValid?: boolean;
  styles?: Styles;
};

export function SliderTrack(props: SliderTrackProps) {
  const {
    isDisabled,
    isReadOnly,
    isInvalid,
    isValid,
    state,
    orientation = 'horizontal',
    styles,
  } = props;
  const selectedTrack = [state.getThumbPercent(0), state.getThumbPercent(1)];

  const showRangeTrack = !Number.isNaN(selectedTrack[1]);

  const mods = {
    disabled: isDisabled,
    readonly: isReadOnly,
    horizontal: orientation === 'horizontal',
    range: showRangeTrack,
    ...getValidationMods({ isInvalid, isValid }),
  };

  return (
    <SliderTrackContainerElement
      mods={mods}
      styles={styles}
      tokens={
        showRangeTrack
          ? {
              '$slider-range-start': `${selectedTrack[0] * 100}%`,
              '$slider-range-end': `${selectedTrack[1] * 100}%`,
            }
          : {
              '$slider-value': `${selectedTrack[0] * 100}%`,
            }
      }
    />
  );
}
