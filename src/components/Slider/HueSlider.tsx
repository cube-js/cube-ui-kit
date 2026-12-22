import { Styles, Tokens } from '@tenphi/tasty';
import { forwardRef } from 'react';

import { mergeStyleLayers } from '../../utils/styles';

import { CubeSliderProps, Slider } from './Slider';
import { SliderThumbTokensContext } from './SliderThumb';

import type { FocusableRef } from '@react-types/shared';

// Generate 7 hue stops (0, 60, 120, 180, 240, 300, 359) for full color spectrum
const HUE_STOPS = [0, 60, 120, 180, 240, 300, 359];
const HUE_SATURATION = 80;
const HUE_LIGHTNESS = 50;

const HUE_GRADIENT = HUE_STOPS.map(
  (h) => `okhsl(${h} ${HUE_SATURATION}% ${HUE_LIGHTNESS}%)`,
).join(', ');

/**
 * A hue is an angle, so the value label says so.
 *
 * `unitDisplay: 'narrow'` is what turns `23 deg` into `23°`. Left to the plain
 * number, a caller who wanted the unit had to put it in the label — which then
 * repeated the value the slider already prints beside it.
 */
const HUE_FORMAT_OPTIONS: Intl.NumberFormatOptions = {
  style: 'unit',
  unit: 'degree',
  unitDisplay: 'narrow',
};

const horizontalTrackStyles: Styles = {
  image: `linear-gradient(to right, ${HUE_GRADIENT})`,
  Fill: false,
};

const verticalTrackStyles: Styles = {
  image: `linear-gradient(to top, ${HUE_GRADIENT})`,
  Fill: false,
};

function getHueThumbTokens(hue: number): Tokens {
  return {
    '#slider-thumb': `okhsl(${hue} ${HUE_SATURATION}% ${HUE_LIGHTNESS}%)`,
    '#slider-thumb-hovered': `okhsl(${hue} ${HUE_SATURATION}% ${HUE_LIGHTNESS - 10}%)`,
  };
}

export interface CubeHueSliderProps extends Omit<
  CubeSliderProps,
  'minValue' | 'maxValue' | 'step'
> {
  /** The current hue value (0-359) */
  value?: number;
  /** The default hue value (0-359) */
  defaultValue?: number;
}

function HueSlider(
  props: CubeHueSliderProps,
  ref: FocusableRef<HTMLDivElement>,
) {
  const {
    defaultValue = 0,
    orientation = 'horizontal',
    formatOptions = HUE_FORMAT_OPTIONS,
    thumbStyles: userThumbStyles,
    trackStyles: userTrackStyles,
    ...rest
  } = props;

  const thumbStyles = mergeStyleLayers(
    {
      outline: {
        '': '$ring-width #slider-thumb-hovered.0',
        focused: '$ring-width #slider-thumb-hovered',
      },
    },
    userThumbStyles,
  );

  const trackStyles = mergeStyleLayers(
    orientation === 'vertical' ? verticalTrackStyles : horizontalTrackStyles,
    userTrackStyles,
  );

  return (
    <SliderThumbTokensContext value={getHueThumbTokens}>
      <Slider
        ref={ref}
        defaultValue={defaultValue}
        orientation={orientation}
        maxValue={359}
        formatOptions={formatOptions}
        thumbStyles={thumbStyles}
        trackStyles={trackStyles}
        {...rest}
      />
    </SliderThumbTokensContext>
  );
}

const _HueSlider = forwardRef(HueSlider);

const __HueSlider = Object.assign(_HueSlider as typeof _HueSlider, {
  displayName: 'HueSlider',
});

export { __HueSlider as HueSlider };
