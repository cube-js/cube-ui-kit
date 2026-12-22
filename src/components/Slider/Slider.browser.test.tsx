import { userEvent } from 'vitest/browser';

import { act, renderWithRoot, screen } from '../../test';

import { Slider } from './Slider';

/**
 * A press on the track and a drag of the thumb, with a real mouse: both read
 * the track's box, which jsdom sizes at 0.
 */
describe('Slider and the pointer', () => {
  function renderSlider(isReadOnly: boolean) {
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();

    renderWithRoot(
      <div style={{ width: 300, padding: 20 }}>
        <Slider
          label="Volume"
          defaultValue={50}
          isReadOnly={isReadOnly}
          onChange={onChange}
          onChangeEnd={onChangeEnd}
        />
      </div>,
    );

    return {
      onChange,
      onChangeEnd,
      input: screen.getByRole<HTMLInputElement>('slider'),
      thumb: screen.getByTestId('SliderThumb'),
      controls: screen.getByTestId('SliderControls'),
    };
  }

  const pressTrack = ({ controls }: ReturnType<typeof renderSlider>) =>
    userEvent.click(controls, { position: { x: 40, y: 8 } });

  const dragThumb = ({ thumb, controls }: ReturnType<typeof renderSlider>) =>
    userEvent.dragAndDrop(thumb, controls, {
      targetPosition: { x: 40, y: 8 },
    });

  it.each([
    ['a press on the track', pressTrack],
    ['a drag of the thumb', dragThumb],
  ])('%s moves an editable thumb', async (_, act) => {
    const slider = renderSlider(false);

    await act(slider);

    expect(Number(slider.input.value)).toBeLessThan(50);
    expect(slider.onChange).toHaveBeenCalled();
    expect(slider.onChangeEnd).toHaveBeenCalled();
  });

  it.each([
    ['a press on the track', pressTrack],
    ['a drag of the thumb', dragThumb],
  ])('%s only focuses a read-only one', async (_, act) => {
    const slider = renderSlider(true);

    await act(slider);

    expect(slider.input).toHaveValue('50');
    expect(slider.input).toHaveFocus();
    expect(slider.onChange).not.toHaveBeenCalled();
    expect(slider.onChangeEnd).not.toHaveBeenCalled();
  });

  it('ends a drag that a read-only state interrupts', async () => {
    const onChangeEnd = vi.fn();
    const slider = (isReadOnly: boolean) => (
      <div style={{ width: 300, padding: 20 }}>
        <Slider
          label="Volume"
          defaultValue={50}
          isReadOnly={isReadOnly}
          onChangeEnd={onChangeEnd}
        />
      </div>
    );
    const { rerender } = renderWithRoot(slider(false));
    const thumb = screen.getByTestId('SliderThumb');
    const { left, top, width, height } = thumb.getBoundingClientRect();
    const mouse = (type: string, target: EventTarget, dx: number) =>
      act(async () => {
        target.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 1,
            pointerType: 'mouse',
            button: 0,
            buttons: type === 'pointerup' ? 0 : 1,
            clientX: left + width / 2 + dx,
            clientY: top + height / 2,
          }),
        );
      });

    await mouse('pointerdown', thumb, 0);
    await mouse('pointermove', window, -40);

    const { value } = screen.getByRole<HTMLInputElement>('slider');

    expect(Number(value)).toBeLessThan(50);
    expect(thumb).toHaveAttribute('data-dragged');

    rerender(slider(true));
    await mouse('pointermove', window, -80);
    await mouse('pointerup', window, -80);

    expect(screen.getByRole('slider')).toHaveValue(value);
    expect(thumb).not.toHaveAttribute('data-dragged');
    expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith(Number(value));
  });
});
