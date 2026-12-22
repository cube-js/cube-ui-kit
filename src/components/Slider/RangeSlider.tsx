import { forwardRef, useRef } from 'react';

import { Gradation } from './Gradation';
import { SliderBase, SliderBaseChildArguments } from './SliderBase';
import { SliderThumb } from './SliderThumb';
import { SliderTrack } from './SliderTrack';

import type { FocusableRef } from '@react-types/shared';
import type { RangeValue } from '../../types';
import type { CubeSliderBaseProps } from './types';

export interface CubeRangeSliderProps extends CubeSliderBaseProps<
  RangeValue<number>
> {
  gradation?: string[];
}

const INTL_MESSAGES = {
  minimum: 'Minimum',
  maximum: 'Maximum',
};

function RangeSlider(
  props: CubeRangeSliderProps,
  ref: FocusableRef<HTMLDivElement>,
) {
  let { gradation, ...otherProps } = props;

  // The first thumb takes `SliderBase`'s `inputRef`, which the component ref's
  // `focus()` targets; the second thumb keeps its own.
  const maxThumbInputRef = useRef<HTMLInputElement>(null);

  return (
    <SliderBase
      ref={ref}
      {...(otherProps as CubeSliderBaseProps<number[]>)}
      isRange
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
              orientation={props.orientation}
            />
            <SliderThumb
              index={0}
              aria-label={INTL_MESSAGES['minimum']}
              state={state}
              inputRef={inputRef}
              trackRef={trackRef}
              isDisabled={state.isDisabled}
              isReadOnly={isReadOnly}
              isInvalid={isInvalid}
              isValid={isValid}
            />
            <SliderThumb
              index={1}
              aria-label={INTL_MESSAGES['maximum']}
              state={state}
              inputRef={maxThumbInputRef}
              trackRef={trackRef}
              isDisabled={state.isDisabled}
              isReadOnly={isReadOnly}
              isInvalid={isInvalid}
              isValid={isValid}
            />
          </>
        );
      }}
    </SliderBase>
  );
}

const _RangeSlider = forwardRef(RangeSlider);

const __RangeSlider = Object.assign(_RangeSlider as typeof _RangeSlider, {
  displayName: 'RangeSlider',
});

export { __RangeSlider as RangeSlider };
