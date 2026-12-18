import { tasty } from '@tenphi/tasty';
import { forwardRef } from 'react';
import { VisuallyHidden } from 'react-aria';

import { useI18n } from '../../i18n/use-i18n';
import { hasFieldContent } from '../../utils/field-chrome';
import { isDevEnv } from '../../utils/is-dev-env';
import { warnAboutLegacyTooltip } from '../../utils/legacy-tooltip';
import { mergeProps } from '../../utils/merge-props';
import { getValidationMods } from '../../utils/resolve-validation-props';
import { wrapNodeIfPlain } from '../../utils/wrap-node-if-plain';
import { Flex } from '../Flex/Flex';
import { InfoBadge } from '../InfoBadge/InfoBadge';
import { Label, NecessityIndicatorMark } from '../Label/Label';
import { Space } from '../Space/Space';
import { Text } from '../Text/Text';

import {
  getFieldDescriptionId,
  getFieldMessageId,
  useFieldTextId,
} from './field-description';
import { CubeFieldWrapperProps } from './types';

import type { Props } from '../../types/props';

const FieldElement = tasty({
  qa: 'Field',
  styles: {
    // A side or split field is a wrapping row, with no breakpoint: the input
    // stays beside its label while the row has room for both, and otherwise
    // moves under the label and takes the row, as under a top label. A split
    // input needs its natural width, so in a narrow dialog or panel, or on a
    // phone, a text input or a select with a wide value stacks, while a
    // switch or a checkbox stays at the end. A side input needs a 25x column,
    // so every side field of a form stacks at the same width, and text in a
    // `Field` wraps in its column as before. A field that fills its height
    // keeps the input beside its label: its input takes the height of the
    // row.
    display: {
      '': 'grid',
      'has-sider | has-split': 'flex',
    },
    flow: {
      '': false,
      'has-sider | has-split': 'row wrap',
      'fill-height & (has-sider | has-split)': 'row',
    },
    width: 'auto',
    gridColumns: 'minmax(0, 1fr)',
    gap: {
      '': 0,
      'has-sider | has-split': '1x',
    },
    placeItems: {
      '': 'baseline stretch',
      'has-split': 'center',
    },
    // A sized field that its row stretches keeps its rows packed at the top,
    // so its input stays under its label, level with its neighbours'. Under
    // `fill-height` the input's `1sf` row takes the height anyway. A wrapped
    // side or split field packs its lines at the top too.
    placeContent: {
      '': 'initial',
      'fill-width | fill-height': 'start normal',
      'has-sider | has-split': 'start',
    },
    // An input's style props that size the field set `fill-width` /
    // `fill-height` (`splitFieldLayout`). Under `fill-height` the input's row,
    // under a top label, takes what the label and texts leave.
    gridRows: {
      '': false,
      'fill-height': 'max-content 1sf',
    },
    // A field that grows in a flex column can shrink below its content. A
    // caller's `height` replaces the whole value, minimum included; the style
    // props pass `blockSize` as `height`.
    height: { '': false, 'fill-height': 'min 0' },
    '$full-label-width': '($label-width + 1x)',

    // A split label area takes the free space of its row, which pushes the
    // input to the end, and gives way down to its basis before the input
    // wraps. Its grow factor leaves the input, which grows to take a row of
    // its own, a share of the free space under a layout unit (1/64px). Its
    // label keeps its own width, so the empty space doesn't focus or toggle
    // the input. A side label keeps its width, up to the row's.
    //
    // A row sized to its content takes each area's content width, not its
    // basis. The side input's minimum raises its content width to its basis,
    // so it stays beside its label there. A split label has no such minimum:
    // it would make a narrow grid of split fields overflow, so a split field
    // in a row sized to its content stacks under a label shorter than 20x.
    LabelArea: {
      display: { '': 'block', 'has-split': 'flex' },
      flow: { '': false, 'has-split': 'column' },
      placeItems: { '': false, 'has-split': 'start' },
      flexGrow: { '': false, 'has-split': 1000000 },
      flexShrink: { '': false, 'has-sider': 0 },
      flexBasis: { '': false, 'has-split': '20x' },
      width: {
        '': 'initial',
        'has-sider': 'initial $label-width 100%',
      },
      margin: {
        '': '1x bottom',
        'has-sider | has-split': 0,
        ':empty': '0',
      },
    },

    // Sized, the input area is a one-column grid, so the input is a grid item
    // and its own CSS decides: an `auto` size stretches to the field, a fixed
    // or capped one stays. Unsized, it is a block and the input keeps its
    // natural size, as before. Beside a split label, its basis is the input's
    // natural width; beside a side label, a 25x column. Either way it grows to
    // take the row once it wraps.
    InputArea: {
      display: {
        '': 'block',
        'fill-width | fill-height': 'grid',
      },
      flow: {
        '': 'column',
        'fill-width | fill-height': 'row',
      },
      gap: '.5x',
      flexGrow: { '': false, 'has-sider | has-split': 1 },
      flexBasis: { '': false, 'has-sider': '25x' },
      // oxlint-disable-next-line tasty/prefer-shorthand-property -- a consumer's `width` in `styles.InputArea` replaces a `width` here, and must not drop the floor with it
      minWidth: { '': false, 'has-sider & !fill-height': '25x' },
      gridColumns: { '': false, 'fill-width | fill-height': '1sf' },
      gridRows: { '': false, 'fill-height': '1sf' },
      gridAutoRows: { '': false, 'fill-height': 'max-content' },
      gridRow: { '': false, 'fill-height': -2 },
      // Not `alignSelf: stretch`: the area stays in the baseline group, so a
      // side label keeps its baseline and a split label stays centred.
      height: { '': false, 'fill-height': '100%' },
    },
  },
});

if (isDevEnv()) {
  FieldElement.displayName = 'FieldWrapperElement';
}

const MessageElement = tasty({
  qa: 'FieldMessage',
  styles: {
    preset: 't4',
    color: {
      '': '#dark-02',
      invalid: '#danger-text',
      valid: '#success-text',
      disabled: '#dark.40',
    },
    textAlign: 'left',
    userSelect: 'none',
  },
});

const DescriptionElement = tasty({
  qa: 'FieldDescription',
  styles: {
    preset: 't4',
    color: '#dark-03',
    textAlign: 'left',
    userSelect: 'none',
  },
});

/**
 * A flex box, not a block: in a block an inline-level suffix such as a `Badge`
 * or a `Tag` sits in a line box whose strut adds a pixel under it, so the label
 * row grew from 20px to 21px and its field stepped down out of line. Only a
 * single element is a direct flex item; mixed content is wrapped in a `<span>`,
 * because a flex box drops the whitespace between its items.
 */
const LabelSuffixElement = tasty({
  styles: {
    display: 'flex',
    placeItems: 'center',
  },
});

/**
 * A wrapper for form fields to provide additional decoration for inputs.
 * @internal Do not use this component directly.
 */
export const FieldWrapper = forwardRef(function FieldWrapper(
  props: CubeFieldWrapperProps,
  ref,
) {
  const {
    as,
    labelPosition = 'top',
    label,
    isBare = false,
    extra,
    styles,
    isRequired,
    isOptional,
    isDisabled,
    labelStyles,
    necessityIndicator,
    labelProps,
    labelRef,
    fieldProps,
    message,
    messageStyles,
    description,
    errorMessage,
    Component,
    controlId,
    isInvalid,
    isValid,
    requiredMark = true,
    labelTooltip,
    isHidden,
    labelSuffix,
    children,
  } = props;

  const { t } = useI18n();

  warnAboutLegacyTooltip(props);

  // `requiredMark={false}` drops the required marker, but the field is still
  // required — so the optional note has to keep losing to it rather than
  // stepping into the gap and labelling a required field optional.
  const showRequiredMark = !!requiredMark && !!isRequired;
  const showOptionalNote = !isRequired && !!isOptional;

  // The `aria-label` below is what the input is named by, so it shadows the
  // label's own content — including the `(optional)` note, which is the only
  // thing saying the field is optional. A required field needs no such help:
  // `aria-required` on the input already announces it.
  const optionalNote = showOptionalNote
    ? t('form.optional', '(optional)')
    : null;

  const hasLabel = hasFieldContent(label);
  const labelComponent = hasLabel ? (
    <Label
      as={as === 'label' ? 'div' : 'label'}
      styles={labelStyles}
      labelPosition={labelPosition}
      isRequired={showRequiredMark}
      isOptional={showOptionalNote}
      isDisabled={isDisabled}
      necessityIndicator={necessityIndicator}
      isInvalid={isInvalid}
      isValid={isValid}
      aria-label={
        typeof label === 'string'
          ? optionalNote
            ? `${label} ${optionalNote}`
            : label
          : undefined
      }
      // Before `labelProps`, so a `ref` passed there still wins.
      ref={labelRef}
      {...labelProps}
    >
      <Flex placeContent="baseline space-between" gap="1x" width="100%">
        <Space placeItems="center" gap="0.75x">
          <div>
            {label}
            {/*
              `Label` can only append the marker itself when its child is plain
              text, and the tree below is not — so it is placed here, against
              the label text, rather than after the full-width `Flex`.
            */}
            <NecessityIndicatorMark
              isRequired={showRequiredMark}
              isOptional={showOptionalNote}
              necessityIndicator={necessityIndicator}
            />
          </div>

          {labelTooltip ? <InfoBadge tooltip={labelTooltip} /> : null}

          {labelSuffix ? (
            <LabelSuffixElement>
              {wrapNodeIfPlain(labelSuffix, () => (
                <span>{labelSuffix}</span>
              ))}
            </LabelSuffixElement>
          ) : null}
        </Space>

        {extra && <Text preset="t3">{extra}</Text>}
      </Flex>
    </Label>
  ) : null;

  const displayMessage = errorMessage !== undefined ? errorMessage : message;
  const isErrorMessage = errorMessage !== undefined;
  const isMessageShown =
    !isBare && !isDisabled && hasFieldContent(displayMessage);

  // An id only on what is actually rendered, registered for the control's
  // `aria-describedby` — see `useFieldDescribedBy`.
  const descriptionId =
    controlId && !isBare && hasFieldContent(description)
      ? getFieldDescriptionId(controlId)
      : undefined;
  const messageId =
    controlId && isMessageShown ? getFieldMessageId(controlId) : undefined;

  useFieldTextId(descriptionId);
  useFieldTextId(messageId);

  if (isBare) {
    return (
      <>
        {hasLabel ? (
          <VisuallyHidden>
            <Label ref={labelRef} {...labelProps}>
              {label}
              {optionalNote ? <> {optionalNote}</> : null}
            </Label>
          </VisuallyHidden>
        ) : null}
        {Component}
        {children}
      </>
    );
  }

  // Create description component with proper styling
  const createDescriptionComponent = () => {
    if (!hasFieldContent(description)) return null;

    return (
      <DescriptionElement id={descriptionId} data-element="Description">
        {wrapNodeIfPlain(description, () => (
          <span>{description}</span>
        ))}
      </DescriptionElement>
    );
  };

  // A side or split label carries the description in its column. Without a
  // label, that column is empty and the description would read as the label,
  // so it goes under the input.
  const isDescriptionBesideInput =
    hasLabel && (labelPosition === 'side' || labelPosition === 'split');
  const descriptionForLabel = isDescriptionBesideInput
    ? createDescriptionComponent()
    : null;
  const descriptionForInput = !isDescriptionBesideInput
    ? createDescriptionComponent()
    : null;

  const mods = {
    'has-sider': hasLabel && labelPosition === 'side',
    'has-split': hasLabel && labelPosition === 'split',
    'has-description': hasFieldContent(description),
    ...getValidationMods({ isInvalid, isValid }),
  };

  // Merge fieldProps with styles to ensure both are applied
  const mergedFieldProps: Props | undefined = styles
    ? mergeProps(fieldProps, { styles })
    : fieldProps;
  // Mods merge key by key: a caller's `fieldProps.mods` (or the fill mods an
  // input's style props set) adds to the computed ones instead of replacing
  // `has-sider` and the validation state.
  const { mods: fieldMods, ...otherFieldProps } = mergedFieldProps ?? {};

  return (
    <>
      <FieldElement
        ref={ref}
        as={as ?? 'div'}
        isHidden={isHidden}
        {...otherFieldProps}
        mods={fieldMods ? { ...mods, ...fieldMods } : mods}
      >
        {labelComponent ? (
          <div data-element="LabelArea">
            {labelComponent}
            {descriptionForLabel}
          </div>
        ) : null}
        <div data-element="InputArea">
          {Component}
          {descriptionForInput}
          {isMessageShown && (
            <MessageElement
              id={messageId}
              mods={{
                ...mods,
                // Force invalid state for errorMessage regardless of the validation state
                invalid: isErrorMessage || !!isInvalid,
              }}
              styles={messageStyles}
              role={isErrorMessage || isInvalid ? 'alert' : undefined}
            >
              {displayMessage}
            </MessageElement>
          )}
        </div>
      </FieldElement>
      {children}
    </>
  );
});
