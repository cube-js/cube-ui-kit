import { useFocusableRef } from '@react-spectrum/utils';
import { Styles, tasty } from '@tenphi/tasty';
import { forwardRef, ReactElement, useRef } from 'react';
import { AriaSwitchProps, useHover, useSwitch } from 'react-aria';
import { useToggleState } from 'react-stately';

import { useAutoTooltip } from '../../hooks/use-auto-tooltip';
import { mergeRefs } from '../../hooks/use-combined-refs';
import { useId } from '../../hooks/use-id';
import { LoadingIcon } from '../../icons/LoadingIcon';
import { FieldBaseProps, ToggleSelectionProps } from '../../types/form';
import {
  getDisabledElementProps,
  getInertInputProps,
} from '../../utils/disabled-props';
import {
  FieldLayoutStyleProps,
  splitFieldLayout,
} from '../../utils/field-layout';
import { useFocus } from '../../utils/interactions';
import { mergeProps } from '../../utils/merge-props';
import {
  castNullableIsSelected,
  WithNullableSelected,
} from '../../utils/nullable-value';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { getValidationMods } from '../../utils/resolve-validation-props';
import { wrapWithField } from '../../utils/wrap-with-field';
import { useFieldProps } from '../Form/use-field/use-field-props';
import { HiddenInput } from '../HiddenInput/HiddenInput';
import { Text } from '../Text/Text';
import {
  mergeTooltipFocusProps,
  splitTooltipTriggerProps,
} from '../Tooltip/split-trigger-props';

import type { ComponentBaseProps } from '../../utils/component-base-props';
import type { CubeTooltipProviderProps } from '../Tooltip/TooltipProvider';

const SwitchWrapperElement = tasty({
  as: 'label',
  styles: {
    display: 'flex',
    position: 'relative',
    placeItems: {
      '': 'center stretch',
      'side-label': 'baseline stretch',
    },
    gap: '1x',
    width: 'max max-content',
    color: '#dark-02',
  },
});

const SwitchElement = tasty({
  styles: {
    boxSizing: 'border-box',
    position: 'relative',
    verticalAlign: 'baseline',
    placeSelf: 'center',
    radius: 'round',
    fill: {
      '': '#surface',
      checked: '#primary',
      'invalid & checked': '#danger',
      'valid & checked': '#success',
      readonly: '#surface-2',
      disabled: '#border.5',
      'disabled & checked': '#border',
    },
    color: {
      '': '#dark-03',
      checked: '#white',
      'readonly & checked': '#dark-02',
    },
    border: {
      '': '#dark-05',
      checked: '#primary-text',
      readonly: '#dark-05',
      disabled: '#dark-05.5',
      invalid: '#danger',
      valid: '#success',
    },
    '$switch-height': {
      '': '3x',
      'size=medium': '2.5x',
      'size=small': '2x',
    },
    '$thumb-size': {
      '': '2x',
      'size=medium': '1.5x',
      'size=small': '1.25x',
    },
    // The thumb's gap to the outer edge, the same on every side. An absolute
    // child is placed from the padding box, so the border comes off: the thumb
    // stays centred whatever `$border-width` is.
    '$thumb-inset': '(($switch-height - $thumb-size) / 2 - 1bw)',
    width: {
      '': '5x 5x',
      'size=medium': '4x 4x',
      'size=small': '3x 3x',
    },
    height: '$switch-height $switch-height',
    outline: {
      '': '#primary-text.0',
      focused: '$ring-width #primary-text',
    },
    // oxlint-disable-next-line tasty/prefer-shorthand-property -- a consumer's `outlineOffset` in `inputStyles` must still apply, and Tasty's `/ offset` outranks it (tenphi/tasty#557)
    outlineOffset: '$outline-offset',
    transition: 'theme',
    cursor: '$pointer',

    Thumb: {
      position: 'absolute',
      width: '$thumb-size $thumb-size',
      height: '$thumb-size $thumb-size',
      radius: 'round',
      fill: {
        '': '#current',
        disabled: '#current.5',
        'disabled & checked': '#white.8',
      },
      inset: {
        '': '$thumb-inset top left',
        checked: '$thumb-inset top, (100% - $thumb-size - $thumb-inset) left',
      },
      transition: 'left, theme',
      cursor: '$pointer',
    },
  },
});

export interface CubeSwitchProps
  extends
    ComponentBaseProps,
    FieldLayoutStyleProps,
    FieldBaseProps<boolean | null | undefined>,
    ToggleSelectionProps,
    Omit<AriaSwitchProps, 'form' | 'name'> {
  inputStyles?: Styles;
  isLoading?: boolean;
  size?: 'large' | 'medium' | 'small';
  /**
   * The switch's own tooltip, shown on hover over the switch and its inline
   * label and on keyboard focus, also while the switch is disabled: a disabled
   * switch with a tooltip stays focusable. A string, or `TooltipProvider` props
   * (`title`, `placement`, …). The info badge next to a field label is
   * `labelTooltip`.
   */
  tooltip?: string | Omit<CubeTooltipProviderProps, 'children'>;
}

function Switch(rawProps: WithNullableSelected<CubeSwitchProps>, ref) {
  rawProps = castNullableIsSelected(rawProps);
  let props = useFieldProps(rawProps, {
    defaultValidationTrigger: 'onChange',
    valuePropsMapper: ({ value, onChange }) => ({
      isSelected: value != null ? value : false,
      isIndeterminate: false,
      onChange: onChange,
    }),
  });

  let {
    qa,
    isDisabled = false,
    isReadOnly = false,
    children,
    label,
    insideForm,
    isLoading,
    labelPosition,
    inputStyles,
    isInvalid,
    isValid,
    size = 'medium',
    form,
    tooltip,
  } = props;

  const id = useId(props.id);

  const { styles, field } = splitFieldLayout(props);

  let { isFocused, focusProps } = useFocus(true);
  // A read-only switch takes no hover state: a press would change nothing.
  let { hoverProps, isHovered } = useHover({
    isDisabled: isDisabled || isReadOnly,
  });

  let inputRef = useRef(null);
  let domRef = useFocusableRef(ref, inputRef);

  // React Aria writes `form` onto the input as the id of its `<form>`, so the
  // form instance would render as `form="[object Object]"` and detach it. It
  // reads `children` only to warn about a switch with no visible label; a
  // field `label` is one, named through its `<label for>`.
  let { inputProps, isDisabled: isInputDisabled } = useSwitch(
    { ...props, form: undefined, children: children ?? label },
    useToggleState(props),
    inputRef,
  );

  let { renderWithTooltip, isTooltipActive } = useAutoTooltip({
    tooltip,
    children: null,
    isControlDisabled: isInputDisabled,
  });

  // A disabled switch with a tooltip keeps its focus, as `Checkbox` does: the
  // tooltip is usually the reason it is disabled, and focus is how the keyboard
  // opens it. It is `aria-disabled` and inert instead.
  if (
    getDisabledElementProps({
      isDisabled: isInputDisabled,
      keepEvents: isTooltipActive,
      as: 'input',
    }).isInert
  ) {
    inputProps = getInertInputProps(inputProps, {
      excludeFromTabOrder: props.excludeFromTabOrder,
    });
  }

  const mods = {
    checked: inputProps.checked,
    disabled: isDisabled,
    readonly: isReadOnly,
    hovered: isHovered,
    focused: isFocused,
    ...getValidationMods({ isInvalid, isValid }),
    'inside-form': insideForm,
    'side-label': labelPosition === 'side',
    ...props.mods,
  };

  // The input, where keyboard focus lands, takes the tooltip's focus-side
  // trigger props; the wrapper keeps the hover side and positions the tooltip.
  // It shares the field's ref, which is the wrapper with or without chrome.
  const switchField = renderWithTooltip((tooltipTriggerProps, tooltipRef) => {
    const { pointerProps, focusProps: tooltipFocusProps } =
      splitTooltipTriggerProps(tooltipTriggerProps);

    return (
      <SwitchWrapperElement
        ref={tooltipRef ? mergeRefs(domRef, tooltipRef) : domRef}
        qa="SwitchWrapper"
        mods={mods}
        data-size={size}
        styles={styles}
        {...mergeProps(hoverProps, pointerProps)}
      >
        <HiddenInput
          {...pickBaseCustomizationProps(props)}
          qa={qa || 'Switch'}
          data-input-type="switch"
          // For a dialog kept mounted while closed, as on `Button`.
          {...(props.autoFocus ? { 'data-autofocus': '' } : undefined)}
          {...mergeTooltipFocusProps(
            mergeProps(inputProps, focusProps),
            tooltipFocusProps,
          )}
          ref={inputRef}
          id={id}
          // Not left to the native `disabled`, which an inert input drops.
          mods={{ disabled: isInputDisabled, ...props.mods }}
        />
        <SwitchElement
          data-element="Input"
          mods={mods}
          data-size={size}
          styles={inputStyles}
        >
          <div data-element="Thumb" aria-hidden="true" />
        </SwitchElement>
        {/*
          Not `nowrap`: it inherits, so no label could wrap and a long one ran out
          of its container. The label inherits the wrapper's font and color, so
          a caller's `styles` reach it.
        */}
        {children ? <Text>{children}</Text> : null}
        {isLoading ? (
          <>
            {label ? <>&nbsp;</> : null}
            <LoadingIcon />
          </>
        ) : null}
      </SwitchWrapperElement>
    );
  }, 'top');

  // `renderWithTooltip` is typed for any node; here it returns an element.
  return wrapWithField(switchField as ReactElement, {
    ...props,
    ...field,
    // The switch's own, not the legacy spelling of `labelTooltip`.
    tooltip: undefined,
    id,
    labelProps: {
      ...props.labelProps,
      for: id,
    },
    children: null,
    inputStyles,
  });
}

/**
 * Switches allow users to turn an individual option on or off.
 * They are usually used to activate or deactivate a specific setting.
 */
let _Switch = forwardRef(Switch);

_Switch.displayName = 'Switch';

export { _Switch as Switch };
export type { AriaSwitchProps };
export { useSwitch };
