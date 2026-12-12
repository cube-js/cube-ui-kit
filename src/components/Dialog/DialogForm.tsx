import { CubeDialogProps } from './Dialog';
import { ModernDialogForm } from './ModernDialogForm';

import type { ReactElement } from 'react';
import type { CubeButtonProps } from '../Button/Button';
import type { CubeFormProps } from '../Form/Form';
import type { CubeSubmitButtonProps } from '../Form/SubmitButton';
import type { FieldTypes } from '../Form/types';

/**
 * DialogForms are a specific type of Dialog. They contain forms to fill.
 */
export interface CubeDialogFormProps<T extends object = FieldTypes>
  extends
    Omit<CubeDialogProps, 'children'>,
    Omit<CubeFormProps<T>, 'role' | 'children' | 'width'> {
  width?: CubeDialogProps['width'];
  /** Whether the submit button has a `danger` theme */
  danger?: boolean;
  /** Properties for submit button. Use `children` to change text. */
  submitProps?: Omit<CubeSubmitButtonProps<T>, 'form'>;
  /** Properties for cancel button. Use `children` to change text. */
  cancelProps?: CubeButtonProps;
  /** Preserve form values after submission or dismissal. */
  preserve?: boolean;
  /**
   * Whether Escape, an outside click and the close button ask "Discard
   * changes?" before they close the dialog. Unset, they ask while a field the
   * user edited differs from its default, unless `preserve` is set. An
   * explicit `confirmDismiss` on the `DialogTrigger` or `DialogContainer` wins.
   */
  confirmDismiss?: boolean;
  /** Whether to hide action button so developer can manually specify them */
  noActions?: boolean;
  /** The title of the dialog */
  title?: string;
  /** Children nodes or render function  */
  children?:
    | CubeFormProps<T>['children']
    | ((onLocalDismiss: () => void) => CubeFormProps<T>['children']);
}

/** @deprecated Use `CubeDialogFormProps`: a form has one engine now. */
export type ModernDialogFormProps<T extends object = FieldTypes> =
  CubeDialogFormProps<T>;

export interface CubeDialogFormRef {
  open: () => void;
  close: () => void;
}

export function DialogForm<T extends object = FieldTypes>(
  props: CubeDialogFormProps<T>,
): ReactElement {
  return <ModernDialogForm {...props} />;
}
