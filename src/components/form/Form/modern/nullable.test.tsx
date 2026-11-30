import { act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';

import { renderWithRoot } from '../../../../test/render';
import { Checkbox } from '../../../fields/Checkbox/Checkbox';
import { CheckboxGroup } from '../../../fields/Checkbox/CheckboxGroup';
import { FileInput } from '../../../fields/FileInput/FileInput';
import { NumberInput } from '../../../fields/NumberInput/NumberInput';
import { Radio } from '../../../fields/RadioGroup/Radio';
import { RadioGroup } from '../../../fields/RadioGroup/RadioGroup';
import { RangeSlider } from '../../../fields/Slider/RangeSlider';
import { Slider } from '../../../fields/Slider/Slider';
import { Switch } from '../../../fields/Switch/Switch';
import { TagInput } from '../../../fields/TagInput/TagInput';
import { TextInput } from '../../../fields/TextInput/TextInput';
import { TextInputMapper } from '../../../fields/TextInputMapper/TextInputMapper';
import { Form } from '../index';

import { createFormController } from './controller';

describe('nullable modern field models', () => {
  it('preserves API nulls until interaction and restores them on reset', async () => {
    const defaults = {
      enabled: null,
      confirmed: null,
      tags: null,
      choice: null,
    };
    const onValuesChange = vi.fn();
    const onSubmit = vi.fn();
    const form = createFormController<{
      enabled: boolean | null;
      confirmed: boolean | null;
      tags: string[] | null;
      choice: string | null;
    }>({ defaultValues: defaults, onValuesChange, onSubmit });
    const view = renderWithRoot(
      <StrictMode>
        <Form form={form}>
          <Switch field={form.field('enabled', { defaultValue: true })}>
            Enabled
          </Switch>
          <Checkbox field={form.field('confirmed')}>Confirmed</Checkbox>
          <CheckboxGroup
            field={form.field('tags', { defaultValue: ['news'] })}
            label="Tags"
          >
            <Checkbox value="news">News</Checkbox>
          </CheckboxGroup>
          <RadioGroup field={form.field('choice')} label="Choice">
            <Radio value="email">Email</Radio>
          </RadioGroup>
          <Form.Reset>Reset</Form.Reset>
        </Form>
      </StrictMode>,
    );
    const enabled = view.getByRole('switch', { name: 'Enabled' });
    const confirmed = view.getByRole('checkbox', { name: 'Confirmed' });
    const news = view.getByRole('checkbox', { name: 'News' });
    const email = view.getByRole('radio', { name: 'Email' });
    for (const input of [enabled, confirmed, news, email])
      expect(input).not.toBeChecked();
    expect(form.getValues()).toEqual(defaults);
    expect(onValuesChange).not.toHaveBeenCalled();
    expect(view.getByRole('button', { name: 'Reset' })).toBeDisabled();
    await act(async () => {
      await form.submit();
    });
    expect(onSubmit).toHaveBeenLastCalledWith(defaults, expect.anything());

    for (const input of [enabled, confirmed, news, email])
      await userEvent.click(input);
    expect(form.getValues()).toEqual({
      enabled: true,
      confirmed: true,
      tags: ['news'],
      choice: 'email',
    });
    await userEvent.click(view.getByRole('button', { name: 'Reset' }));
    expect(form.getValues()).toEqual(defaults);
    for (const input of [enabled, confirmed, news, email])
      expect(input).not.toBeChecked();
    expect(form.getFieldSnapshot('enabled')).toMatchObject({
      value: null,
      defaultValue: null,
      dirty: false,
      touched: false,
    });
  });

  it('keeps a null tag list null until a value is added, and restores it on reset', async () => {
    const form = createFormController<{ tags: string[] | null }>({
      defaultValues: { tags: null },
    });
    const view = renderWithRoot(
      <StrictMode>
        <Form form={form}>
          <TagInput field={form.field('tags')} label="Tags" />
          <Form.Reset>Reset</Form.Reset>
        </Form>
      </StrictMode>,
    );

    expect(form.getValues()).toEqual({ tags: null });
    expect(view.queryByRole('grid')).not.toBeInTheDocument();

    await userEvent.type(
      view.getByRole('textbox', { name: 'Tags' }),
      'news{Enter}',
    );
    expect(form.getValues()).toEqual({ tags: ['news'] });

    await userEvent.click(view.getByRole('button', { name: 'Reset' }));
    expect(form.getValues()).toEqual({ tags: null });
    expect(view.queryByRole('grid')).not.toBeInTheDocument();
  });

  it('keeps empty scalar, range, file, and mapping fields null in submitted values', async () => {
    // Slider and RangeSlider leave their state uncontrolled for a null model,
    // so a value turns them controlled and the reset back, and React and
    // React Stately say so (CUB-9611). This fails once they stay controlled:
    // then drop it.
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const defaults = {
      text: null,
      number: null,
      slider: null,
      range: null,
      file: null,
      mapping: null,
    };
    const onValuesChange = vi.fn();
    const onSubmit = vi.fn();
    const form = createFormController<{
      text: string | null;
      number: number | null;
      slider: number | null;
      range: [number, number] | null;
      file: string | null;
      mapping: Record<string, string> | null;
    }>({ defaultValues: defaults, onValuesChange, onSubmit });
    renderWithRoot(
      <StrictMode>
        <Form form={form}>
          <TextInput field={form.field('text')} label="Text" />
          <NumberInput field={form.field('number')} label="Number" />
          <Slider field={form.field('slider')} label="Slider" />
          <RangeSlider field={form.field('range')} label="Range" />
          <FileInput field={form.field('file')} label="File" />
          <TextInputMapper field={form.field('mapping')} label="Mapping" />
        </Form>
      </StrictMode>,
    );
    expect(form.getValues()).toEqual(defaults);
    expect(onValuesChange).not.toHaveBeenCalled();
    await act(async () => {
      await form.submit();
    });
    expect(onSubmit).toHaveBeenLastCalledWith(defaults, expect.anything());

    act(() =>
      form.setValues({
        text: 'Hello',
        number: 5,
        slider: 10,
        range: [10, 20],
        file: 'example.txt',
        mapping: { a: 'b' },
      }),
    );
    act(() => form.reset());
    expect(form.getValues()).toEqual(defaults);
    await act(async () => {
      await form.submit();
    });
    expect(onSubmit).toHaveBeenLastCalledWith(defaults, expect.anything());

    expect(warn.mock.calls.map(([message]) => message)).toEqual([
      'WARN: A component changed from uncontrolled to controlled.',
      'WARN: A component changed from uncontrolled to controlled.',
      'WARN: A component changed from controlled to uncontrolled.',
      'WARN: A component changed from controlled to uncontrolled.',
    ]);
    expect(error.mock.calls.map(([message]) => message)).toEqual([
      expect.stringContaining(
        'changing an uncontrolled input to be controlled',
      ),
      expect.stringContaining('changing a controlled input to be uncontrolled'),
    ]);
    warn.mockRestore();
    error.mockRestore();
  });
});
