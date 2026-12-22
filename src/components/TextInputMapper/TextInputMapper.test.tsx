import {
  act,
  renderWithForm,
  renderWithRoot,
  screen,
  userEvent,
} from '../../test';

import { TextInputMapper } from './TextInputMapper';

import type { CubeTextInputMapperInputProps } from './TextInputMapper';

const valueInput = () => screen.getByRole('textbox', { name: 'Value' });

describe('<TextInputMapper />', () => {
  it('keeps text typed before it turned read-only', async () => {
    const field = (isReadOnly: boolean) => (
      <TextInputMapper name="field" label="Field" isReadOnly={isReadOnly} />
    );
    const { formInstance, rerender } = renderWithForm(field(false), {
      formProps: { defaultValues: { field: { a: '1' } } },
    });

    await userEvent.type(valueInput(), '0');
    rerender(field(true));
    await userEvent.tab();

    expect(valueInput()).toHaveValue('10');
    expect(formInstance.getValues()).toEqual({ field: { a: '10' } });
  });

  it('takes no text from a custom input while read-only', async () => {
    const NativeInput = (props: CubeTextInputMapperInputProps) => (
      <input
        aria-label="Value"
        value={props.value}
        onChange={(event) => props.onChange?.(props.id, event.target.value)}
        onBlur={() => props.onSubmit?.(props.id)}
      />
    );
    const onChange = vi.fn();

    renderWithRoot(
      <TextInputMapper
        isReadOnly
        label="Field"
        value={{ a: '1' }}
        ValueComponent={NativeInput}
        onChange={onChange}
      />,
    );

    await userEvent.type(valueInput(), '0');
    await userEvent.tab();

    expect(valueInput()).toHaveValue('1');
    expect(onChange).not.toHaveBeenCalled();
  });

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
