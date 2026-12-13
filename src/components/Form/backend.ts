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

export interface ModernFormBrand {
  readonly [FORM_BACKEND]: 'modern';
}

export type { FormController } from './modern/controller';

export function isModernFormController(
  value: unknown,
): value is ModernFormBrand {
  return (
    !!value &&
    typeof value === 'object' &&
    (value as Record<PropertyKey, unknown>)[FORM_BACKEND] === 'modern'
  );
}
