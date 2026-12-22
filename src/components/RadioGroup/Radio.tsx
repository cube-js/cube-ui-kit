import { useFocusableRef } from '@react-spectrum/utils';
import {
  CONTAINER_STYLES,
  ContainerStyleProps,
  filterBaseProps,
  mergeStyles,
  OUTER_STYLES,
  tasty,
} from '@tenphi/tasty';
import { forwardRef, useRef } from 'react';
import { useHover, useRadio } from 'react-aria';

import { useAutoTooltip } from '../../hooks/use-auto-tooltip';
import { FieldBaseProps } from '../../types/form';
import {
  getDisabledElementProps,
  getInertInputProps,
} from '../../utils/disabled-props';
import { useFocus } from '../../utils/interactions';
import { mergeProps } from '../../utils/merge-props';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import {
  getValidationMods,
  getValidationTheme,
} from '../../utils/resolve-validation-props';
import { extractStyles } from '../../utils/styles';
import { useFieldProps } from '../Form/use-field/use-field-props';
import { HiddenInput } from '../HiddenInput/HiddenInput';
import { CubeItemProps, Item } from '../Item/Item';
import { INLINE_LABEL_STYLES } from '../Label/Label';
import { SEGMENTED_SEGMENT_STYLES } from '../Tabs/segmented-styles';
import { RADIO_SIZE_MAP } from '../Tabs/types';
import {
  mergeTooltipFocusProps,
  splitTooltipTriggerProps,
} from '../Tooltip/split-trigger-props';

import { JOINED_ITEM_STYLES } from './joined-styles';
import { useRadioProvider } from './RadioContext';
import { RadioGroup } from './RadioGroup';

import type { KeyboardEvent } from 'react';
import type { AriaRadioProps } from 'react-aria';
import type { RadioGroupState } from 'react-stately';
import type { ComponentBaseProps } from '../../utils/component-base-props';

export { AriaRadioProps };
export { useRadio };

// A radio button is a button of the group `ToggleGroup` shares
// (`joined-styles.ts`), joined to its neighbours in button mode. In tabs mode
// it is a segment of the control `Tabs type="radio"` shares
// (`segmented-styles.ts`), merged in on top.
const RadioButtonElement = tasty(Item, {
  qa: 'RadioButton',
  as: 'label',
  styles: mergeStyles(
    JOINED_ITEM_STYLES,
    SEGMENTED_SEGMENT_STYLES,
    // A validated group keeps tinting its idle labels, as the `danger` and
    // `success` themes do; the selected chip's label stays neutral.
    {
      color: {
        'segmented & invalid & !selected & !disabled':
          '#danger-accent-text-soft',
        'segmented & valid & !selected & !disabled':
          '#success-accent-text-soft',
      },
    },
  ),
});

const RadioWrapperElement = tasty({
  as: 'label',
  qa: 'RadioWrapper',
  styles: {
    position: 'relative',
    display: 'grid',
    placeItems: 'center start',
    placeContent: 'center start',
    gap: '1x',
    flow: 'column',
    preset: 'default',
    // As wide as its label, and no wider than the group: a longer label wraps
    // at the group's width rather than one word per line.
    width: 'fit-content',
    radius: true,
    margin: {
      '': '1x right',
      button: '0',
    },
    zIndex: {
      '': 'initial',
      checked: 1,
    },
    flexGrow: 1,
  },
});

const RadioNormalElement = tasty({
  styles: {
    display: 'grid',
    placeItems: 'center',
    radius: 'round',
    fill: {
      '': '#surface',
      readonly: '#surface-2',
      disabled: '#disabled-surface',
    },
    color: {
      '': '#clear',
      checked: '#primary-text',
      'invalid & checked': '#danger-text',
      'valid & checked': '#success-text',
      'readonly & checked': '#dark-02',
      'disabled | !checked': '#clear',
      'disabled & checked': '#dark.12',
    },
    border: {
      '': '#dark-04',
      checked: '#primary-text',
      readonly: '#dark-04',
      invalid: '#danger-text.50',
      valid: '#success-text.50',
      disabled: '#dark.12',
    },
    width: '2x',
    height: '2x',
    outline: {
      '': '#primary-text.0 / $outline-offset',
      focused: '$ring-width #primary-text / $outline-offset',
    },
    transition: 'theme',
    whiteSpace: 'nowrap',

    RadioCircle: {
      display: 'block',
      radius: 'round',
      width: '1x',
      height: '1x',
      fill: '#current',
    },
  },
});

const RadioCircleElement = <div data-element="RadioCircle" />;

/**
 * The tab stop `useRadio` gives an enabled radio and drops for a disabled one:
 * the selected radio or, with nothing selected, every radio until one of them
 * takes focus, so Tab enters the group from either end.
 */
function getRovingTabIndex(state: RadioGroupState, value: string) {
  if (state.selectedValue != null) {
    return state.selectedValue === value ? 0 : -1;
  }

  return state.lastFocusedValue == null || state.lastFocusedValue === value
    ? 0
    : -1;
}

/**
 * Tab leaves the group from a focused disabled radio, as it does from the
 * group's tab stop, the selected radio. Left to itself the browser would stop
 * on the selected radio first when it lies ahead, so that radio gives up its
 * tab stop for this one key. Focusing it on the way out instead would open its
 * tooltip and scroll to it.
 */
function leaveGroupOnTab(
  event: KeyboardEvent<HTMLInputElement>,
  selectedValue: string | null,
) {
  let input = event.currentTarget;

  if (
    event.key !== 'Tab' ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    selectedValue == null ||
    input.value === selectedValue
  ) {
    return;
  }

  let radios = input
    .closest('[role="radiogroup"]')
    ?.querySelectorAll<HTMLInputElement>('input[type="radio"]');

  let selected = Array.from(radios ?? []).find(
    (radio) => radio.value === selectedValue,
  );

  // Already dropped by an earlier Tab that moved nothing: its restore is due.
  if (!selected || selected.disabled || selected.tabIndex < 0) return;

  let { tabIndex } = selected;

  selected.tabIndex = -1;
  // The key's default action, or a `FocusScope`, moves focus synchronously.
  // A blur handler may have moved the selection, and its tab stop, meanwhile.
  setTimeout(() => {
    if (selected.checked) selected.tabIndex = tabIndex;
  });
}

const RadioLabelElement = tasty({
  qa: 'RadioLabel',
  styles: INLINE_LABEL_STYLES,
});

/**
 * `Item` props a button-type radio hands straight to the `Item` it renders, so
 * `Radio.Button` accepts the same content and presentation API as an
 * `ItemButton`. Kept as a runtime list so a new `Item` prop only has to be
 * added in one place.
 *
 * A classic radio ignores all of them except `tooltip` and `labelRef`, which
 * it resolves itself (see `useAutoTooltip` in `Radio`).
 *
 * Deliberately absent:
 * - `size`, `type`, `theme`, `isSelected`, `isDisabled`, `mods`, `styles` —
 *   owned by the radio (they come from the prop/context/validation resolution
 *   below).
 * - `shape` — the radius is owned by the joined layout (`joined-styles.ts`),
 *   which keeps only the outer-side radius on the first/last radio so the group
 *   reads as one continuous control. Forwarding `shape` would have no effect.
 * - `htmlType`, `as`, `insideWrapper`, `showActions`,
 *   `skipActionsWidthTransition` — internal to `Item` / `ItemButton`.
 * - `suffixPlacement` — not offered yet: add it to `ITEM_PROPS` when a button
 *   radio needs its suffix right after its label.
 * - `actions`, `autoHideActions`, `hiddenActionsSpace`, `preserveActionsSpace`,
 *   `disableActionsFocus` — a button radio renders as a `<label>`, and a click
 *   anywhere inside a label activates its control, so nested action buttons
 *   would select the radio (and nested interactive content is invalid inside a
 *   label to begin with).
 */
const ITEM_PROPS = [
  'icon',
  'rightIcon',
  'prefix',
  'suffix',
  'description',
  'descriptionPlacement',
  'descriptionProps',
  'tooltip',
  'hotkeys',
  'keyboardShortcutProps',
  'level',
  'isLoading',
  'loadingSlot',
  'highlight',
  'highlightCaseSensitive',
  'highlightStyles',
  'labelRef',
] as const;

type RadioItemProps = Pick<CubeItemProps, (typeof ITEM_PROPS)[number]>;

export interface CubeRadioProps
  extends
    ComponentBaseProps,
    Omit<AriaRadioProps, 'value'>,
    // `labelTooltip` belongs to the group's label: a single radio has none.
    Omit<FieldBaseProps, 'labelTooltip'>,
    /**
     * Container style props apply to button-type radios (they style the `Item`
     * the radio renders). A classic radio only reads the outer subset —
     * everything else belongs to its inner circle and label.
     */
    ContainerStyleProps,
    /**
     * All of these apply to button/tabs-type radios only, except `tooltip`
     * and `labelRef`, which a classic radio supports too.
     */
    RadioItemProps {
  'aria-label'?: string;
  /* The visual type of the radio button */
  type?: 'button' | 'radio';
  buttonType?: CubeItemProps['type'];
  value?: string;
  /* Size of the button (for button type only) */
  size?: Exclude<CubeItemProps['size'], 'inline'>;
}

function Radio(rawProps: CubeRadioProps, ref) {
  // The radio's own prop, before it inherits the group's, a form's or a
  // provider's state: only this one cancels the loading rule below.
  let ownIsDisabled = rawProps.isDisabled;

  const props = useFieldProps(rawProps, {
    defaultValidationTrigger: 'onChange',
  });

  let {
    qa,
    isDisabled,
    isInvalid,
    isValid,
    children,
    label,
    autoFocus,
    labelStyles,
    labelProps,
    type,
    buttonType,
    size,
    'aria-label': ariaLabel,
    form,
    ...otherProps
  } = props;

  label = label || children;

  // Only the props the caller actually passed, so an unset one keeps `Item`'s
  // own default instead of being overridden with `undefined`.
  const itemProps: Record<string, unknown> = {};

  for (const itemPropName of ITEM_PROPS) {
    if (itemPropName in props) {
      itemProps[itemPropName] = (props as Record<string, unknown>)[
        itemPropName
      ];
    }
  }

  let radioGroupProps = useRadioProvider();

  let state = radioGroupProps && radioGroupProps.state;
  let name = radioGroupProps && radioGroupProps.name;
  let contextSize = radioGroupProps?.size;
  let contextButtonType = radioGroupProps?.buttonType;
  let contextType = radioGroupProps?.type;

  if (!state) {
    throw new Error('CubeUI: The Radio button is used outside the RadioGroup.');
  }

  // Determine effective type from props or context
  let effectiveType = type ?? contextType ?? 'radio';
  let isButton = effectiveType === 'button' || effectiveType === 'tabs';
  let isSegmented = effectiveType === 'tabs';

  // A button radio *is* an `Item`, so it takes the same container style props an
  // `ItemButton` does. A classic radio only exposes the outer subset: the rest
  // would land on the wrapper that holds the circle and the label, where
  // `padding` / `fill` / `preset` mean something entirely different.
  let styles = extractStyles(
    otherProps,
    isButton ? CONTAINER_STYLES : OUTER_STYLES,
  );

  // Determine effective size with priority: prop > context > default
  let effectiveSize: CubeItemProps['size'] = (size ??
    contextSize ??
    'medium') as CubeItemProps['size'];

  // Tabs mode sizes its segments as `Tabs type="radio"` does: the API size
  // maps to a smaller `Item` size (`RADIO_SIZE_MAP`), since the track adds
  // its own padding around them.
  if (isSegmented) {
    effectiveSize =
      RADIO_SIZE_MAP[effectiveSize === 'large' ? 'large' : 'medium'];
  }

  // Determine effective button type
  // In tabs mode, always use 'clear' and ignore buttonType prop.
  let effectiveButtonType: string;
  // When buttonType is 'primary', non-selected radios use 'outline' with a
  // visual-only `selected` mod (mods.selected=true) to render the brand-tinted
  // outline+selected look — this is the only place mods.selected intentionally
  // decouples from the aria/isSelected state. Suppressed while disabled: the
  // real selected radio is then painted with the primary disabled chip
  // (`accent-disabled-surface`), a step stronger than its siblings' outline
  // disabled chip, and faking `selected` on the siblings would give them the
  // tinted selected chip and erase the distinction.
  let forceSelectedMod = false;
  if (isSegmented) {
    effectiveButtonType = 'clear';
  } else {
    const baseButtonType = buttonType ?? contextButtonType ?? 'outline';
    if (baseButtonType === 'primary') {
      if (state.selectedValue === props.value) {
        effectiveButtonType = 'primary';
      } else {
        effectiveButtonType = 'outline';
        forceSelectedMod = true;
      }
    } else {
      effectiveButtonType = baseButtonType;
    }
  }

  // Loading has to disable the radio here, not inside `Item`. `useRadio` and the
  // `HiddenInput` covering the button own the actual selection, so leaving it to
  // `Item` would render a spinner on an option that still takes clicks and arrow
  // keys. And because this component always passes a resolved `isDisabled` down,
  // an unresolved `isLoading` would additionally read to `Item` as an explicit
  // `isDisabled={false}` and cancel its own loading-disables-the-item rule.
  //
  // Same precedence as `Item` / `ItemButton`: the radio's own
  // `isDisabled={false}` still wins over loading; a `false` it inherits does
  // not. Button-type only — a classic radio has no spinner, so disabling it on
  // `isLoading` would leave no visible reason why.
  let isLoadingButton = isButton && props.isLoading === true;
  let effectiveIsDisabled =
    isDisabled === true || (isLoadingButton && ownIsDisabled !== false);

  // React Aria makes a radio read-only through its group only; a radio's own
  // inherited `isReadOnly` has no effect, so the mod follows the group too.
  let isReadOnly = state.isReadOnly;

  let { isFocused, focusProps } = useFocus(true);
  // A read-only radio takes no hover state: a press would change nothing.
  let { hoverProps, isHovered } = useHover({
    isDisabled: effectiveIsDisabled || isReadOnly,
  });

  let inputRef = useRef(null);
  let domRef = useFocusableRef(ref, inputRef);

  let value = props.value ?? '';

  let {
    inputProps,
    isDisabled: isRadioDisabled,
    isSelected: isRadioSelected,
  } = useRadio(
    {
      name,
      ...props,
      isDisabled: effectiveIsDisabled,
      value,
    },
    state,
    inputRef,
  );

  // A button radio hands `tooltip` to its `Item`, which resolves it around the
  // element it renders. A classic radio has no `Item`, so it resolves its own —
  // otherwise the prop the type accepts would render nothing at all.
  let {
    labelRef: tooltipLabelRef,
    renderWithTooltip,
    isTooltipActive,
  } = useAutoTooltip({
    tooltip: isButton ? undefined : props.tooltip,
    children: label,
    labelRef: isButton ? undefined : props.labelRef,
    isControlDisabled: isRadioDisabled,
  });

  // A disabled radio with a tooltip to show keeps its focus, as a disabled
  // `Button` does: the tooltip is usually the reason it is disabled, and focus
  // is how the keyboard opens it (CUB-5387). It is marked `aria-disabled` and
  // kept inert instead. `useRadio` gives a disabled radio no tab stop and does
  // not track its focus, so both are restored here; `RadioGroup` keeps the
  // arrow keys from selecting it.
  let getInputProps = (hasActiveTooltip: boolean) => {
    let { isInert } = getDisabledElementProps({
      isDisabled: isRadioDisabled,
      keepEvents: hasActiveTooltip,
      as: 'input',
    });

    if (!isInert) return inputProps;

    return mergeProps(getInertInputProps(inputProps), {
      tabIndex: getRovingTabIndex(state, value),
      onFocus: () => state.setLastFocusedValue(value),
      onKeyDown: (event: KeyboardEvent<HTMLInputElement>) =>
        leaveGroupOnTab(event, state.selectedValue),
    });
  };

  const mods = {
    checked: isRadioSelected,
    ...getValidationMods({ isInvalid, isValid }),
    disabled: isRadioDisabled,
    readonly: isReadOnly,
    hovered: isHovered,
    button: isButton,
    // `useFocus(true)` reports keyboard focus only, so it is both. A
    // `type="button"` radio never gets the focus props (below), so it never
    // sets these; a classic radio's circle and a segment draw a ring from them.
    focused: isFocused,
    'focus-visible': isFocused,
    // `joined` keys the shared joined look (`joined-styles.ts`), `segmented`
    // the shared segmented look (`segmented-styles.ts`); `tabs` keys this
    // component's own tabs-mode layout, the same value as `segmented`.
    joined: isButton && !isSegmented,
    tabs: isSegmented,
    segmented: isSegmented,
    ...props.mods,
  };

  // Keyboard focus lands on the hidden input. A segment draws its own ring
  // from it, as a tab does; a `type="button"` radio leaves the ring to its
  // group (`RadioGroup`), which merges the buttons into one control.
  let segmentFocusProps = isSegmented ? focusProps : undefined;

  // Render button type using Item
  if (isButton) {
    return (
      <RadioButtonElement
        ref={domRef}
        type={effectiveButtonType}
        theme={getValidationTheme(
          'default',
          { isInvalid, isValid },
          { includeValid: true },
        )}
        size={effectiveSize}
        {...itemProps}
        isSelected={isRadioSelected}
        isDisabled={isRadioDisabled}
        mods={{
          ...mods,
          ...(forceSelectedMod && !isRadioDisabled ? { selected: true } : {}),
        }}
        styles={styles}
        {...hoverProps}
        // Outside the label, so `Item` sees the label alone: its auto tooltip
        // and `highlight` only work on a string label, and an input counted as
        // label content gave an icon-only radio an empty, padded `Label`.
        // A function, so the input — where keyboard focus lands — gets the
        // tooltip's focus-side trigger props: the tooltip opens on focus and
        // describes the control a screen reader announces.
        hiddenContent={(tooltipFocusProps, isItemTooltipActive) => (
          <HiddenInput
            {...pickBaseCustomizationProps(props)}
            qa={qa || 'Radio'}
            data-input-type="radio"
            aria-label={ariaLabel}
            // For a dialog kept mounted while closed, as on `Button`.
            {...(autoFocus ? { 'data-autofocus': '' } : undefined)}
            {...mergeTooltipFocusProps(
              mergeProps(getInputProps(isItemTooltipActive), segmentFocusProps),
              tooltipFocusProps,
            )}
            ref={inputRef}
            mods={{
              button: isButton,
              disabled: isRadioDisabled,
              readonly: isReadOnly,
              ...props.mods,
            }}
          />
        )}
      >
        {label}
      </RadioButtonElement>
    );
  }

  // Render classic radio type
  return renderWithTooltip((tooltipTriggerProps, tooltipRef) => {
    // Hover on the wrapper, focus on the input it holds (see the button branch).
    const { pointerProps, focusProps: tooltipFocusProps } =
      splitTooltipTriggerProps(tooltipTriggerProps);

    return (
      <RadioWrapperElement
        styles={styles}
        {...mergeProps(hoverProps, pointerProps)}
        ref={
          tooltipRef
            ? // Written only when React attaches the node, never during render.
              (element: HTMLLabelElement | null) => {
                (domRef as { current: HTMLElement | null }).current = element;
                (tooltipRef as { current: HTMLElement | null }).current =
                  element;
              }
            : domRef
        }
        mods={mods}
        data-type={type}
      >
        <HiddenInput
          {...pickBaseCustomizationProps(props)}
          qa={qa || 'Radio'}
          data-input-type="radio"
          aria-label={ariaLabel}
          // For a dialog kept mounted while closed, as on `Button`.
          {...(autoFocus ? { 'data-autofocus': '' } : undefined)}
          {...mergeTooltipFocusProps(
            mergeProps(getInputProps(isTooltipActive), focusProps),
            tooltipFocusProps,
          )}
          ref={inputRef}
          // Not left to the native `disabled`, which an inert radio drops.
          mods={{
            button: isButton,
            disabled: isRadioDisabled,
            readonly: isReadOnly,
            ...props.mods,
          }}
        />
        <RadioNormalElement data-element="Input" mods={mods} data-type={type}>
          {RadioCircleElement}
        </RadioNormalElement>
        {label && (
          <RadioLabelElement
            ref={tooltipLabelRef}
            mods={mods}
            styles={labelStyles}
            {...(labelProps ? filterBaseProps(labelProps) : undefined)}
          >
            {label}
          </RadioLabelElement>
        )}
      </RadioWrapperElement>
    );
  }, 'top');
}

/**
 * Radio buttons allow users to select a single option from a list of mutually exclusive options.
 * All possible options are exposed up front for users to compare.
 */
const _Radio = forwardRef(Radio);

const Tabs = tasty(RadioGroup, {
  type: 'tabs',
});

const ButtonGroup = tasty(RadioGroup, {
  type: 'button',
});

const __Radio = Object.assign(
  _Radio as typeof _Radio & {
    Group: typeof RadioGroup;
    Tabs: typeof Tabs;
    ButtonGroup: typeof ButtonGroup;
    Button: typeof _Radio;
  },
  {
    Group: RadioGroup,
    Tabs,
    ButtonGroup,
    Button: _Radio,
  },
);

__Radio.displayName = 'Radio';

export { __Radio as Radio };
