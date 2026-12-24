import { act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';

import { renderWithRoot } from '../../../test/render';
import { Checkbox } from '../../Checkbox/Checkbox';
import { CheckboxGroup } from '../../Checkbox/CheckboxGroup';
import { Radio } from '../../RadioGroup/Radio';
import { RadioGroup } from '../../RadioGroup/RadioGroup';
import { RangeSlider } from '../../Slider/RangeSlider';
import { Slider } from '../../Slider/Slider';
import { Switch } from '../../Switch/Switch';
import { TagInput } from '../../TagInput/TagInput';
import { Form } from '../index';

import { createFormController } from './controller';

// Every field shows `null` as empty and resets: `field-promises.test.tsx`.
describe('nullable field models', () => {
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

  it('adds a tag to a null tag list', async () => {
    const form = createFormController<{ tags: string[] | null }>({
      defaultValues: { tags: null },
    });
    const view = renderWithRoot(
      <Form form={form}>
        <TagInput field={form.field('tags')} label="Tags" />
      </Form>,
    );

    await userEvent.type(view.getByRole('textbox'), 'news{Enter}');
    expect(form.getValues()).toEqual({ tags: ['news'] });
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

  it('shows a null Slider and RangeSlider at the minimum, and changes from there', async () => {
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

    // A change from the empty value keeps each model's shape.
    await userEvent.type(slider, '{ArrowRight}');
    await userEvent.type(rangeEnd, '{ArrowRight}');
    expect(form.getValues()).toEqual({ slider: 6, range: [0, 1] });
  });
});
