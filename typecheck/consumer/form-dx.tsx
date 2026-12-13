import {
  DateInput,
  Form,
  NumberInput,
  Switch,
  TextInput,
} from '@cube-dev/ui-kit';
import {
  CalendarDate,
  CalendarDateTime,
  Time,
  ZonedDateTime,
} from '@internationalized/date';

import type { FormController } from '@cube-dev/ui-kit';
import type { ReactNode } from 'react';

interface Profile {
  email: string;
  profile: { name: string };
  enabled: boolean;
  amount: number | null;
}

export function FieldTypesConsumer({
  form,
}: {
  form: FormController<Profile>;
}) {
  // @ts-expect-error misspelled literal keys must not silently become dynamic writes
  form.setValue('emali', 123);
  // @ts-expect-error validate the supplied nested path
  form.setValue(['profile', 'naem'], 123);
  // @ts-expect-error immutable snapshots reject nested writes
  form.getValues().profile!.name = 'Grace';
  // @ts-expect-error imperative reads share the same immutable contract
  form.getValue('profile')!.name = 'Grace';

  const field = form.field('email', {
    validate: (value, context) => {
      const text: string | undefined = value;
      const amount: number | null | undefined = context.getValue('amount');
      // @ts-expect-error validator values are inferred from the model
      const number: number = value;
      // @ts-expect-error validation context checks literal paths
      context.getValue('emali');
      void number;
      void amount;
      return text?.includes('@') ? undefined : 'Invalid email';
    },
  });
  const name: string | undefined = Form.useValue(form, ['profile', 'name']);
  const dirty: boolean | undefined = Form.useFieldState(form, 'email')?.dirty;
  const canReset: boolean = Form.useSelector(form, (state) => state.canReset);
  void canReset;
  // @ts-expect-error controller roots reserve capture for reset interception
  const resetCapture = <Form form={form} onResetCapture={() => {}} />;
  void resetCapture;
  // @ts-expect-error descriptors reject invalid literal paths
  form.field('emali');
  // @ts-expect-error declared validation dependencies check literal paths
  form.field('email', { dependsOn: ['emali'] });
  form.field('email', { dependsOn: [['profile', 'name'], 'enabled'] });
  // @ts-expect-error a text input cannot write a boolean field
  const invalid = <TextInput field={form.field('enabled')} />;
  // @ts-expect-error a numeric input cannot write a string field
  const wrongNumber = <NumberInput field={field} />;
  // @ts-expect-error a toggle cannot write a string field
  const wrongToggle = <Switch field={field} />;

  return (
    <Form
      form={form}
      submitValues="all"
      onSubmitFailed={(failure) => {
        if (failure.status === 'invalid') {
          const message: ReactNode = failure.errors.email?.[0];
          console.log(message);
        } else console.log(failure.error);
      }}
    >
      <TextInput field={field} />
      <TextInput field={form.field(['profile', 'name'])} />
      <NumberInput field={form.field('amount')} />
      <Switch field={form.field('enabled')} />
      <output>
        {name}
        {String(dirty)}
      </output>
      {invalid}
      {wrongNumber}
      {wrongToggle}
    </Form>
  );
}

export function DynamicFields({
  form,
  key,
}: {
  form: FormController<Record<string, string>>;
  key: string;
}) {
  form.setValue(key, 'value');
  return <TextInput field={form.field(key)} />;
}

export function DateFieldReads({
  form,
}: {
  form: FormController<{
    date: CalendarDate | null;
    time: Time | null;
    range: { start: CalendarDateTime; end: ZonedDateTime };
  }>;
}) {
  const date: CalendarDate | null | undefined = Form.useValue(form, 'date');
  const time: Time | null | undefined = form.getValue('time');
  const start: CalendarDateTime | undefined = form.getValues().range?.start;
  const end: ZonedDateTime | undefined = form.getFieldSnapshot([
    'range',
    'end',
  ])?.value;
  date?.add({ days: 1 });
  time?.add({ hours: 1 });
  start?.set({ hour: 12 });
  end?.add({ months: 1 });
  return (
    <DateInput
      field={form.field('date', {
        validate: (value, context) => {
          context.getValue('time')?.add({ minutes: 5 });
          return value && value.compare(new CalendarDate(2026, 1, 1)) < 0
            ? 'Choose a later date'
            : undefined;
        },
      })}
    />
  );
}
