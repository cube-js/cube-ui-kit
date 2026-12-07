import { act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';

import { renderWithRoot } from '../../../test/render';
import { Checkbox } from '../../Checkbox/Checkbox';
import { CheckboxGroup } from '../../Checkbox/CheckboxGroup';
import { FileInput } from '../../FileInput/FileInput';
import { NumberInput } from '../../NumberInput/NumberInput';
import { Radio } from '../../RadioGroup/Radio';
import { RadioGroup } from '../../RadioGroup/RadioGroup';
import { RangeSlider } from '../../Slider/RangeSlider';
import { Slider } from '../../Slider/Slider';
import { Switch } from '../../Switch/Switch';
import { TagInput } from '../../TagInput/TagInput';
import { TextInput } from '../../TextInput/TextInput';
import { TextInputMapper } from '../../TextInputMapper/TextInputMapper';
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
  });

  it.each([null, 3])(
    "hands a form-bound Slider's onChange a number, from %s",
    async (initial) => {
      const onChange = vi.fn();
      const form = createFormController<{ slider: number | null }>({
        defaultValues: { slider: initial },
      });
      const view = renderWithRoot(
        <Form form={form}>
          <Slider
            field={form.field('slider')}
            label="Slider"
            onChange={onChange}
          />
        </Form>,
      );

      await userEvent.type(view.getByRole('slider'), '{ArrowRight}');

      const next = (initial ?? 0) + 1;
      expect(onChange).toHaveBeenLastCalledWith(next);
      expect(form.getValues()).toEqual({ slider: next });
    },
  );

  it('keeps Slider and RangeSlider controlled through null, a value and reset', async () => {
    const form = createFormController<{
      slider: number | null;
      range: [number, number] | null;
    }>({ defaultValues: { slider: null, range: null } });
    const view = renderWithRoot(
      <StrictMode>
        <Form form={form}>
          <Slider field={form.field('slider')} label="Slider" minValue={5} />
          <RangeSlider field={form.field('range')} label="Range" />
        </Form>
      </StrictMode>,
    );
    const [slider, rangeStart, rangeEnd] = view.getAllByRole('slider');

    // `null` shows every thumb at `minValue`, a range's second one too.
    expect(slider).toHaveValue('5');
    expect(rangeStart).toHaveValue('0');
    expect(rangeEnd).toHaveValue('0');

    act(() => form.setValues({ slider: 10, range: [10, 20] }));
    expect(slider).toHaveValue('10');
    expect(rangeEnd).toHaveValue('20');

    act(() => form.reset());
    expect(form.getValues()).toEqual({ slider: null, range: null });
    expect(slider).toHaveValue('5');
    expect(rangeEnd).toHaveValue('0');

    // A change from the empty value keeps each model's shape.
    await userEvent.type(slider, '{ArrowRight}');
    await userEvent.type(rangeEnd, '{ArrowRight}');
    expect(form.getValues()).toEqual({ slider: 6, range: [0, 1] });
  });
});
