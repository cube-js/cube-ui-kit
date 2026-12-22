import { useFocusableRef } from '@react-spectrum/utils';
import { FocusableRef, FocusableRefValue } from '@react-types/shared';
import { tasty } from '@tenphi/tasty';
import {
  ForwardedRef,
  forwardRef,
  ForwardRefRenderFunction,
  ReactElement,
  ReactNode,
  RefObject,
  useMemo,
  useRef,
} from 'react';
import { useNumberFormatter, useSlider } from 'react-aria';
import { useSliderState } from 'react-stately';

import { splitFieldLayout } from '../../utils/field-layout';
import { mergeProps } from '../../utils/merge-props';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { getValidationMods } from '../../utils/resolve-validation-props';
import { wrapWithField } from '../../utils/wrap-with-field';
import { useFieldProps } from '../Form/use-field/use-field-props';
import { Text } from '../Text/Text';

import { SliderControlsElement, SliderElement } from './elements';

import type { SliderState } from 'react-stately';
import type { CubeSliderBaseProps } from './types';

export interface SliderBaseChildArguments {
  inputRef: RefObject<HTMLInputElement | null>;
  trackRef: RefObject<HTMLElement | null>;
  state: SliderState;
  /** Resolved validation state. It is only known here, after `useFieldProps` merged the form state in. */
  isInvalid?: boolean;
  isValid?: boolean;
  /** Resolved the same way: the slider's own or its form's. */
  isReadOnly?: boolean;
}

export interface SliderBaseProps<T = number[]> extends Omit<
  CubeSliderBaseProps<T>,
  'field'
> {
  field?: CubeSliderBaseProps<number | number[]>['field'];
  children: (opts: SliderBaseChildArguments) => ReactNode;
  /** Two thumbs: a `null` value then shows both at `minValue`. */
  isRange?: boolean;
}

const LabelValueElement = tasty(Text, {
  styles: {
    display: 'block',
    textAlign: 'right',
    // Fits the longest value label, so the label doesn't resize while dragging.
    width: '$slider-value-width $slider-value-width initial',
  },
});

const ignore = () => {};

/**
 * A state whose values can't change. The thumbs move them through these
 * methods, by key, by drag and by a press on the track, so ignoring them fixes
 * the values while the thumbs stay focusable. A drag never starts either, so
 * it neither shows nor ends in `onChangeEnd`.
 */
function lockSliderState(state: SliderState): SliderState {
  return {
    ...state,
    setThumbValue: ignore,
    setThumbPercent: ignore,
    incrementThumb: ignore,
    decrementThumb: ignore,
    setThumbDragging: ignore,
  };
}

function SliderBase(
  allProps: SliderBaseProps,
  ref: FocusableRef<HTMLDivElement>,
) {
  // `null` is a controlled empty value, as for every other field: the thumbs
  // sit at `minValue`. React Stately reads `null` as uncontrolled, so a reset
  // to `null` would switch the slider back and warn.
  const emptyValue = Array(allProps.isRange ? 2 : 1).fill(
    allProps.minValue ?? 0,
  );

  let props = useFieldProps(allProps, {
    defaultValidationTrigger: 'onChange',
    valuePropsMapper: ({ value, onChange }) => ({
      // A form holds a single slider's value as a number. Keep it one, so
      // React Stately hands `onChange` a number too.
      value:
        value != null ? value : allProps.isRange ? emptyValue : emptyValue[0],
      onChange: onChange,
    }),
  });

  let {
    labelPosition,
    label,
    extra,
    styles,
    isRequired,
    message,
    description,
    requiredMark,
    labelSuffix,
    labelStyles,
    necessityIndicator,
    gradation,
    isDisabled,
    isReadOnly,
    isInvalid,
    isValid,
    inputStyles,
    minValue = 0,
    maxValue = 100,
    formatOptions,
    getValueLabel,
    onChange,
    onChangeEnd,
    children,
    showValueLabel = true,
    orientation: formOrientation,
    form,
    labelProps: userLabelProps,
  } = props;

  let orientation = allProps.orientation || 'horizontal';

  // `Math.abs(Math.sign(a) - Math.sign(b)) === 2` is true if the values have a different sign.
  let alwaysDisplaySign =
    Math.abs(Math.sign(minValue) - Math.sign(maxValue)) === 2;
  if (alwaysDisplaySign) {
    if (formatOptions != null) {
      if (!('signDisplay' in formatOptions)) {
        formatOptions = {
          ...formatOptions,
          signDisplay: 'exceptZero',
        };
      }
    } else {
      formatOptions = { signDisplay: 'exceptZero' };
    }
  }

  const formatter = useNumberFormatter(formatOptions);

  const ariaProps = {
    ...props,
    value: props.value === null ? emptyValue : props.value,
  };

  let state = useSliderState({
    ...ariaProps,
    orientation,
    numberFormatter: formatter,
    minValue,
    maxValue,
  });

  // Before `useSlider`, which files the slider's data under the state object
  // its thumbs look it up by.
  if (isReadOnly) state = lockSliderState(state);

  const trackRef = useRef<HTMLElement>(null);

  let { groupProps, trackProps, labelProps, outputProps } = useSlider(
    ariaProps,
    state,
    trackRef,
  );

  const inputRef = useRef<HTMLInputElement>(null);

  let domRef = useFocusableRef(ref as any, inputRef);

  let displayValue = '';
  let maxLabelLength = 0;

  if (typeof getValueLabel === 'function') {
    displayValue = getValueLabel(state.values);
    switch (state.values.length) {
      case 1:
        maxLabelLength = Math.max(
          getValueLabel([minValue]).length,
          getValueLabel([maxValue]).length,
        );
        break;
      case 2:
        // Try all possible combinations of min and max values.
        maxLabelLength = Math.max(
          getValueLabel([minValue, minValue]).length,
          getValueLabel([minValue, maxValue]).length,
          getValueLabel([maxValue, minValue]).length,
          getValueLabel([maxValue, maxValue]).length,
        );
        break;
      default:
        throw new Error('Only sliders with 1 or 2 handles are supported!');
    }
  } else {
    maxLabelLength = Math.max(
      [...formatter.format(minValue)].length,
      [...formatter.format(maxValue)].length,
    );
    switch (state.values.length) {
      case 1:
        displayValue = state.getThumbValueLabel(0);
        break;
      case 2:
        // This should really use the NumberFormat#formatRange proposal...
        // https://github.com/tc39/ecma402/issues/393
        // https://github.com/tc39/proposal-intl-numberformat-v3#formatrange-ecma-402-393
        displayValue = `${state.getThumbValueLabel(
          0,
        )} – ${state.getThumbValueLabel(1)}`;
        maxLabelLength =
          3 +
          2 *
            Math.max(
              maxLabelLength,
              [...formatter.format(minValue)].length,
              [...formatter.format(maxValue)].length,
            );
        break;
      default:
        throw new Error('Only sliders with 1 or 2 handles are supported!');
    }
  }

  extra =
    extra != null || !showValueLabel ? (
      extra
    ) : (
      <LabelValueElement
        {...outputProps}
        tokens={
          maxLabelLength
            ? { '$slider-value-width': `${maxLabelLength + 1}ch` }
            : undefined
        }
      >
        {displayValue}
      </LabelValueElement>
    );

  const mods = useMemo(
    () => ({
      'side-label': labelPosition === 'side',
      horizontal: orientation === 'horizontal',
      readonly: isReadOnly,
      ...getValidationMods({ isInvalid, isValid }),
    }),
    [labelPosition, orientation, isReadOnly, isInvalid, isValid],
  );

  const fieldLayout = splitFieldLayout(props);

  styles = fieldLayout.styles;

  const sliderField = (
    <SliderElement
      {...pickBaseCustomizationProps(props)}
      qa={props.qa}
      ref={domRef}
      {...groupProps}
      // `useSlider` seeds the group id once; the current id follows the form
      // binding, and the label points at it.
      id={props.id ?? groupProps.id}
      mods={{ ...mods, ...props.mods }}
      styles={styles}
      data-input-type="slider"
    >
      <SliderControlsElement {...trackProps} ref={trackRef} mods={mods}>
        {children({
          trackRef,
          inputRef,
          state,
          isInvalid,
          isValid,
          isReadOnly,
        })}
      </SliderControlsElement>
    </SliderElement>
  );

  return wrapWithField(sliderField, {
    ...props,
    ...fieldLayout.field,
    extra,
    labelProps: mergeProps(labelProps, userLabelProps),
  });
}

// Preserve the existing FocusableRef wrapper contract. The cast keeps the
// props as declared, since `forwardRef`'s `Omit<…, 'ref'>` loses required
// `children`; migrate this wrapper with its public declaration fixtures.
const _SliderBase = forwardRef(
  SliderBase as ForwardRefRenderFunction<
    FocusableRefValue<HTMLDivElement>,
    any
  >,
) as unknown as (
  props: SliderBaseProps & { ref?: FocusableRef<HTMLDivElement> },
) => ReactElement;

(_SliderBase as any).displayName = 'SliderBase';

export { _SliderBase as SliderBase };
export { useSlider };
