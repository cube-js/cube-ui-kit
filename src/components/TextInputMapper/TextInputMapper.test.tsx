import {
  act,
  renderWithForm,
  renderWithRoot,
  screen,
  userEvent,
} from '../../test';

import { TextInputMapper } from './TextInputMapper';

import type {
  CubeTextInputMapperInputProps,
  CubeTextInputMapperProps,
} from './TextInputMapper';

const input = (name: string) => screen.getByRole('textbox', { name });
const valueInput = () => input('Value');

/** A custom part that isn't built from UI Kit inputs, so nothing locks it. */
const NativeInput = (props: CubeTextInputMapperInputProps) => (
  <input
    aria-label={props.fieldType === 'key' ? 'Key' : 'Value'}
    value={props.value}
    onChange={(event) => props.onChange?.(props.id, event.target.value)}
    onBlur={() => props.onSubmit?.(props.id)}
  />
);

describe('<TextInputMapper />', () => {
  it.each([
    ['Key', { a0: '1' }],
    ['Value', { a: '10' }],
  ])(
    'keeps text typed in %s before it turned read-only',
    async (name, next) => {
      const field = (isReadOnly: boolean) => (
        <TextInputMapper name="field" label="Field" isReadOnly={isReadOnly} />
      );
      const { formInstance, rerender } = renderWithForm(field(false), {
        formProps: { defaultValues: { field: { a: '1' } } },
      });

      await userEvent.type(input(name), '0');
      rerender(field(true));
      await userEvent.tab();

      expect(formInstance.getValues()).toEqual({ field: next });
    },
  );

  it.each([
    ['Key', 'a'],
    ['Value', '1'],
  ])(
    'takes no text from a custom %s input while read-only',
    async (name, shown) => {
      const onChange = vi.fn();

      renderWithRoot(
        <TextInputMapper
          isReadOnly
          label="Field"
          value={{ a: '1' }}
          KeyComponent={NativeInput}
          ValueComponent={NativeInput}
          onChange={onChange}
        />,
      );

      await userEvent.type(input(name), '0');
      await userEvent.tab();

      expect(input(name)).toHaveValue(shown);
      expect(onChange).not.toHaveBeenCalled();
    },
  );

  it.each([
    // The value stays, as when the caller refuses the text.
    ['the text was already reported', true, { a: '1' }],
    ['a value from outside replaced the text', false, { a: ' banana ' }],
  ])(
    'reports nothing on a read-only blur when %s',
    async (_, isReported, next) => {
      const onChange = vi.fn();
      const field = (props: Partial<CubeTextInputMapperProps>) => (
        <TextInputMapper label="Field" onChange={onChange} {...props} />
      );
      const { rerender } = renderWithRoot(field({ value: { a: '1' } }));

      await userEvent.type(valueInput(), '0');
      if (isReported) await userEvent.tab();
      onChange.mockClear();

      rerender(field({ value: next, isReadOnly: true }));
      await userEvent.click(valueInput());
      await userEvent.tab();

      expect(onChange).not.toHaveBeenCalled();
    },
  );

  it('disables its buttons, but not an input that opts out', async () => {
    const onChange = vi.fn();

    renderWithRoot(
      <TextInputMapper
        isDisabled
        label="Field"
        value={{ a: '1' }}
        valueProps={{ isDisabled: false }}
        onChange={onChange}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Remove mapping' }),
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Mapping' })).toBeDisabled();

    await userEvent.type(valueInput(), '0');
    await userEvent.tab();

    expect(onChange).toHaveBeenLastCalledWith({ a: '10' });
  });

  it.each([
    ['adds a row on Ctrl+Enter', {}, 2],
    ['adds no row on Ctrl+Enter while read-only', { isReadOnly: true }, 1],
  ])('%s', async (_, props, rows) => {
    renderWithRoot(
      <TextInputMapper label="Field" value={{ a: '1' }} {...props} />,
    );

    act(() => valueInput().focus());
    await userEvent.keyboard('{Control>}{Enter}{/Control}');

    expect(screen.getAllByRole('textbox', { name: 'Value' })).toHaveLength(
      rows,
    );
  });
});
