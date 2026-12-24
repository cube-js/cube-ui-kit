import {
  ComponentType,
  ForwardedRef,
  forwardRef,
  KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useEvent } from '../../hooks/use-event';
import { useI18n } from '../../i18n/use-i18n';
import { CloseIcon } from '../../icons/CloseIcon';
import { PlusIcon } from '../../icons/PlusIcon';
import { Provider } from '../../providers/Provider';
import { FieldBaseProps } from '../../types/form';
import { mergeProps } from '../../utils/merge-props';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { wrapWithField } from '../../utils/wrap-with-field';
import { Block } from '../Block/Block';
import { Button } from '../Button/Button';
import { ComboBox } from '../ComboBox/ComboBox';
import { Flow } from '../Flow/Flow';
import { useFieldProps } from '../Form/use-field/use-field-props';
import { Grid } from '../Grid/Grid';
import { PasswordInput } from '../PasswordInput/PasswordInput';
import { Space } from '../Space/Space';
import { TextArea } from '../TextArea/TextArea';
import { TextInput } from '../TextInput/TextInput';

import type { AriaLabelingProps } from '@react-types/shared';
import type { ComponentBaseProps } from '../../utils/component-base-props';

type Mapping = {
  key: string;
  value: string;
  id: number;
};

export interface CubeTextInputMapperProps
  extends
    Pick<
      ComponentBaseProps,
      'qa' | 'qaVal' | 'className' | 'style' | 'tokens' | 'mods'
    >,
    FieldBaseProps<Record<string, string> | null | undefined> {
  actionLabel?: string;
  isDisabled?: boolean;
  value?: Record<string, string>;
  onChange?: (value: Record<string, string> | undefined) => void;
  KeyComponent?: ComponentType<CubeTextInputMapperInputProps>;
  ValueComponent?: ComponentType<CubeTextInputMapperInputProps>;
  keyProps?: Partial<CubeTextInputMapperInputProps>;
  valueProps?: Partial<CubeTextInputMapperInputProps>;
  allowsCustomValue?: boolean;
  size?: 'small' | 'medium' | 'large' | (string & {});
}

// Rewrites upper level field component styles
// @TODO: Remove this after the release of new Element API
const PROPS_GRID_HACK = {
  styles: {
    InputArea: {
      gridColumn: {
        '': 'auto',
        'has-sider': 'auto',
      },
    },
  },
};

// remove duplicates in mappings
function removeDuplicates(mappings: Mapping[]) {
  const keys = new Set<string>();

  return mappings.filter(({ key }) => {
    if (keys.has(key)) {
      return false;
    }

    keys.add(key);

    return true;
  });
}

function TextInputMapper(
  props: CubeTextInputMapperProps,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const { t } = useI18n();

  props = useFieldProps(props, {
    defaultValidationTrigger: 'onChange',
    valuePropsMapper: ({ value, onChange }) => ({
      value: value != null ? value : {},
      onChange: onChange,
    }),
  });

  const counterRef = useRef(0);
  // Whether a row holds text that isn't in the value yet.
  const hasDraftRef = useRef(false);

  let {
    qa,
    mods,
    isDisabled,
    isReadOnly,
    isInvalid,
    isValid,
    actionLabel,
    value,
    onChange,
    keyProps,
    valueProps,
    KeyComponent,
    ValueComponent,
    size = 'medium',
    form,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
  } = props as typeof props & AriaLabelingProps;

  // Neither state lets the user add or remove a row.
  const isLocked = isDisabled || isReadOnly;

  // The rows are one field, so they form a group that the label, or the
  // caller's `aria-label`, names and the field's description and message
  // describe. A `<label for>` cannot name a group, so the label gets an id,
  // unless the caller gave it one.
  const labelId = props.labelProps?.id ?? `${props.id}-label`;

  function extractLocalValues(
    value: Record<string, string>,
    localValues: Mapping[],
  ) {
    const valueKeys = Object.keys(value);
    const localKeys = localValues.map(({ key }) => key);

    localKeys.forEach((key) => {
      if (!valueKeys.includes(key) && key !== '') {
        localValues = localValues.filter(({ key: k }) => k !== key);
      }
    });

    Object.entries(value ?? {}).forEach(([key, value]) => {
      const exist = localValues.find(({ key: k }) => k === key);

      if (exist) {
        exist.value = value;
      } else {
        localValues.push({ key, value, id: counterRef.current++ });
      }
    });

    return removeDuplicates(localValues);
  }

  const [mappings, setMappings] = useState(() => {
    return extractLocalValues(value ?? {}, []);
  });

  useEffect(() => {
    hasDraftRef.current = false;
    setMappings(extractLocalValues(value ?? {}, mappings));
  }, [JSON.stringify(value)]);

  const onMappingsChange = useEvent((newMappings: Mapping[]) => {
    hasDraftRef.current = false;

    const newValue = newMappings.reduce(
      (acc, { key, value }) => {
        acc[key.trim()] = value.trim();

        return acc;
      },
      {} as Record<string, string>,
    );

    const keys = Object.keys(newValue);

    if (!keys.length) {
      onChange?.(undefined);
    } else {
      onChange?.(newValue);
    }

    const updatedMappings = extractLocalValues(newValue ?? {}, newMappings);

    if (JSON.stringify(updatedMappings) !== JSON.stringify(mappings)) {
      setMappings(updatedMappings);
    }
  });

  // useEffect(() => {
  //   // focus on the last non-disabled input
  //   setTimeout(() => {
  //     (
  //       ref?.current?.querySelector(
  //         '[data-qa="Mapping"]:last-child input:not([disabled])',
  //       ) as HTMLInputElement
  //     )?.focus();
  //   }, 100);
  // }, [mappings.length]);

  const addNewMapping = useEvent(() => {
    setMappings((prev) => {
      return [...prev, { key: '', value: '', id: counterRef.current++ }];
    });
  });

  const showNewButton = useMemo(() => {
    return (
      !mappings.length || !mappings.some(({ key, value }) => !key || !value)
    );
  }, [mappings]);

  KeyComponent = KeyComponent ?? TextInputMapperInput;
  ValueComponent = ValueComponent ?? TextInputMapperInput;

  const onKeyChange = useEvent((id: number, value: string) => {
    // The rows' own inputs are read-only, but a custom one may not be.
    if (isReadOnly) return;

    hasDraftRef.current = true;
    mappings.forEach((mapping) => {
      if (mapping.id === id) {
        mapping.key = value;
      }
    });

    setMappings([...mappings]);
  });

  const onValueChange = useEvent((id: number, value: string) => {
    if (isReadOnly) return;

    hasDraftRef.current = true;
    mappings.forEach((mapping) => {
      if (mapping.id === id) {
        mapping.value = value;
      }
    });

    setMappings([...mappings]);
  });

  const onSubmit = useEvent(() => {
    // A read-only row still blurs. That changes nothing, unless it holds text
    // typed before the field turned read-only.
    if (isReadOnly && !hasDraftRef.current) return;

    onMappingsChange(mappings);
  });

  const onKeyDown = useEvent((e: KeyboardEvent<HTMLDivElement>) => {
    // if Ctrl+Enter or Cmd+Enter is pressed then add new mapping if that's enabled
    if (
      (e.ctrlKey || e.metaKey) &&
      e.key === 'Enter' &&
      showNewButton &&
      !isLocked
    ) {
      addNewMapping();
    }
  });

  const renderedMappings = useMemo(() => {
    return mappings.map((mapping, index) => {
      const { key, value, id } = mapping;

      return (
        <Grid
          key={id}
          qa="Mapping"
          columns="minmax(0, 1fr) minmax(0, 1fr) min-content"
          gap="1x"
        >
          <KeyComponent
            autoFocus={index === mappings.length - 1}
            id={id}
            isDisabled={isDisabled}
            isInvalid={isInvalid}
            isValid={isValid}
            fieldType="key"
            value={key}
            placeholder={t('textInputMapper.key', 'Key')}
            size={size}
            onChange={onKeyChange}
            onSubmit={onSubmit}
            {...keyProps}
          />
          <ValueComponent
            id={id}
            fieldType="value"
            isDisabled={!key || isDisabled}
            isInvalid={isInvalid}
            isValid={isValid}
            value={value}
            placeholder={t('textInputMapper.value', 'Value')}
            size={size}
            onChange={onValueChange}
            onSubmit={onSubmit}
            {...valueProps}
          />
          <Button
            aria-label={t('textInputMapper.removeMapping', 'Remove mapping')}
            theme="danger"
            type="clear"
            isDisabled={isLocked}
            size={size}
            icon={<CloseIcon />}
            onPress={() => {
              setMappings(mappings.filter((m) => m.id !== id));
              onMappingsChange(mappings.filter((m) => m.id !== id));
            }}
          />
        </Grid>
      );
    });
  }, [JSON.stringify(mappings), t, isDisabled, isLocked, isInvalid, isValid]);

  const element = (
    <Flow
      ref={ref}
      {...pickBaseCustomizationProps(props)}
      mods={mods}
      role="group"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy ?? (props.label ? labelId : undefined)}
      aria-describedby={ariaDescribedBy}
      gap="1x"
      data-qa={qa || 'TextInputMapper'}
      data-input-type="textinputmapper"
      onKeyDown={onKeyDown}
    >
      {/* The rows' inputs read the field's own state here, which may opt out of
          the form's. */}
      <Provider isReadOnly={isReadOnly}>{[...renderedMappings]}</Provider>
      {showNewButton ? (
        <Space gap={0}>
          {/** Hotfix for inconsistent alignment with the label **/}
          <Block styles={{ overflow: 'clip', width: 'max 0px' }}>&nbsp;</Block>
          <Button
            isDisabled={isLocked}
            size={size}
            icon={<PlusIcon />}
            onPress={addNewMapping}
          >
            {actionLabel
              ? actionLabel
              : t('textInputMapper.mapping', 'Mapping')}
          </Button>
        </Space>
      ) : null}
    </Flow>
  );

  return wrapWithField(element, {
    ...props,
    labelProps: mergeProps(props.labelProps, { id: labelId }),
  });
}

export interface CubeTextInputMapperInputProps {
  id: number;
  fieldType: 'key' | 'value';
  inputType?: 'input' | 'combobox' | 'password' | 'textarea';
  size?: 'small' | 'medium' | 'large' | (string & {});
  value?: string;
  options?: string[];
  placeholder?: string;
  onChange?: (id: number, newValue: string) => void;
  onSubmit?: (id: number) => void;
  isDisabled?: boolean;
  isInvalid?: boolean;
  isValid?: boolean;
  autoFocus?: boolean;
  allowsCustomValue?: boolean;
  /**
   * What kind of autofill the browser may offer for the input, as the HTML `autocomplete` token
   * (`off`, `email`, …). Forwarded to the underlying input component.
   */
  autoComplete?: string;
  /**
   * Whether the input holds an identifier, such as an attribute name, rather than prose: no
   * autocapitalization, autocorrect, spellcheck or autofill. Applies to the `input`, `textarea`
   * and `combobox` input types; a `password` input ignores it. See `isIdentifier` on
   * `TextInput`.
   */
  isIdentifier?: boolean;
}

function TextInputMapperInput(props: CubeTextInputMapperInputProps) {
  const {
    id,
    fieldType,
    inputType = 'input',
    options,
    value,
    size = 'medium',
    placeholder,
    allowsCustomValue,
    isIdentifier,
    ...rest
  } = props;

  const onChange = useEvent((newValue: string) => {
    props.onChange?.(id, newValue);
  });

  const onBlur = useEvent(() => {
    props.onSubmit?.(id);
  });

  const onSelectionChange = useEvent((newValue: string) => {
    if (!allowsCustomValue && !options?.includes(newValue)) {
      props.onChange?.(id, '');
    } else {
      props.onChange?.(id, newValue);
    }

    props.onSubmit?.(id);
  });

  const Component = {
    input: TextInput,
    textarea: TextArea,
    password: PasswordInput,
  }[inputType];

  if (inputType === 'combobox') {
    return (
      <ComboBox
        isBare
        qa="AddMapping"
        data-type={fieldType}
        width="auto"
        size={size}
        isIdentifier={isIdentifier}
        {...mergeProps(rest, PROPS_GRID_HACK)}
        id={undefined}
        inputValue={value}
        selectedKey={value}
        labelPosition="top"
        aria-label={placeholder}
        placeholder={placeholder}
        allowsCustomValue={allowsCustomValue}
        onInputChange={onChange}
        onSelectionChange={(val) => onSelectionChange(val ?? '')}
      >
        {(options ?? []).map((option) => (
          <ComboBox.Item key={option}>{option}</ComboBox.Item>
        ))}
      </ComboBox>
    );
  }

  return (
    <Component
      isBare
      qa="AddMapping"
      data-type={fieldType}
      width="auto"
      rows={1}
      size={size}
      isIdentifier={isIdentifier}
      {...mergeProps(rest, PROPS_GRID_HACK)}
      id={undefined}
      value={value}
      labelPosition="top"
      aria-label={placeholder}
      placeholder={placeholder}
      onChange={onChange}
      onBlur={onBlur}
    />
  );
}

const _TextInputMapper = forwardRef(TextInputMapper);

_TextInputMapper.displayName = 'TextInputMapper';

export { _TextInputMapper as TextInputMapper };
