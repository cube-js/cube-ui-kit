import { render, RenderOptions } from '@testing-library/react';
import React from 'react';

import { CubeFormProps } from '../components/Form/Form';
import { Form } from '../components/Form/index';
import { Root } from '../components/Root/Root';

import type { FormController } from '../components/Form/modern/controller';

export function renderWithRoot(
  ui: React.ReactElement,
  options?: Omit<RenderOptions, 'queries' | 'wrapper'>,
) {
  return render(ui, { ...options, wrapper: Root });
}

/**
 * Renders `ui` inside a `<Form>` with its own controller, seeded with
 * `formProps.defaultValues`, and returns that controller as `formInstance`.
 */
export function renderWithForm(
  ui: React.ReactElement,
  options?: Omit<RenderOptions, 'queries' | 'wrapper'> & {
    formProps?: Partial<Omit<CubeFormProps<any>, 'form' | 'defaultValues'>> & {
      defaultValues?: Record<string, unknown>;
    };
  },
) {
  const { formProps, ...testingLibraryOptions } = options ?? {};
  const { defaultValues, ...rootProps } = formProps ?? {};

  let formInstance: FormController<any>;

  return {
    ...render(ui, {
      ...testingLibraryOptions,
      wrapper: function Wrapper({ children }) {
        const form = Form.useController<any>({ defaultValues });
        formInstance = form;

        return (
          <Root>
            <Form {...rootProps} form={form}>
              {children}
            </Form>
          </Root>
        );
      },
    }),
    // @ts-expect-error TS2454
    formInstance,
  } as const;
}

export * from '@testing-library/react';
export { default as userEvent } from '@testing-library/user-event';
