import { useDescription } from '@react-aria/utils';
import { Styles, tasty } from '@tenphi/tasty';
import {
  ForwardedRef,
  forwardRef,
  ReactNode,
  RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { Placement } from 'react-aria';

import { useEvent } from '../../hooks/use-event';
import { useWarn } from '../../hooks/use-warn';
import { useI18n } from '../../i18n/use-i18n';
import { ColorPopoverContext } from '../../providers/ColorPopoverContext';
import { FieldBaseProps } from '../../types/form';
import { ColorSpace } from '../../utils/color/channels';
import {
  ColorFormat,
  ColorValue,
  formatColor,
  parseColor,
} from '../../utils/color/color';
import {
  FieldLayoutStyleProps,
  splitFieldLayout,
} from '../../utils/field-layout';
import { TRIGGER_TOOLTIP_WARNING } from '../../utils/legacy-tooltip';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import {
  getReadOnlyTriggerMods,
  READ_ONLY_TRIGGER_STYLES,
} from '../../utils/read-only-trigger';
import { getValidationTheme } from '../../utils/resolve-validation-props';
import { mergeStyleLayers } from '../../utils/styles';
import { wrapWithField } from '../../utils/wrap-with-field';
import { ColorInput } from '../ColorInput/ColorInput';
import { ColorPanel } from '../ColorPanel/ColorPanel';
import { ColorSwatch } from '../ColorSwatch/ColorSwatch';
// ColorPicker shows a ColorSwatchGroup palette, and a ColorSwatchGroup can
// append a ColorPicker. Each renders the other only inside render, never at
// module scope, so the cycle cannot change initialization order.
// oxlint-disable-next-line import/no-cycle -- mutual composition used only at render time; see above
import { ColorSwatchGroup } from '../ColorSwatchGroup/ColorSwatchGroup';
import { Dialog } from '../Dialog/Dialog';
import { DialogTrigger } from '../Dialog/DialogTrigger';
import { useFieldProps } from '../Form/use-field/use-field-props';
import { CubeItemProps } from '../Item/Item';
import { ItemButton } from '../ItemButton/ItemButton';
import { Text } from '../Text/Text';
import { getValidationIcon } from '../ValidationIndicator/ValidationIndicator';

import type { ComponentBaseProps } from '../../utils/component-base-props';
import type { CubeColorSwatchItem } from '../ColorSwatchGroup/ColorSwatchGroup';

/**
 * A popover caps its height at half the viewport. The panel can exceed that on
 * a short screen, and would otherwise spill outside the popover's own border.
 */
const POPOVER_STYLES: Styles = { overflow: 'auto' };

/** The rule separating the palette from the editor. */
const PALETTE_STYLES: Styles = {
  border: 'top',
  padding: '1x top',
  width: '100%',
};

/** What the popover starts from when there is no color to edit yet. */
const FALLBACK_COLOR: ColorValue = { h: 264, s: 0.8, l: 0.6 };

const ColorPickerWrapper = tasty({
  qa: 'ColorPickerWrapper',
  styles: {
    display: 'inline-grid',
    flow: 'column',
    gridRows: '1sf',
    placeContent: 'stretch',
    placeItems: 'stretch',
  },
});

export interface CubeColorPickerProps
  extends
    ComponentBaseProps,
    FieldLayoutStyleProps,
    FieldBaseProps<string | null | undefined> {
  /** The selected color, as a color string. */
  value?: string | null;
  /** The initial color of an uncontrolled picker. */
  defaultValue?: string | null;
  /** Called with the color string, or `null` when there is no color. */
  onChange?: (value: string | null) => void;
  /** Notation the value is written in. */
  format?: ColorFormat;
  /** Color concept the popover opens with. */
  defaultSpace?: ColorSpace;
  /** Whether the popover is open. Makes the disclosure controlled. */
  isOpen?: boolean;
  /** Whether the popover is open initially. */
  defaultOpen?: boolean;
  /** Called when the popover opens or closes. */
  onOpenChange?: (isOpen: boolean) => void;
  /** Whether the popover may flip to the other side of the trigger. */
  shouldFlip?: boolean;
  /**
   * The ref of the element the popover should visually attach itself to.
   * Defaults to the trigger button.
   *
   * Forwarded to `DialogTrigger`, so the anchor also becomes what outside-click
   * dismissal treats as the trigger.
   */
  targetRef?: RefObject<HTMLElement | null>;
  /**
   * Placement of the popover relative to the anchor.
   * Accepts React Aria's `Placement` strings (e.g. `'bottom start'`,
   * `'top start'`, `'right top'`, `'left top'`).
   * @default 'bottom start'
   */
  placement?: Placement;
  /** Replaces the color shown on the trigger. Pass `null` for a swatch on its own. */
  children?: ReactNode;
  /** Shown on the trigger while there is no color. */
  placeholder?: ReactNode;
  /** The size of the trigger. */
  size?: CubeItemProps['size'];
  /** The visual type of the trigger. */
  type?: CubeItemProps['type'];
  theme?: CubeItemProps['theme'];
  /**
   * Tooltip for the trigger. The info badge next to the field's label is
   * `labelTooltip`.
   */
  tooltip?: CubeItemProps['tooltip'];
  /** @deprecated Use `tooltip`. */
  triggerTooltip?: CubeItemProps['tooltip'];
  /** Colors to offer under the editor, for picking without dialing one in. */
  swatches?: CubeColorSwatchItem[];
  /** How many swatches per row. Defaults to a single row. */
  swatchColumns?: number;
  styles?: Styles;
  /** Styles of the trigger button. */
  triggerStyles?: Styles;
  /** Styles of the color swatch. */
  swatchStyles?: Styles;
  'aria-label'?: string;
  /** Ids of elements that also describe the trigger, beside its color and the field's own description and message. */
  'aria-describedby'?: string;
}

/**
 * A color swatch that opens the color popover — the same one `ColorInput`
 * uses, without the text field. Reach for it when a color is chosen but never
 * typed: a toolbar, a chart legend, a cell in a dense table.
 */
export const ColorPicker = forwardRef(function ColorPicker(
  allProps: CubeColorPickerProps,
  ref: ForwardedRef<HTMLElement>,
) {
  const { t } = useI18n();
  const props = useFieldProps(allProps, {
    defaultValidationTrigger: 'onChange',
    valuePropsMapper: ({ value, onChange }) => ({
      value: value as string | null | undefined,
      onChange,
    }),
  });

  const {
    qa,
    id,
    value,
    defaultValue,
    onChange,
    format = 'hex',
    defaultSpace = 'hst',
    isOpen: controlledOpen,
    defaultOpen,
    onOpenChange,
    shouldFlip,
    targetRef,
    placement = 'bottom start',
    children,
    placeholder = 'Pick a color',
    size,
    type = 'outline',
    theme = 'default',
    tooltip,
    triggerTooltip,
    swatches,
    swatchColumns,
    triggerStyles,
    swatchStyles,
    isDisabled,
    isReadOnly,
    isLoading,
    isInvalid,
    isValid,
    autoFocus,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
  } = props;

  const { styles, field } = splitFieldLayout(props);

  useWarn(triggerTooltip !== undefined, TRIGGER_TOOLTIP_WARNING);

  /**
   * Loading locks the trigger, but the popover can outlive that — it may be
   * controlled, or opened before the load began — so the editor inside has to
   * refuse edits on the same terms.
   */
  const isEditingDisabled = isDisabled || isLoading;

  const [color, setColor] = useState(() =>
    parseColor((value ?? defaultValue ?? '').toString()),
  );
  const [space, setSpace] = useState<ColorSpace>(defaultSpace);
  const [isOpen, setOpen] = useState(defaultOpen ?? false);

  /** What was last published, to tell our own updates from outside ones. */
  const emitted = useRef<string | null | undefined>(value);

  // Adopt values that did not come from here — a form reset, or a parent that
  // overrides what the user picked.
  useEffect(() => {
    if (value === undefined || value === emitted.current) return;

    emitted.current = value;
    setColor(parseColor((value ?? '').toString()));
  }, [value]);

  const handleColorChange = useEvent((next: ColorValue) => {
    const text = formatColor(next, format);

    emitted.current = text;
    setColor(next);
    onChange?.(text);
  });

  const colorText = color ? formatColor(color, format) : null;

  /**
   * The palette and the value field both speak in strings, and the field can
   * hand back `null` when it is cleared — which has to reach the picker, or the
   * text empties while the preview and trigger keep the old color.
   */
  const handleValueChange = useEvent((next: string | null) => {
    emitted.current = next;
    setColor(next ? parseColor(next) : null);
    onChange?.(next);
  });

  const handleOpenChange = useEvent((next: boolean) => {
    // Read-only, the editor would only offer changes it can't make.
    if (next && isReadOnly) return;

    setOpen(next);
    onOpenChange?.(next);
  });

  // The swatch carries the color and the label spells it out. `children`
  // replaces that label, and `null` leaves the swatch on its own.
  const label =
    children !== undefined ? (
      children
    ) : color ? (
      formatColor(color, format)
    ) : (
      // Muted, so an unset picker never reads like one holding a value —
      // the same treatment `Picker` and `Select` give their placeholders.
      <Text.Placeholder>{placeholder}</Text.Placeholder>
    );

  // The color describes the trigger, unless its own text already names it so.
  // Custom `children` replace that text, so the color then gets a hidden copy.
  // The trigger's own text is referenced by id instead: with a copy of it, a
  // search for that text would find two elements.
  const shownColorId = useId();
  const isDescribedByShownColor =
    children === undefined && !!color && !!(props.label || ariaLabel);
  const { 'aria-describedby': hiddenColorId } = useDescription(
    children !== undefined && colorText ? colorText : undefined,
  );
  const triggerDescribedBy =
    [isDescribedByShownColor ? shownColorId : hiddenColorId, ariaDescribedBy]
      .filter(Boolean)
      .join(' ') || undefined;

  const isPopoverOpen = controlledOpen ?? isOpen;

  const pickerField = (
    <ColorPickerWrapper ref={ref} styles={styles}>
      <DialogTrigger
        hideArrow
        type="popover"
        placement={placement}
        targetRef={targetRef}
        isOpen={isPopoverOpen}
        shouldFlip={shouldFlip}
        onOpenChange={handleOpenChange}
      >
        <ItemButton
          {...pickBaseCustomizationProps(props)}
          data-popover-trigger
          id={id}
          qa={qa || 'ColorPickerTrigger'}
          data-input-type="colorpicker"
          type={type}
          theme={getValidationTheme(theme, { isInvalid, isValid })}
          size={size}
          // Fixed 20px rather than tracking the trigger, same as `ColorInput`
          // and same as this has always rendered.
          icon={
            <ColorSwatch size="small" color={color} styles={swatchStyles} />
          }
          rightIcon={getValidationIcon({ isInvalid, isValid })}
          // Over its own open dialog, the tooltip would cover the editor.
          // `false`, not `undefined`: Item reads `undefined` as its automatic
          // tooltip for a cut-off label.
          tooltip={isPopoverOpen ? false : (tooltip ?? triggerTooltip)}
          isDisabled={isEditingDisabled}
          autoFocus={autoFocus}
          aria-label={ariaLabel}
          labelProps={
            isDescribedByShownColor ? { id: shownColorId } : undefined
          }
          // The trigger is the control, so the field's description and
          // message describe it too.
          aria-describedby={triggerDescribedBy}
          mods={{
            placeholder: !color,
            ...getReadOnlyTriggerMods(isReadOnly),
            ...props.mods,
          }}
          styles={mergeStyleLayers(READ_ONLY_TRIGGER_STYLES, triggerStyles)}
        >
          {label}
        </ItemButton>
        <Dialog
          aria-label={t('colorPicker.colorPicker', 'Color picker')}
          width="max-content"
          styles={POPOVER_STYLES}
        >
          {/* Marks the subtree so a nested swatch group drops its custom-color
              escape hatch, which is a picker and would recurse forever. */}
          <ColorPopoverContext.Provider value={true}>
            <ColorPanel
              color={color ?? FALLBACK_COLOR}
              space={space}
              isDisabled={isEditingDisabled || isReadOnly}
              previewFormat={format}
              input={
                <ColorInput
                  isBare
                  aria-label={t('colorPicker.colorValue', 'Color value')}
                  format={format}
                  value={colorText}
                  isDisabled={isEditingDisabled}
                  isReadOnly={isReadOnly}
                  onChange={handleValueChange}
                />
              }
              swatches={
                swatches?.length ? (
                  <ColorSwatchGroup
                    isBare
                    aria-label={t('colorPicker.palette', 'Palette')}
                    styles={PALETTE_STYLES}
                    colors={swatches}
                    columns={swatchColumns}
                    format={format}
                    value={colorText}
                    isDisabled={isEditingDisabled || isReadOnly}
                    onChange={handleValueChange}
                  />
                ) : null
              }
              onChange={handleColorChange}
              onSpaceChange={setSpace}
            />
          </ColorPopoverContext.Provider>
        </Dialog>
      </DialogTrigger>
    </ColorPickerWrapper>
  );

  return wrapWithField(pickerField, {
    ...props,
    ...field,
    // The trigger's own. Handed on, it read as the legacy field `tooltip`.
    tooltip: undefined,
  });
});
