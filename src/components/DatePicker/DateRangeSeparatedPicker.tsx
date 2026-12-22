import { isSameDay } from '@internationalized/date';
import { FocusableRef } from '@react-types/shared';
import { Styles, tasty } from '@tenphi/tasty';
import { forwardRef, ReactElement, RefObject, useRef } from 'react';
import {
  AriaDateRangePickerProps,
  DateValue,
  Placement,
  useDatePicker,
  useDateRangePicker,
  useFocusRing,
} from 'react-aria';
import { useDatePickerState, useDateRangePickerState } from 'react-stately';

import { useI18n } from '../../i18n/use-i18n';
import { FieldBaseProps } from '../../types/form';
import {
  FieldLayoutStyleProps,
  splitFieldLayout,
} from '../../utils/field-layout';
import { mergeProps } from '../../utils/merge-props';
import { withOverlayKeys } from '../../utils/overlay-key-propagation';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { wrapWithField } from '../../utils/wrap-with-field';
import { Calendar } from '../Calendar/Calendar';
import { Dialog } from '../Dialog/Dialog';
import { DialogTrigger } from '../Dialog/DialogTrigger';
import { useFieldProps } from '../Form/use-field/use-field-props';

import { DateInputBase } from './DateInputBase';
import { DatePickerButton } from './DatePickerButton';
import { DatePickerElement } from './DatePickerElement';
import { DatePickerInput } from './DatePickerInput';
import { DEFAULT_DATE_PROPS } from './props';
import { TimeInput } from './TimeInput';
import { DateFieldBase } from './types';
import { useFocusManagerRef } from './utils';

import type { ComponentBaseProps } from '../../utils/component-base-props';

const DateRangeDash = tasty({
  'aria-hidden': 'true',
  'data-qa': 'DateRangeDash',
  children: '–',
  styles: {
    padding: '0 .5x',
    color: '#dark-03',
  },
});

// The start box and its dash wrap as one, so a row never starts with the dash.
const DateRangeStart = tasty({
  qa: 'DateRangeStart',
  styles: {
    display: 'flex',
    placeItems: 'center',
  },
});

export interface CubeDateRangeSeparatedPickerProps<
  T extends DateValue = DateValue,
>
  extends
    Omit<
      AriaDateRangePickerProps<T>,
      'errorMessage' | 'form' | 'name' | keyof DateFieldBase<T>
    >,
    ComponentBaseProps,
    FieldLayoutStyleProps,
    DateFieldBase<T>,
    FieldBaseProps<{ start: T; end: T } | null | undefined> {
  wrapperStyles?: Styles;
  inputStyles?: Styles;
  styles?: Styles;
  size?: 'small' | 'medium' | 'large' | (string & {});
  maxVisibleMonths?: number;
  shouldFlip?: boolean;
  /**
   * The ref of the element the popover should visually attach itself to.
   * Defaults to the field wrapper.
   *
   * Forwarded to `DialogTrigger`, so the anchor also becomes what outside-click
   * dismissal treats as the trigger.
   */
  targetRef?: RefObject<HTMLElement | null>;
  /**
   * Placement of the popover relative to the anchor.
   * Accepts React Aria's `Placement` strings (e.g. `'bottom start'`,
   * `'top start'`, `'right top'`, `'left top'`).
   * @default 'bottom right'
   */
  placement?: Placement;
  useLocale?: boolean;
}

function DateRangeSeparatedPicker<T extends DateValue>(
  rawProps: CubeDateRangeSeparatedPickerProps<T>,
  ref: FocusableRef<HTMLElement>,
) {
  const { t } = useI18n();

  let props = useFieldProps(rawProps, {
    defaultValidationTrigger: 'onBlur',
  });
  props = Object.assign({}, DEFAULT_DATE_PROPS, props, {
    // React Aria holds every key after this handler: let `Escape` and `Tab`
    // reach an overlay around the field, as from a text field.
    onKeyDown: withOverlayKeys(props.onKeyDown),
  });

  // `wrapperStyles` styles the same box as `styles` and wins over it.
  const fieldLayout = splitFieldLayout(props, {
    overStyles: props.wrapperStyles,
  });
  const styles = fieldLayout.styles;

  let {
    qa,
    size,
    placeholderValue,
    isDisabled,
    isInvalid,
    isValid,
    useLocale: useLocaleProp,
    autoFocus,
  } = props;
  let targetRef = useRef<HTMLDivElement>(null);

  let state = useDateRangePickerState({
    ...props,
  });

  // Takes a day or a time changed in an end's popover. That end's own state has
  // already joined the two, so `value` is complete.
  function changeEnd(part: 'start' | 'end', value: DateValue | null) {
    const previous = state.value[part];
    const other = state.value[part === 'start' ? 'end' : 'start'];
    const isNewDay = value && !(previous && isSameDay(previous, value));
    const isPastOther =
      value &&
      other &&
      (part === 'start' ? value.compare(other) > 0 : value.compare(other) < 0);

    // A day past the other end takes that end along. An end with no time yet got
    // a default one, so on the same day it takes the other end's instead. A new
    // time moves nothing: each typed digit reports one, so the "1" of "18" would
    // move the other end.
    if (isNewDay && isPastOther) {
      const hasTime = !!(part === 'start' ? startState : endState).timeValue;
      const both = !hasTime && isSameDay(value, other) ? other : value;

      state.setValue({ start: both, end: both });
    } else {
      state.setDateTime(part, value);
    }
  }

  let startDateProps = {
    ...props,
    onChange: (value: DateValue | null) => changeEnd('start', value),
    validate: undefined,
    value: state.value?.start,
    defaultValue: props.defaultValue?.start,
  };
  let endDateProps = {
    ...props,
    onChange: (value: DateValue | null) => changeEnd('end', value),
    validate: undefined,
    value: state.value?.end,
    defaultValue: props.defaultValue?.end,
  };
  let startState = useDatePickerState(startDateProps);
  let endState = useDatePickerState(endDateProps);

  let startFocusRingProps = useFocusRing({
    within: true,
    isTextInput: true,
    autoFocus,
  });
  let startFocusProps = useFocusRing({
    within: false,
    isTextInput: false,
    autoFocus,
  });
  let endFocusRingProps = useFocusRing({
    within: true,
    isTextInput: true,
    autoFocus,
  });
  let endFocusProps = useFocusRing({
    within: false,
    isTextInput: false,
    autoFocus,
  });

  useFocusManagerRef(ref, targetRef);

  let { groupProps, labelProps, startFieldProps, endFieldProps } =
    useDateRangePicker(props, state, targetRef);

  let startProps = useDatePicker(startDateProps, startState, targetRef);
  let endProps = useDatePicker(endDateProps, endState, targetRef);

  let placeholder: DateValue | undefined = placeholderValue ?? undefined;
  let timePlaceholder =
    placeholder && 'hour' in placeholder ? placeholder : undefined;
  let timeMinValue =
    props.minValue && 'hour' in props.minValue ? props.minValue : undefined;
  let timeMaxValue =
    props.maxValue && 'hour' in props.maxValue ? props.maxValue : undefined;
  let timeGranularity =
    state.granularity === 'hour' ||
    state.granularity === 'minute' ||
    state.granularity === 'second'
      ? state.granularity
      : undefined;
  let showTimeField = !!timeGranularity;

  // let visibleMonths = useVisibleMonths(maxVisibleMonths);

  const component = (
    <DatePickerElement
      {...pickBaseCustomizationProps(props)}
      mods={props.mods}
      ref={targetRef}
      {...groupProps}
      styles={styles}
      qa={qa || 'DateRangeSeparatedPicker'}
      data-input-type="daterangeseparatedpicker"
    >
      <DateRangeStart>
        <DateInputBase
          autoFocus={autoFocus}
          inputStyles={props.inputStyles}
          disableFocusRing={startFocusProps.isFocused}
          isDisabled={isDisabled}
          isReadOnly={props.isReadOnly}
          isInvalid={isInvalid}
          isValid={isValid}
          size={size}
          {...startFocusRingProps.focusProps}
          suffix={
            <DialogTrigger
              hideArrow
              type="popover"
              placement={props.placement ?? 'bottom right'}
              targetRef={props.targetRef ?? targetRef}
              isOpen={startState.isOpen}
              shouldFlip={props.shouldFlip}
              onOpenChange={startState.setOpen}
            >
              <DatePickerButton
                size={size}
                {...mergeProps(
                  startProps.buttonProps,
                  startFocusProps.focusProps,
                )}
                // After React Aria's props, whose "Calendar" would replace it:
                // the two buttons need different names.
                aria-label={t(
                  'datePicker.showStartCalendar',
                  'Show calendar for the start date',
                )}
                isDisabled={isDisabled}
              />
              <Dialog
                {...startProps.dialogProps}
                width="max-content"
                overflow="auto"
              >
                <Calendar
                  {...startProps.calendarProps}
                  defaultFocusedValue={
                    state.value?.start ||
                    state.value?.end ||
                    startProps.calendarProps.defaultFocusedValue
                  }
                  selectedRange={
                    state.value?.start && state.value?.end
                      ? { start: state.value.start, end: state.value.end }
                      : undefined
                  }
                />
                {showTimeField && (
                  <TimeInput
                    label={t('datePicker.time', 'Time')}
                    isReadOnly={props.isReadOnly}
                    value={startState.timeValue}
                    placeholderValue={timePlaceholder}
                    granularity={timeGranularity}
                    minValue={timeMinValue}
                    maxValue={timeMaxValue}
                    hourCycle={props.hourCycle}
                    hideTimeZone={props.hideTimeZone}
                    isDisabled={isDisabled}
                    onChange={startState.setTimeValue}
                  />
                )}
              </Dialog>
            </DialogTrigger>
          }
        >
          <DatePickerInput useLocale={useLocaleProp} {...startFieldProps} />
        </DateInputBase>
        <DateRangeDash />
      </DateRangeStart>
      <DateInputBase
        inputStyles={props.inputStyles}
        disableFocusRing={endFocusProps.isFocused}
        isDisabled={isDisabled}
        isReadOnly={props.isReadOnly}
        isInvalid={isInvalid}
        isValid={isValid}
        size={size}
        {...endFocusRingProps.focusProps}
        suffix={
          <DialogTrigger
            hideArrow
            type="popover"
            placement={props.placement ?? 'bottom right'}
            targetRef={props.targetRef ?? targetRef}
            isOpen={endState.isOpen}
            shouldFlip={props.shouldFlip}
            onOpenChange={endState.setOpen}
          >
            <DatePickerButton
              size={size}
              {...mergeProps(endFocusProps.focusProps, endProps.buttonProps)}
              aria-label={t(
                'datePicker.showEndCalendar',
                'Show calendar for the end date',
              )}
              isDisabled={isDisabled}
            />
            <Dialog
              {...endProps.dialogProps}
              width="max-content"
              overflow="auto"
            >
              <Calendar
                {...endProps.calendarProps}
                defaultFocusedValue={
                  state.value?.end ||
                  state.value?.start ||
                  endProps.calendarProps.defaultFocusedValue
                }
                selectedRange={
                  state.value?.start && state.value?.end
                    ? { start: state.value.start, end: state.value.end }
                    : undefined
                }
              />
              {showTimeField && (
                <TimeInput
                  label={t('datePicker.time', 'Time')}
                  isReadOnly={props.isReadOnly}
                  value={endState.timeValue}
                  placeholderValue={timePlaceholder}
                  granularity={timeGranularity}
                  minValue={timeMinValue}
                  maxValue={timeMaxValue}
                  hourCycle={props.hourCycle}
                  hideTimeZone={props.hideTimeZone}
                  isDisabled={isDisabled}
                  onChange={endState.setTimeValue}
                />
              )}
            </Dialog>
          </DialogTrigger>
        }
      >
        <DatePickerInput useLocale={useLocaleProp} {...endFieldProps} />
      </DateInputBase>
    </DatePickerElement>
  );

  return wrapWithField(component, {
    ...props,
    ...fieldLayout.field,
    labelProps: mergeProps(props.labelProps, labelProps),
  });
}

const _DateRangeSeparatedPicker = forwardRef(DateRangeSeparatedPicker) as <
  T extends DateValue,
>(
  props: CubeDateRangeSeparatedPickerProps<T> & {
    ref?: FocusableRef<HTMLElement>;
  },
) => ReactElement;

(_DateRangeSeparatedPicker as any).displayName = 'DateRangeSeparatedPicker';

export { _DateRangeSeparatedPicker as DateRangeSeparatedPicker };
