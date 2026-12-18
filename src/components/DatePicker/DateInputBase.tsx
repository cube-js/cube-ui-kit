import { mergeRefs } from '@react-aria/utils';
import {
  CONTAINER_STYLES,
  ContainerStyleProps,
  mergeStyles,
  Styles,
  tasty,
} from '@tenphi/tasty';
import React, { useRef } from 'react';
import { useFocusRing } from 'react-aria';

import { mergeProps } from '../../utils/merge-props';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { getValidationMods } from '../../utils/resolve-validation-props';
import { extractStyles } from '../../utils/styles';
import {
  DEFAULT_INPUT_STYLES,
  INPUT_WRAPPER_STYLES,
} from '../TextInput/TextInputBase';
import {
  hasValidationIndicator,
  ValidationIndicator,
} from '../ValidationIndicator/ValidationIndicator';

import type { Props } from '../../types/props';
import type { ComponentBaseProps } from '../../utils/component-base-props';

const DateInputWrapperElement = tasty({
  qa: 'DateInputWrapper',
  role: 'presentation',
  // The input wrapper's grid, so the segments take the free space and the
  // suffix sits at the right edge. Their column is `1fr`, not `1sf`: date
  // segments can't shrink, so the box is never narrower than its content.
  styles: mergeStyles(INPUT_WRAPPER_STYLES, {
    gridColumns: { '': '1fr', suffix: '1fr max-content' },
  }),
});

const DateInputElement = tasty({
  role: 'presentation',
  styles: mergeStyles(DEFAULT_INPUT_STYLES, {
    height: {
      '': '($size-md - 2bw)',
      'size=small': '($size-sm - 2bw)',
      'size=large': '($size-lg - 2bw)',
    },
    display: 'flex',
    flow: 'row',
    placeItems: 'center start',
  }),
});

interface CubeDateAtomInputProps
  extends ComponentBaseProps, ContainerStyleProps {
  qa?: string;
  inputType?: string;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  children?: React.ReactNode;
  fieldProps?: Props;
  style?: React.CSSProperties;
  disableFocusRing?: boolean;
  autoFocus?: boolean;
  styles?: Styles;
  inputStyles?: Styles;
  size?: 'small' | 'medium' | 'large' | (string & {});
  isInvalid?: boolean;
  isValid?: boolean;
  isLoading?: boolean;
  suffix?: React.ReactNode;
  /** The input box, the picker's own element. */
  wrapperRef?: React.Ref<HTMLDivElement>;
  /** A click anywhere on the input, its padding included. */
  onInputClick?: () => void;
}

function DateInputBase(props: CubeDateAtomInputProps, ref) {
  let inputRef = useRef(null);
  let {
    qa,
    inputType,
    isDisabled,
    isReadOnly,
    inputStyles,
    children,
    fieldProps,
    disableFocusRing,
    autoFocus,
    isInvalid,
    isValid,
    isLoading,
    size = 'medium',
    suffix,
    wrapperRef,
    onInputClick,
  } = props;

  let styles = extractStyles(props, CONTAINER_STYLES);

  let { focusProps, isFocused } = useFocusRing({
    isTextInput: true,
    within: true,
    autoFocus,
  });

  const showValidationIndicator = hasValidationIndicator({
    isInvalid,
    isValid,
    isLoading,
  });

  return (
    <DateInputWrapperElement
      {...pickBaseCustomizationProps(props)}
      ref={wrapperRef}
      qa={qa || 'DateTimeInput'}
      styles={styles}
      data-size={size}
      data-input-type={inputType ? inputType : 'datetimeinput'}
      mods={{
        disabled: isDisabled,
        readonly: !!isReadOnly,
        focused: isFocused && !disableFocusRing,
        ...getValidationMods({ isInvalid, isValid }),
        suffix: showValidationIndicator || !!suffix,
        ...props.mods,
      }}
      {...mergeProps(fieldProps, focusProps)}
      // oxlint-disable-next-line tasty/no-style-prop -- forwards caller styles alongside React Aria's field styles
      style={{ ...fieldProps?.style, ...props.style }}
      // For a dialog kept mounted while closed, which focuses the field's
      // first segment on every open, as `Button` marks itself.
      {...(autoFocus ? { 'data-autofocus': '' } : undefined)}
    >
      <div data-element="Contents" role="presentation">
        <DateInputElement
          ref={mergeRefs(ref, inputRef)}
          data-size={size}
          role="presentation"
          styles={inputStyles}
          onClick={onInputClick}
        >
          {children}
        </DateInputElement>
      </div>
      {showValidationIndicator || suffix ? (
        <div data-element="Suffix">
          <ValidationIndicator
            isInvalid={isInvalid}
            isValid={isValid}
            isLoading={isLoading}
          />
          {suffix}
        </div>
      ) : null}
    </DateInputWrapperElement>
  );
}

const _DateInputBase = React.forwardRef(DateInputBase);

_DateInputBase.displayName = 'DateInputBase';

export { _DateInputBase as DateInputBase };
