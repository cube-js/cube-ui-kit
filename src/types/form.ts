import { Styles } from '@tenphi/tasty';
import { ReactNode, Ref } from 'react';

import type { KeyboardEvent as AriaKeyboardEvent } from '@react-types/shared';
import type { FormController } from '../components/Form/engine/controller';
import type { FormField } from '../components/Form/engine/field';
import type {
  FormValidationContext,
  StoreValidationRule,
} from '../components/Form/engine/validation';
import type { FormPath } from '../components/Form/engine/values';
import type { Props } from './props';

/** ValidationResult type for error message functions */
export interface ValidationResult {
  /** Whether the value is invalid */
  isInvalid: boolean;
  /** List of validation error messages */
  validationErrors: string[];
  /** Native browser validation details */
  validationDetails: ValidityState;
}

/** Where to place label relative to input */
export type LabelPosition = 'side' | 'top' | 'split';
/**
 * The type of necessity indicator: `'icon'` renders the asterisk, `'label'` the
 * `(required)` / `(optional)` text. `null` suppresses the indicator entirely.
 */
export type NecessityIndicator = 'icon' | 'label';

/**
 * The validation state of the field
 * @deprecated Use `isInvalid` / `isValid` instead.
 */
export type ValidationState = 'invalid' | 'valid';

/** Resolved validation state of the field */
export interface ValidationProps {
  /** Whether the field is in an invalid state. Takes precedence over `isValid`. */
  isInvalid?: boolean;
  /** Whether the field is in a valid state */
  isValid?: boolean;
}

/** On which event perform the validation for the field */
export type ValidateTrigger = 'onBlur' | 'onChange' | 'onSubmit';

/**
 * A rule on an input. Its `validator` may return any value: `undefined`, `null`
 * and `''` pass, anything else is the error.
 */
export interface FieldValidationRule extends Omit<
  StoreValidationRule<any>,
  'validator'
> {
  [key: string]: any;
  validator?: (
    rule: any,
    value: any,
    context: FormValidationContext<any>,
  ) => any;
}

/** Core field identity and validation props */
export interface FieldCoreProps<Value = unknown> {
  /** Typed field descriptor. Its form, path, and supplied options override matching input props. */
  field?: FormField<Value>;

  /** The unique ID of the field */
  id?: string;
  /** The id prefix for the field to avoid collisions between forms */
  idPrefix?: string;
  /** Literal name, or a nested tuple path. */
  name?: FormPath;
  /** The form controller, for an input outside its `<Form>` */
  form?: FormController<any>;
  /** Function that checks whether to perform update of the form state. */
  shouldUpdate?: boolean | ((prevValues, nextValues) => boolean);
  /** Validation rules */
  rules?: (FieldValidationRule | any[])[];
  /** Manual function revision, skipping source comparison. Declarative constraints are always compared. */
  rulesKey?: string;
  /** Field paths that trigger revalidation. Declare conditional validator reads too. */
  dependsOn?: readonly FormPath[];
  /** External validator inputs, compared by Object.is (e.g. organizationId). */
  deps?: readonly unknown[];
  /** Rule error ordering policy; defaults to the controller policy. */
  errorPolicy?: 'first' | 'all';
  /** Debounce in milliseconds for validation */
  validationDelay?: number;
  /** Fields retain their value on unmount by default. */
  preserve?: boolean;
  /** Field dirty comparison override. Values must be immutable. */
  isEqual?: (previous: unknown, next: unknown) => boolean;
  /**
   * @deprecated Use `errorMessage` for error messages and `description` for field descriptions instead.
   * Fallback text used only when errorMessage is undefined.
   */
  message?: ReactNode;
  /** Description for the field. Will be placed below the label */
  description?: ReactNode;
  /**
   * Error text shown in danger state. Undefined allows the generated error or
   * message fallback; null, false or an empty string explicitly suppresses it.
   */
  errorMessage?: ReactNode;
  /**
   * Whether the field is required. Drives `aria-required`, adds a `required`
   * validation rule, and — unlike a `required` rule on its own — marks the
   * label with the necessity indicator.
   */
  isRequired?: boolean;
  /**
   * Whether the field is optional. Purely presentational: it marks the label
   * with an `(optional)` note and changes no validation behaviour. Ignored when
   * the field is required.
   */
  isOptional?: boolean;
  /** Custom label props */
  labelProps?: Props;
}

/**
 * Selection contract for the toggle-style fields — `Switch` and `Checkbox`.
 *
 * These signatures mirror React Aria's selection props and keep the shared
 * toggle contract explicit when combined with UI Kit's field props.
 *
 * `Radio` deliberately does not use this: a single radio has no `onChange` in
 * React Aria — selection is owned by its `Radio.Group`.
 */
export interface ToggleSelectionProps {
  /** Whether the control is selected (controlled). */
  isSelected?: boolean;
  /** Whether the control is selected initially (uncontrolled). */
  defaultSelected?: boolean;
  /** Handler that is called when the selection state changes. */
  onChange?: (isSelected: boolean) => void;
}

/**
 * Keyboard handlers for the text fields built on `useTextField` /
 * `useNumberField` — `TextInput`, `TextArea`, `PasswordInput`, `NumberInput`.
 * `ComboBox` and `SearchComboBox` reuse `onKeyDown`: their input runs it
 * through `useKeyboard`, so it receives the same event.
 *
 * React Aria attaches these to the input or textarea. Declaring them here
 * gives all supported text fields the same public keyboard event contract.
 *
 * Keep these signatures identical to React Aria's `KeyboardEvents`: the
 * handler receives React Aria's keyboard event, whose propagation stops after
 * the handler unless it calls `e.continuePropagation()`. `Escape` and `Tab`
 * are the exception in every field: they go on to a surrounding overlay
 * unless the field acts on them or the handler calls `e.preventDefault()`.
 */
export interface TextFieldKeyboardProps {
  /** Handler that is called when a key is pressed. */
  onKeyDown?: (e: AriaKeyboardEvent) => void;
  /** Handler that is called when a key is released. */
  onKeyUp?: (e: AriaKeyboardEvent) => void;
}

export interface FieldBaseProps<Value = unknown>
  extends FormBaseProps, FieldCoreProps<Value> {
  /** The label of the field */
  label?: ReactNode;
  /** An additional content next to the label */
  extra?: ReactNode;
  necessityIndicator?: NecessityIndicator | null;
  labelSuffix?: ReactNode;
  /**
   * Tooltip content for an info badge rendered next to the field's label.
   * Shown only when the field has a `label`.
   *
   * Formerly `tooltip`. That name now belongs to the control alone, as it does
   * on `Item` and `Button`: a component that is both a field and a trigger —
   * `Select`, `Radio` — no longer has one prop meaning two things.
   */
  labelTooltip?: ReactNode;
  /** Whether the element should receive focus on render */
  autoFocus?: boolean;
  /** Whether the field is hidden. */
  isHidden?: boolean;
  /** Whether the field is disabled. */
  isDisabled?: boolean;
  /** Whether the field is loading. */
  isLoading?: boolean;
  labelPosition?: LabelPosition;
  labelStyles?: Styles;
  /**
   * The field label's element: the visible one, or the visually hidden one of
   * a bare field. `null` when the field has no `label`. The field's own `ref`
   * is its control's, with or without the field chrome.
   */
  labelRef?: Ref<HTMLElement>;
  /** Whether the field is inside the form. Private field. */
  insideForm?: boolean;
  fieldProps?: Props;
  fieldStyles?: Styles;
  messageStyles?: Styles;
  /**
   * Whether to render only the control, without field layout, description or
   * messages. A supplied label stays accessible but visually hidden; binding
   * and invalid state are unaffected.
   *
   * Unset, a field renders its chrome when there is something to show: a
   * non-empty `label`, a form binding, or a `description`, `errorMessage`,
   * `message`, `fieldStyles`, `fieldProps` or `isHidden` prop, whatever it
   * holds, and on `TextInput`, `TextArea`, `PasswordInput` and `NumberInput` a
   * `validate`. Pass `isBare` for an inline field with no room for them, and
   * `isBare={false}` to render the chrome anyway.
   */
  isBare?: boolean;
  /**
   * @deprecated Pass `isBare={false}` instead. Renders the field chrome even
   * with nothing to show; an explicit `isBare` wins.
   */
  forceField?: boolean;
}

export interface FormBaseProps extends ValidationProps {
  /** Styles of the label */
  labelStyles?: Styles;
  /** Where to place label relative to input */
  labelPosition?: LabelPosition;
  /** Whether the field presents required mark */
  requiredMark?: boolean;
  /** The type of necessity indicator */
  necessityIndicator?: NecessityIndicator | null;
  /** Whether the field is read only */
  isReadOnly?: boolean;
  /**
   * The validation state of the field
   * @deprecated Use `isInvalid` / `isValid` instead.
   */
  validationState?: ValidationState;
  /** On which event perform validation for the field */
  validateTrigger?: ValidateTrigger;
  /** Whether to show valid state */
  showValid?: boolean;
}

export type ValidationRuleBase = { [key: string]: any } & {
  required?: boolean;
  message?: string;
};

export type ValidationRule = ValidationRuleBase & {
  validator?: (ValidationRule, any) => Promise<string | void>;
};
