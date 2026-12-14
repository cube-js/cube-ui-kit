import { Form, TextInput } from '@cube-dev/ui-kit';

import type { FormController, FormState } from '@cube-dev/ui-kit';

interface Values {
  amount: number;
  name: string;
}

export function Consumer() {
  const form: FormController<Values> = Form.useController<Values>({
    defaultValues: { amount: 1 },
  });
  const amount: number | undefined = Form.useSelector(
    form,
    (state) => state.values.amount,
  );
  const state: FormState<Values> = form.getSnapshot();
  const subscribed = (
    <Form form={form}>
      <Form.Subscribe form={form} selector={(value) => value.values.amount}>
        {(value) => <span>{value?.toFixed(2)}</span>}
      </Form.Subscribe>
    </Form>
  );
  // @ts-expect-error defaults must be seeded on the controller
  const defaults = <Form form={form} defaultValues={{ amount: 2 }} />;
  const bound = <TextInput name="name" label="Name" form={form} />;
  // @ts-expect-error an input's `form` is a controller, not a native form id
  const native = <TextInput name="name" label="Name" form="settings" />;
  return (
    <>
      {subscribed}
      {defaults}
      {bound}
      {native}
      {amount}
      {String(state.isDirty)}
    </>
  );
}
