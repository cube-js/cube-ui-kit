import { createFocusableRef } from '@react-spectrum/utils';
import { useControlledState } from '@react-stately/utils';
import { mergeStyles, Styles, tasty } from '@tenphi/tasty';
import {
  forwardRef,
  RefObject,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { useButton, useFocusable, useHover, usePress } from 'react-aria';

import { useCombinedRefs } from '../../hooks/use-combined-refs';
import { useEvent } from '../../hooks/use-event';
import { useI18n } from '../../i18n/use-i18n';
import { useTracking } from '../../providers/TrackingProvider';
import { FieldBaseProps } from '../../types/form';
import { omitActivationEventProps } from '../../utils/disabled-props';
import {
  FieldLayoutStyleProps,
  splitFieldLayout,
} from '../../utils/field-layout';
import { useFocus } from '../../utils/interactions';
import { mergeProps } from '../../utils/merge-props';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { getReadOnlyTriggerMods } from '../../utils/read-only-trigger';
import { getValidationMods } from '../../utils/resolve-validation-props';
import { wrapWithField } from '../../utils/wrap-with-field';
import { useFieldProps } from '../Form/use-field/use-field-props';
import { INPUT_WRAPPER_STYLES } from '../TextInput/TextInputBase';
import {
  hasValidationIndicator,
  ValidationIndicator,
} from '../ValidationIndicator/ValidationIndicator';

import type { AriaLabelingProps } from '@react-types/shared';
import type { ChangeEvent, DOMAttributes } from 'react';
import type { AriaTextFieldProps } from 'react-aria';
import type { Props } from '../../types/props';
import type { ComponentBaseProps } from '../../utils/component-base-props';

// The input box is the one every text field draws (`INPUT_WRAPPER_STYLES`):
// its fill, border, radius and `$size` height per `size`, so the field lines
// up with the inputs around it. It holds the button that opens the file dialog
// and, beside it, the native input that covers the whole box and takes presses
// and drops. HTML allows no input inside a button.
const FileInputElement = tasty({
  qa: 'FileInputWrapper',
  styles: mergeStyles(INPUT_WRAPPER_STYLES, {
    recipe: 'reset button',
    display: 'flex',
    flow: 'row',
    placeItems: 'center start',
    gap: '1x',
    width: '100%',
    textAlign: 'start',
    // The chip sits as far from the left edge as from the top and bottom. The
    // validation icon (`suffix`) takes a text input's cell at the right edge.
    padding: {
      '': '0 (1x - 1bw) 0 (($size - 3x) / 2)',
      suffix: '0 0 0 (($size - 3x) / 2)',
    },
    // The shared box clips its fill to the content box, which the padding
    // would leave unpainted.
    backgroundClip: 'padding-box',
    cursor: {
      '': '$pointer',
      'readonly | disabled': 'default',
    },
    overflow: 'hidden',
    whiteSpace: 'nowrap',
    // A file dragged over the box marks it as the drop target, over its
    // validation color.
    border: {
      'drag-hover': '#primary-accent-text',
    },

    // Takes the box's `flow`, `placeItems` and `gap`, so `styles` sets them.
    Trigger: {
      $: '>',
      recipe: 'reset button',
      display: 'flex',
      flow: 'inherit',
      placeItems: 'inherit',
      gap: 'inherit',
      placeSelf: 'stretch',
      flexGrow: 1,
      width: 'min 0',
      preset: 'inherit',
      textAlign: 'inherit',
      cursor: 'inherit',
    },

    Button: {
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
      // One height at every size, so the label's line fits in a small field
      // too.
      height: '(3x - 2bw)',
      padding: '0 1x',
      preset: 't3m',
      radius: '(1r - 1bw)',
      // Disabled, the chip drops the brand tint for the grey pair a disabled
      // primary button wears. Read-only, it drops it for a neutral one.
      fill: {
        '': '#primary-accent-surface.12',
        'hovered | drag-hover': '#primary-accent-surface.18',
        pressed: '#primary-accent-surface.24',
        readonly: '#surface-text.06',
        disabled: '#primary-accent-disabled-surface',
      },
      // The accent text token, not the accent fill: it keeps AA contrast on
      // the tinted chip in every scheme.
      color: {
        '': '#primary-accent-text',
        readonly: '#surface-text-soft',
        disabled: '#primary-accent-disabled-surface-text',
      },
      transition: 'theme',
    },

    // Both take the room left beside the chip, on one line that ends in an
    // ellipsis. The placeholder is softer than a file name, and still AA.
    Placeholder: {
      flexGrow: 1,
      whiteSpace: 'nowrap',
      textOverflow: 'ellipsis',
      overflow: 'hidden',
      color: {
        '': '#surface-text-soft-2',
        disabled: '#disabled-surface-text',
      },
    },

    Value: {
      flexGrow: 1,
      whiteSpace: 'nowrap',
      textOverflow: 'ellipsis',
      overflow: 'hidden',
      color: {
        '': '#surface-text-soft',
        disabled: '#disabled-surface-text',
      },
    },

    State: {
      $: '>',
      display: 'flex',
      placeItems: 'center',
    },

    ValidationIcon: {
      $: '> State >',
    },

    Input: {
      $: '> input',
      position: 'absolute',
      inset: 0,
      opacity: 0,
      cursor: {
        '': '$pointer',
        'readonly | disabled': 'default',
      },
      zIndex: 10,

      // The browser's own button sits over the chip and keeps its arrow.
      '&::file-selector-button': {
        cursor: 'inherit',
      },
    },
  }),
});

const FileTrigger = tasty({ as: 'button', element: 'Trigger' });

const FileControl = tasty({ as: 'input', element: 'Input' });

/**
 * Keeps the native input from taking a file while read-only. A press on the
 * box, the label and the keyboard all open the file dialog through a click on
 * the input. It isn't `disabled` instead, which would keep it out of focus.
 * Capture handlers, so the ones a caller passes in `inputProps` still run.
 */
const REFUSE_FILE: DOMAttributes<HTMLInputElement> = {
  onClickCapture: (event) => event.preventDefault(),
  onDragOverCapture: (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'none';
  },
  onDropCapture: (event) => event.preventDefault(),
};

export interface CubeFileInputProps
  extends
    ComponentBaseProps,
    FieldLayoutStyleProps,
    Omit<AriaTextFieldProps, 'form' | 'name' | 'errorMessage'>,
    FieldBaseProps<string | null | undefined> {
  /**
   * The size of the input
   * @default default
   */
  size?: 'small' | 'default' | 'large' | string;
  /** The input ref */
  inputRef?: RefObject<HTMLInputElement | null>;
  /** Style map for the input */
  inputStyles?: Styles;
  /**
   * The type of the input
   * @default file
   */
  type?: 'file' | 'text';
  /** Direct input props */
  inputProps?: Props;
  /** The file types that the input should accept */
  accept?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
}

function extractFileNameFromValue(value?: string) {
  return typeof value === 'string'
    ? (value as string).split('\\')?.pop()
    : undefined;
}

function FileInput(allProps: CubeFileInputProps, ref) {
  const { t } = useI18n();
  const tracking = useTracking();

  const props = useFieldProps(allProps, {
    defaultValidationTrigger: 'onChange',
  });

  let {
    id,
    name,
    qa,
    value,
    onChange,
    placeholder,
    inputRef: inputRefProp,
    isDisabled,
    isReadOnly,
    isInvalid,
    isValid,
    inputStyles,
    type = 'file',
    inputProps,
    accept,
    form,
    size = 'default',
  } = props;

  const [dragHover, setDragHover] = useState(false);
  const [currentValue, setValue] = useControlledState(
    value,
    props.defaultValue ?? '',
    onChange,
  );
  const [selection, setSelection] = useState<{
    value: string;
    name: string;
  }>();
  const fileName =
    type === 'file'
      ? extractFileNameFromValue(currentValue)
      : currentValue === selection?.value
        ? selection?.name
        : undefined;
  const reader = useRef<FileReader | null>(null);

  const boxRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const inputRef = useCombinedRefs(inputRefProp);

  useEffect(() => {
    // Browsers only allow clearing a file input programmatically. A reset or
    // external value replacement must also release the old native selection.
    if (inputRef.current && currentValue !== selection?.value) {
      inputRef.current.value = '';
    }
  }, [currentValue, selection, inputRef]);
  useEffect(() => () => reader.current?.abort(), [type]);

  const onLocalChange = useEvent((event: ChangeEvent<HTMLInputElement>) => {
    // A dialog opened before the field turned read-only can still pick a file.
    if (isReadOnly) {
      event.target.value = '';

      return;
    }

    reader.current?.abort();
    const file = event.target.files?.[0];
    const name = file?.name ?? '';
    const commit = (next: string) => {
      setSelection({ value: next, name });
      setValue(next);
    };
    if (type === 'file') {
      commit(event.target.value);
    } else if (file) {
      const nextReader = new FileReader();
      reader.current = nextReader;
      nextReader.onload = () => commit(String(nextReader.result ?? ''));
      nextReader.readAsText(file);
    } else {
      commit('');
    }
  });

  // The box is the root, so `inputStyles` styles the same element and wins
  // over `styles`, as `wrapperStyles` does on the date pickers.
  const { styles, field } = splitFieldLayout(props, {
    overStyles: inputStyles,
  });

  // The button is the control and takes focus. The label points at the native
  // input, so that clicking it opens the file dialog, but the input is hidden
  // from assistive technology. So the button names itself — the label, or its
  // own `aria-label`, then what it says — and takes the field's description and
  // message.
  const {
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
  } = props as AriaLabelingProps;
  // A caller's own label id is kept: the trigger refers to whichever it is.
  const labelId = props.labelProps?.id ?? `${id}-label`;
  const triggerId = `${id}-trigger`;
  const chooseFileId = `${id}-choose-file`;
  const fileNameId = `${id}-file-name`;
  const nameSource =
    ariaLabelledBy ?? (props.label ? labelId : ariaLabel ? triggerId : null);

  const { buttonProps, isPressed: isTriggerPressed } = useButton(
    {
      id: triggerId,
      'aria-label': ariaLabel,
      'aria-labelledby': [nameSource, chooseFileId, fileNameId]
        .filter(Boolean)
        .join(' '),
      'aria-describedby': ariaDescribedBy,
      isDisabled,
      // The keyboard's press, or a screen reader's: the pointer's lands on the
      // native input.
      onPress: () => inputRef.current?.click(),
    },
    triggerRef,
  );
  const { focusProps, isFocused } = useFocus(true);

  // The native input covers the button, so the box takes the pointer's events,
  // for its own looks and for a tooltip around the field, whose handlers
  // `useFocusable` reads. The button keeps the focus and the description.
  const { hoverProps, isHovered } = useHover({ isDisabled });
  const { focusableProps } = useFocusable({ isDisabled }, boxRef);
  const {
    tabIndex: _tabIndex,
    'aria-describedby': _describedBy,
    ...tooltipProps
  } = focusableProps;
  const { pressProps, isPressed } = usePress({
    isDisabled,
    // The keyboard and a screen reader click the native input too, inside the
    // box, so this runs once for each press of the field.
    onPress: (e) =>
      tracking.event?.(
        'Button Press',
        { qa: e.target.getAttribute('data-qa') },
        e.target as HTMLElement,
      ),
  });

  // Expose imperative interface for ref
  useImperativeHandle(ref, () => ({
    ...createFocusableRef(boxRef, triggerRef),
    select() {
      if (inputRef?.current) {
        inputRef.current.select();
      }
    },
    getInputElement() {
      return inputRef?.current;
    },
  }));

  const fileInput = (
    <FileInputElement
      {...mergeProps(tooltipProps, hoverProps, pressProps)}
      ref={boxRef}
      styles={styles}
      mods={{
        hovered: isHovered,
        pressed: isPressed || isTriggerPressed,
        focused: isFocused,
        disabled: isDisabled,
        size,
        selected: !!fileName,
        // A disabled or read-only input takes no drop.
        'drag-hover': dragHover && !isDisabled && !isReadOnly,
        suffix: hasValidationIndicator({ isInvalid, isValid }),
        ...getValidationMods({ isInvalid, isValid }),
        ...getReadOnlyTriggerMods(isReadOnly),
        ...props.mods,
      }}
      onFocus={(e) => {
        // A press on the native input, or on the label, focuses the input.
        if (e.target === inputRef.current) {
          triggerRef.current?.focus();
        }
      }}
    >
      <FileTrigger
        {...mergeProps(
          isDisabled ? omitActivationEventProps(buttonProps) : buttonProps,
          focusProps,
        )}
        ref={triggerRef}
      >
        <div id={chooseFileId} data-element="Button">
          {t('fileInput.chooseFile', 'Choose file')}
        </div>
        <div id={fileNameId} data-element={fileName ? 'Value' : 'Placeholder'}>
          {fileName ||
            placeholder ||
            t('fileInput.noFileSelected', 'No file selected')}
        </div>
      </FileTrigger>
      <FileControl
        {...pickBaseCustomizationProps(props)}
        mods={props.mods}
        ref={inputRef}
        id={id}
        name={name}
        accept={accept}
        qa={qa || 'FileInput'}
        data-input-type="fileinput"
        disabled={isDisabled}
        type="file"
        multiple={false}
        tabIndex={-1}
        aria-hidden="true"
        onChange={onLocalChange}
        onDragEnter={() => {
          setDragHover(true);
        }}
        onDragLeave={() => {
          setDragHover(false);
        }}
        onDrop={() => {
          setDragHover(false);
        }}
        {...inputProps}
        {...(isReadOnly ? REFUSE_FILE : undefined)}
      />
      <ValidationIndicator isInvalid={isInvalid} isValid={isValid} />
    </FileInputElement>
  );

  return wrapWithField(fileInput, {
    ...props,
    ...field,
    labelProps: mergeProps(props.labelProps, { id: labelId }),
  });
}

/**
 * FileInputs are file inputs that allow users to select local files to
 * upload them to the server.
 */
const _FileInput = forwardRef(FileInput);

_FileInput.displayName = 'FileInput';

export { _FileInput as FileInput };
