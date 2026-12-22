import { createRef } from 'react';

import {
  act,
  renderWithForm,
  renderWithRoot,
  screen,
  userEvent,
} from '../../test';

import { HueSlider } from './HueSlider';
import { RangeSlider } from './RangeSlider';
import { Slider } from './Slider';

import type { FocusableRefValue } from '@react-types/shared';

describe('Slider ref', () => {
  it('reaches a Slider', () => {
    const ref = createRef<FocusableRefValue<HTMLDivElement>>();

    renderWithRoot(<Slider ref={ref} label="Volume" defaultValue={10} />);

    expect(ref.current?.UNSAFE_getDOMNode()).toContainElement(
      screen.getByRole('slider'),
    );
  });

  it('reaches a RangeSlider', () => {
    const ref = createRef<FocusableRefValue<HTMLDivElement>>();

    renderWithRoot(
      <RangeSlider ref={ref} label="Range" defaultValue={[10, 20]} />,
    );

    expect(ref.current?.UNSAFE_getDOMNode()).toContainElement(
      screen.getAllByRole('slider')[0],
    );
  });
});

describe('Slider ref focus()', () => {
  it('focuses the thumb of a Slider', () => {
    const ref = createRef<FocusableRefValue<HTMLDivElement>>();

    renderWithRoot(<Slider ref={ref} label="Volume" defaultValue={10} />);

    act(() => ref.current?.focus());

    expect(screen.getByRole('slider')).toHaveFocus();
  });

  it('focuses the thumb of a HueSlider', () => {
    const ref = createRef<FocusableRefValue<HTMLDivElement>>();

    renderWithRoot(<HueSlider ref={ref} label="Hue" defaultValue={120} />);

    act(() => ref.current?.focus());

    expect(screen.getByRole('slider')).toHaveFocus();
  });

  it('focuses the first thumb of a RangeSlider', () => {
    const ref = createRef<FocusableRefValue<HTMLDivElement>>();

    renderWithRoot(
      <RangeSlider ref={ref} label="Range" defaultValue={[10, 20]} />,
    );

    act(() => ref.current?.focus());

    expect(screen.getAllByRole('slider')[0]).toHaveFocus();
  });
});

/**
 * A slider's `isDisabled` reaches all of it: the field mutes its label and
 * hides its message, and the track and thumbs are disabled. `Slider` and
 * `RangeSlider` used to hand it to the track and thumbs only, so the field
 * never saw it, and a disabled form reached the field and thumbs but not the
 * track.
 */
describe.each([
  [
    'Slider',
    (props: object) => <Slider label="Volume" defaultValue={10} {...props} />,
  ],
  [
    'RangeSlider',
    (props: object) => (
      <RangeSlider label="Volume" defaultValue={[10, 20]} {...props} />
    ),
  ],
  [
    'HueSlider',
    (props: object) => (
      <HueSlider label="Volume" defaultValue={120} {...props} />
    ),
  ],
] as const)('a disabled %s', (_, render) => {
  // The label, the track and every thumb agree.
  function expectDisabled(isDisabled: boolean) {
    expect(screen.getByTestId('Label').hasAttribute('data-disabled')).toBe(
      isDisabled,
    );
    expect(
      screen.getByTestId('SliderTrackContainer').hasAttribute('data-disabled'),
    ).toBe(isDisabled);

    for (const thumb of screen.getAllByRole('slider')) {
      expect((thumb as HTMLInputElement).disabled).toBe(isDisabled);
    }
  }

  it('is disabled as a whole', () => {
    renderWithRoot(render({ isDisabled: true }));

    expectDisabled(true);
  });

  it('hides its error message, as every disabled field does', () => {
    renderWithRoot(
      render({ isDisabled: true, isInvalid: true, errorMessage: 'Too loud' }),
    );

    expect(screen.queryByText('Too loud')).not.toBeInTheDocument();
  });

  // A wrapper that forwards an unset `isDisabled` must not enable it; an
  // explicit `false` does, as on every other field.
  it.each([
    ['is disabled as a whole in a disabled form', {}, true],
    [
      'stays disabled given isDisabled={undefined}',
      { isDisabled: undefined },
      true,
    ],
    ['is enabled given isDisabled={false}', { isDisabled: false }, false],
  ])('%s', (__, props, isDisabled) => {
    renderWithForm(render({ name: 'volume', ...props }), {
      formProps: { isDisabled: true },
    });

    expectDisabled(isDisabled);
  });
});

describe('Slider value={null}', () => {
  it('keeps a Slider controlled, with its thumb at minValue', async () => {
    const onChange = vi.fn();

    renderWithRoot(
      <Slider label="Volume" value={null} minValue={5} onChange={onChange} />,
    );
    const thumb = screen.getByRole('slider');

    expect(thumb).toHaveValue('5');

    await userEvent.type(thumb, '{ArrowRight}');

    expect(onChange).toHaveBeenLastCalledWith(6);
    expect(thumb).toHaveValue('5');
  });

  it('shows both thumbs of a RangeSlider at minValue', async () => {
    const onChange = vi.fn();

    renderWithRoot(
      <RangeSlider label="Range" value={null} onChange={onChange} />,
    );
    const [start, end] = screen.getAllByRole('slider');

    expect(start).toHaveValue('0');
    expect(end).toHaveValue('0');

    await userEvent.type(end, '{ArrowRight}');

    expect(onChange).toHaveBeenLastCalledWith([0, 1]);
    expect(end).toHaveValue('0');
  });
});

/**
 * The thumb shows the hue the slider holds. `HueSlider` used to color it from
 * its own props, so in a form it stayed at hue 0 until the user moved it.
 */
describe('HueSlider thumb color', () => {
  const thumbColor = () =>
    screen
      .getByTestId('SliderThumb')
      .style.getPropertyValue('--slider-thumb-color');

  /** The thumb color of a `HueSlider` that holds `hue` outside a form. */
  function colorOf(hue: number) {
    const { unmount } = renderWithRoot(
      <HueSlider label="Hue" defaultValue={hue} />,
    );
    const color = thumbColor();

    unmount();

    return color;
  }

  it("follows the form's value", async () => {
    const [initial, set, moved] = [200, 100, 101].map(colorOf);

    expect(new Set([initial, set, moved, colorOf(0)]).size).toBe(4);

    const { formInstance } = renderWithForm(
      <HueSlider name="hue" label="Hue" />,
      { formProps: { defaultValues: { hue: 200 } } },
    );

    expect(thumbColor()).toBe(initial);

    act(() => formInstance.setValue('hue', 100));
    expect(thumbColor()).toBe(set);

    act(() => screen.getByRole('slider').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(formInstance.getValue('hue')).toBe(101);
    expect(thumbColor()).toBe(moved);

    act(() => formInstance.reset());
    expect(thumbColor()).toBe(initial);
  });

  it("shows a read-only form's value", () => {
    const expected = colorOf(200);

    renderWithForm(<HueSlider name="hue" label="Hue" />, {
      formProps: { defaultValues: { hue: 200 }, isReadOnly: true },
    });

    expect(thumbColor()).toBe(expected);
  });

  it('follows the user outside a form', async () => {
    const expected = colorOf(201);

    renderWithRoot(<HueSlider label="Hue" defaultValue={200} />);

    act(() => screen.getByRole('slider').focus());
    await userEvent.keyboard('{ArrowRight}');

    expect(thumbColor()).toBe(expected);
  });

  it('gives way to `thumbTokens`', () => {
    renderWithForm(
      <HueSlider
        name="hue"
        label="Hue"
        thumbTokens={{ '#slider-thumb': 'rgb(1 2 3)' }}
      />,
      { formProps: { defaultValues: { hue: 200 } } },
    );

    expect(thumbColor()).toBe('rgb(1 2 3)');
  });
});
