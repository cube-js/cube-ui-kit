/**
 * Nominal brand of a form controller.
 *
 * A controller carries this symbol, so the form APIs can tell it apart from
 * any other object passed as `form`. The symbol is registered globally, so a
 * controller from another copy of the kit is recognized too.
 */
export const FORM_BACKEND: unique symbol = Symbol.for(
  '@cube-dev/ui-kit/form-backend',
);

/**
 * The brand's value is `'modern'`, a name from when the kit had two engines.
 * It stays: another copy of the kit recognizes a controller by this value.
 */
export interface FormControllerBrand {
  readonly [FORM_BACKEND]: 'modern';
}

export type { FormController } from './engine/controller';

export function isFormController(value: unknown): value is FormControllerBrand {
  return (
    !!value &&
    typeof value === 'object' &&
    (value as Record<PropertyKey, unknown>)[FORM_BACKEND] === 'modern'
  );
}
