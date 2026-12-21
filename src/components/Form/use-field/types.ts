import {
  FieldCoreProps,
  NecessityIndicator,
  ValidateTrigger,
  ValidationProps,
  ValidationState,
} from '../../../types/form';
import { FieldTypes } from '../types';

export interface UseFieldProps<T extends FieldTypes>
  extends FieldCoreProps, ValidationProps {
  /** The initial value of the input. */
  defaultValue?: any;
  /**
   * The validation state of the field
   * @deprecated Use `isInvalid` / `isValid` instead.
   */
  validationState?: ValidationState;
  /** Whether to show valid state */
  showValid?: boolean;
  /** Explicit loading presentation overrides the field's validation state. */
  isLoading?: boolean;
  /** On which event perform the validation for the field */
  validateTrigger?: ValidateTrigger;
  /** Disabled or read-only, a bound field is left out of validation. */
  isDisabled?: boolean;
  isReadOnly?: boolean;
  /**
   * The type of necessity indicator. Read only to tell an explicit request for
   * one apart from an omitted prop — see `suppressNecessityIndicator`.
   */
  necessityIndicator?: NecessityIndicator | null;
}
