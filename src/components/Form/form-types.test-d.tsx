import { createRef } from 'react';

import { DialogForm } from '../Dialog/DialogForm';
import { TextInput } from '../TextInput/TextInput';

import { CubeFormProps, ModernFormProps } from './Form';

import { Form } from './index';

import type { FormController } from './index';

/**
 * Type fixtures for the `<Form>` props. Compiled by `pnpm test:types`
 * (`tsconfig.typecheck.json`, a CI step; not part of `pnpm test` or the
 * pre-push hook); nothing here runs. Covered: direct `<Form>` usage, a
 * pass-through wrapper, `DialogForm`, an explicit external controller, and
 * the controller every root requires.
 *
 * The fixtures in `typecheck/consumer/`, compiled against `dist/` by
 * `pnpm test:types:consumer`, also verify the emitted public declarations.
 */

interface Values {
  name: string;
  port: number;
}

export function DirectUsage() {
  const form = Form.useController<Values>({ defaultValues: { name: 'x' } });
  const ref = createRef<HTMLFormElement>();

  expectTypeOf(form).toEqualTypeOf<FormController<Values>>();

  return (
    <Form<Values>
      ref={ref}
      form={form}
      onSubmit={(values) => {
        expectTypeOf(values.name).toEqualTypeOf<string | undefined>();
      }}
      onValuesChange={(values) => {
        expectTypeOf(values.port).toEqualTypeOf<number | undefined>();
      }}
    >
      <TextInput name="name" label="Name" />
    </Form>
  );
}

export function PassThroughWrapper(props: CubeFormProps<Values>) {
  return <Form {...props} />;
}

export function DialogUsage() {
  const form = Form.useController<Values>();

  return (
    <DialogForm<Values> form={form} title="Settings" onSubmit={() => {}}>
      <TextInput name="name" label="Name" />
    </DialogForm>
  );
}

export function ExternalController({ form }: { form: FormController<Values> }) {
  return <TextInput name="name" label="Name" form={form} />;
}

export function RootsRequireAController() {
  const form = Form.useController<Values>();

  // @ts-expect-error a root needs the controller from Form.useController()
  const bare = <Form />;

  // @ts-expect-error defaults belong on Form.useController({ defaultValues })
  const defaults = <Form form={form} defaultValues={{ name: 'x' }} />;

  return [bare, defaults];
}

test('CubeFormProps requires the controller of its model', () => {
  // `Pick` keeps the modifier, so this fails if `form` turns optional.
  expectTypeOf<Pick<CubeFormProps<Values>, 'form'>>().toEqualTypeOf<{
    form: FormController<Values>;
  }>();
  expectTypeOf<Omit<CubeFormProps<Values>, 'form'>>().not.toMatchTypeOf<
    CubeFormProps<Values>
  >();
});

test('ModernFormProps is a deprecated alias of CubeFormProps', () => {
  expectTypeOf<ModernFormProps<Values>>().toEqualTypeOf<
    CubeFormProps<Values>
  >();
});
