import { createCalendar } from '@internationalized/date';
import { FocusableRef } from '@react-types/shared';
import { Styles } from '@tenphi/tasty';
import { forwardRef, useRef } from 'react';
import {
  AriaDateFieldProps,
  DateValue,
  useDateField,
  useLocale,
} from 'react-aria';
import { useDateFieldState } from 'react-stately';

import { FieldBaseProps } from '../../types/form';
import {
  FieldLayoutStyleProps,
  splitFieldLayout,
} from '../../utils/field-layout';
import { mergeProps } from '../../utils/merge-props';
import { withOverlayKeys } from '../../utils/overlay-key-propagation';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { wrapWithField } from '../../utils/wrap-with-field';
import { useFieldProps } from '../Form/use-field/use-field-props';

import { DateInputBase } from './DateInputBase';
import { DatePickerSegment } from './DatePickerSegment';
import { parseAbsoluteDate } from './parse-date';
import { DEFAULT_DATE_PROPS } from './props';
import {
  formatSegments,
  useFocusManagerRef,
  useLatestConfirmPlaceholder,
} from './utils';

import type { ReactElement, Ref } from 'react';
import type { ComponentBaseProps } from '../../utils/component-base-props';

export interface CubeDateInputProps<T extends DateValue = DateValue>
  extends
    Omit<AriaDateFieldProps<T>, 'errorMessage' | 'form' | 'name'>,
    ComponentBaseProps,
    FieldLayoutStyleProps,
    FieldBaseProps<T | null | undefined> {
  wrapperStyles?: Styles;
  inputStyles?: Styles;
  styles?: Styles;
  size?: 'small' | 'medium' | 'large' | (string & {});
  useLocale?: boolean;
}

function DateInput<T extends DateValue>(
  rawProps: CubeDateInputProps<T>,
  ref: FocusableRef<HTMLElement>,
) {
  let props = useFieldProps(rawProps, {
    defaultValidationTrigger: 'onBlur',
    valuePropsMapper: ({ value, onChange }) => ({
      value: typeof value === 'string' ? parseAbsoluteDate(value) : value,
      onChange,
    }),
  });
  props = Object.assign({}, DEFAULT_DATE_PROPS, props, {
    // React Aria holds every key after this handler: let `Escape` and `Tab`
    // reach an overlay around the field, as from a text field.
    onKeyDown: withOverlayKeys(props.onKeyDown),
  });

  let {
    qa,
    autoFocus,
    isDisabled,
    inputStyles,
    wrapperStyles,
    isReadOnly,
    isRequired,
    isValid,
    size = 'medium',
    useLocale: useLocaleProp,
  } = props;

  // `wrapperStyles` styles the same box as `styles` and wins over it.
  const { styles, field } = splitFieldLayout(props, {
    overStyles: wrapperStyles,
  });

  let domRef = useRef<HTMLDivElement>(null);

  useFocusManagerRef(ref, domRef);
  let { locale } = useLocale();
  let state = useLatestConfirmPlaceholder(
    useDateFieldState({
      ...props,
      locale: useLocaleProp ? locale : 'en-US',
      createCalendar,
    }),
  );

  if (useLocaleProp == null) {
    state.segments = formatSegments(state.segments);
  }

  let fieldRef = useRef(null);
  let { labelProps, fieldProps } = useDateField(props, state, fieldRef);

  const component = (
    <DateInputBase
      {...pickBaseCustomizationProps(props)}
      mods={props.mods}
      ref={fieldRef}
      wrapperRef={domRef}
      qa={qa || 'DateInput'}
      inputType="dateinput"
      size={size}
      fieldProps={fieldProps}
      isDisabled={isDisabled}
      isReadOnly={isReadOnly}
      autoFocus={autoFocus}
      isInvalid={state.isInvalid}
      isValid={isValid}
      styles={styles}
      inputStyles={inputStyles}
    >
      {state.segments.map((segment, i) => (
        <DatePickerSegment
          key={i}
          segment={segment}
          state={state}
          isDisabled={isDisabled}
          isReadOnly={isReadOnly}
          isRequired={isRequired}
        />
      ))}
    </DateInputBase>
  );

  return wrapWithField(component, {
    ...props,
    ...field,
    labelProps: mergeProps(props.labelProps, labelProps),
  });
}

/**
 * DateInputs allow users to enter and edit date and time values using a keyboard.
 * Each part of a date value is displayed in an individually editable segment.
 */
const _DateInput = forwardRef(DateInput) as <T extends DateValue = DateValue>(
  props: CubeDateInputProps<T> & { ref?: Ref<HTMLElement> },
) => ReactElement | null;

(_DateInput as any).displayName = 'DateInput';

export { _DateInput as DateInput };
