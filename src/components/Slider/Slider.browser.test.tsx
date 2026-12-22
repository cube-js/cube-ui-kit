import { userEvent } from 'vitest/browser';

import { renderWithRoot, screen } from '../../test';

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
});
