import { Styles, Tokens } from '@tenphi/tasty';
import { forwardRef } from 'react';

import { mergeProps } from '../../utils/merge-props';

import { Gradation } from './Gradation';
import {
  SliderBase,
  SliderBaseChildArguments,
  SliderBaseProps,
} from './SliderBase';
import { SliderThumb } from './SliderThumb';
import { SliderTrack } from './SliderTrack';

import type { FocusableRef } from '@react-types/shared';
import type { CubeSliderBaseProps } from './types';

export interface CubeSliderProps extends CubeSliderBaseProps<number> {
  gradation?: string[];
  /** Custom styles for the track element */
  trackStyles?: Styles;
  /** Custom styles for the thumb element */
  thumbStyles?: Styles;
  /** Custom tokens for the thumb element (e.g., #slider-thumb for fill color) */
  thumbTokens?: Tokens;
}

function Slider(props: CubeSliderProps, ref: FocusableRef<HTMLDivElement>) {
  const {
    onChange,
    onChangeEnd,
    value,
    defaultValue,
    getValueLabel,
    styles,
    gradation,
    orientation,
    trackStyles,
    thumbStyles,
    thumbTokens,
    ...otherProps
  } = props;

  let baseProps: Omit<SliderBaseProps, 'children'> = {
    ...otherProps,
    // Normalize `value: number[]` to `value: number`. `null` stays `null`:
    // `SliderBase` shows it as a controlled empty value.
    value: value != null ? [value] : value,
    defaultValue: defaultValue != null ? [defaultValue] : undefined,
    // React Stately reports a number when its value is one, as a form's
    // binding passes it, and an array otherwise.
    onChange: (v: number[] | number): void => {
      onChange?.(Array.isArray(v) ? v[0] : v);
    },
    onChangeEnd: (v: number[] | number): void => {
      onChangeEnd?.(Array.isArray(v) ? v[0] : v);
    },
    getValueLabel: getValueLabel ? ([v]) => getValueLabel(v) : undefined,
  };

  return (
    <SliderBase
      {...mergeProps(otherProps, baseProps)}
      ref={ref}
      orientation={orientation}
      styles={styles}
    >
      {({
        trackRef,
        inputRef,
        state,
        isInvalid,
        isValid,
        isReadOnly,
      }: SliderBaseChildArguments) => {
        return (
          <>
            <Gradation state={state} ranges={[0, 1]} values={gradation} />
            <SliderTrack
              state={state}
              isDisabled={state.isDisabled}
              isReadOnly={isReadOnly}
              isInvalid={isInvalid}
              isValid={isValid}
              orientation={orientation}
              styles={trackStyles}
            />
            <SliderThumb
              index={0}
              state={state}
              inputRef={inputRef}
              trackRef={trackRef}
              isDisabled={state.isDisabled}
              isReadOnly={isReadOnly}
              isInvalid={isInvalid}
              isValid={isValid}
              styles={thumbStyles}
              tokens={thumbTokens}
            />
          </>
        );
      }}
    </SliderBase>
  );
}

const _Slider = forwardRef(Slider);

const __Slider = Object.assign(_Slider as typeof _Slider, {
  displayName: 'Slider',
});

export { __Slider as Slider };
