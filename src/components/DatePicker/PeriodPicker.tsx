import { FocusableRef } from '@react-types/shared';
import { Styles, tasty } from '@tenphi/tasty';
import { forwardRef, ReactElement, RefObject, useId, useRef } from 'react';
import {
  AriaDatePickerProps,
  DateValue,
  Placement,
  useDatePicker,
  useFocusRing,
  useLocale,
} from 'react-aria';
import { useDatePickerState } from 'react-stately';

import { useI18n } from '../../i18n/use-i18n';
import { FieldBaseProps } from '../../types/form';
import {
  FieldLayoutStyleProps,
  splitFieldLayout,
} from '../../utils/field-layout';
import { mergeProps } from '../../utils/merge-props';
import { withOverlayKeys } from '../../utils/overlay-key-propagation';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { mergeStyleLayers } from '../../utils/styles';
import { wrapWithField } from '../../utils/wrap-with-field';
import { Calendar } from '../Calendar/Calendar';
import { PeriodCalendar } from '../Calendar/PeriodCalendar';
import { Dialog } from '../Dialog/Dialog';
import { DialogTrigger } from '../Dialog/DialogTrigger';
import { useFieldProps } from '../Form/use-field/use-field-props';

import { DateInputBase } from './DateInputBase';
import { DatePickerButton } from './DatePickerButton';
import { formatPeriod, PickerType, snapToPeriod } from './period';
import { useFocusManagerRef } from './utils';

import type { ComponentBaseProps } from '../../utils/component-base-props';

const PeriodValueElement = tasty({
  qa: 'PeriodPickerValue',
  styles: {
    preset: 't3',
    width: 'max 100%',
    whiteSpace: 'nowrap',
    textOverflow: 'ellipsis',
    overflow: 'hidden',
    color: {
      '': '#dark',
      placeholder: '#dark.30',
      disabled: '#dark.30',
    },
  },
});

export interface CubePeriodPickerProps<T extends DateValue = DateValue>
  extends
    Omit<
      AriaDatePickerProps<T>,
      'errorMessage' | 'granularity' | 'form' | 'name'
    >,
    ComponentBaseProps,
    FieldLayoutStyleProps,
    FieldBaseProps<T | null | undefined> {
  /** Which period the picker selects. Set by the concrete picker components. */
  picker?: PickerType;
  wrapperStyles?: Styles;
  inputStyles?: Styles;
  triggerStyles?: Styles;
  styles?: Styles;
  size?: 'small' | 'medium' | 'large' | (string & {});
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
  /** Placeholder shown when no value is selected. */
  placeholder?: string;
  /** Override how the selected value is rendered as text. */
  formatValue?: (date: DateValue, picker: PickerType, locale: string) => string;
}

const INPUT_STYLES: Styles = { cursor: 'pointer' };
const INERT_INPUT_STYLES: Styles = { cursor: 'default' };

function PeriodPickerImpl<T extends DateValue>(
  rawProps: CubePeriodPickerProps<T>,
  ref: FocusableRef<HTMLElement>,
) {
  const { t } = useI18n();

  let props = useFieldProps(rawProps, {
    defaultValidationTrigger: 'onBlur',
  });
  props = {
    ...props,
    // React Aria holds every key after this handler: let `Escape` and `Tab`
    // reach an overlay around the field, as from a text field.
    onKeyDown: withOverlayKeys(props.onKeyDown),
  };

  // `wrapperStyles` styles the same box as `styles` and wins over it.
  const { styles, field } = splitFieldLayout(props, {
    overStyles: props.wrapperStyles,
  });

  let {
    qa,
    size,
    picker = 'month',
    placeholder,
    formatValue,
    isDisabled,
    isReadOnly,
    isInvalid,
    isValid,
    autoFocus,
  } = props;

  let defaultPlaceholder: Record<PickerType, string> = {
    week: t('datePicker.selectWeek', 'Select week'),
    month: t('datePicker.selectMonth', 'Select month'),
    quarter: t('datePicker.selectQuarter', 'Select quarter'),
    year: t('datePicker.selectYear', 'Select year'),
  };

  let { locale } = useLocale();
  let targetRef = useRef<HTMLDivElement>(null);
  let pickerState = useDatePickerState({
    ...props,
    granularity: 'day',
    shouldCloseOnSelect: true,
  });
  let { isOpen } = pickerState;

  // On the state, not the button: React Aria also opens it on Alt+Down and
  // Alt+Up, and a read-only button keeps focus.
  let setOpen = (next: boolean) => {
    if (next && (isDisabled || isReadOnly)) return;

    pickerState.setOpen(next);
  };
  let state = { ...pickerState, setOpen };

  let domRef = useRef<HTMLDivElement>(null);

  useFocusManagerRef(ref, domRef);

  let { isFocused: isFocusedButton, focusProps: focusPropsButton } =
    useFocusRing({
      within: false,
      isTextInput: false,
      autoFocus,
    });

  let { groupProps, labelProps, buttonProps, dialogProps, calendarProps } =
    useDatePicker({ ...props, granularity: 'day' }, state, targetRef);

  let handleSelect = (date: DateValue) => {
    state.setValue(snapToPeriod(date, picker, locale));
    setOpen(false);
  };

  let displayText = state.value
    ? (formatValue ?? formatPeriod)(state.value, picker, locale)
    : (placeholder ?? defaultPlaceholder[picker]);

  // The value is rendered as text rather than editable segments, so the trigger
  // has to point at it to announce the current selection.
  let valueId = useId();

  const panel =
    picker === 'week' ? (
      <Calendar
        {...calendarProps}
        autoFocus
        pickerMode="week"
        isDisabled={isDisabled}
        onChange={handleSelect}
      />
    ) : (
      <PeriodCalendar
        autoFocus
        picker={picker}
        value={calendarProps.value}
        minValue={calendarProps.minValue}
        maxValue={calendarProps.maxValue}
        isDateUnavailable={calendarProps.isDateUnavailable}
        // It has no read-only state of its own, and may be open already.
        isDisabled={isDisabled || isReadOnly}
        onChange={handleSelect}
      />
    );

  const component = (
    <DateInputBase
      {...pickBaseCustomizationProps(props)}
      mods={props.mods}
      ref={targetRef}
      wrapperRef={domRef}
      qa={qa || 'PeriodPicker'}
      inputType="datepicker"
      styles={styles}
      inputStyles={mergeStyleLayers(
        isDisabled || isReadOnly ? INERT_INPUT_STYLES : INPUT_STYLES,
        props.inputStyles,
      )}
      disableFocusRing={isFocusedButton}
      // The whole input shows the pointer, so a press anywhere on it opens,
      // not only one on the text.
      onInputClick={() => setOpen(true)}
      isDisabled={isDisabled}
      isReadOnly={isReadOnly}
      isInvalid={isInvalid}
      isValid={isValid}
      size={size}
      fieldProps={groupProps}
      suffix={
        <DialogTrigger
          hideArrow
          type="popover"
          placement={props.placement ?? 'bottom right'}
          targetRef={props.targetRef ?? targetRef}
          isOpen={isOpen}
          shouldFlip={props.shouldFlip}
          onOpenChange={setOpen}
        >
          <DatePickerButton
            size={size}
            {...mergeProps(buttonProps, focusPropsButton)}
            aria-describedby={valueId}
            // Over React Aria's own `isDisabled`, which read-only sets too.
            // See `DatePickerButton`.
            isDisabled={isDisabled}
            isReadOnly={isReadOnly}
            styles={props.triggerStyles}
          />
          <Dialog {...dialogProps} width="max-content" overflow="auto">
            {panel}
          </Dialog>
        </DialogTrigger>
      }
    >
      <PeriodValueElement
        id={valueId}
        mods={{ placeholder: !state.value, disabled: isDisabled }}
      >
        {displayText}
      </PeriodValueElement>
    </DateInputBase>
  );

  return wrapWithField(component, {
    ...props,
    ...field,
    labelProps: mergeProps(props.labelProps, labelProps),
  });
}

const _PeriodPicker = forwardRef(PeriodPickerImpl);

_PeriodPicker.displayName = 'PeriodPicker';

export const PeriodPicker = _PeriodPicker as <T extends DateValue = DateValue>(
  props: CubePeriodPickerProps<T> & { ref?: FocusableRef<HTMLElement> },
) => ReactElement | null;
