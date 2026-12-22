import { tasty } from '@tenphi/tasty';

export const SliderThumbElement = tasty({
  qa: 'SliderThumb',
  styles: {
    inset: '$slider-thumb-offset-top top, $slider-thumb-offset-left left',
    width: '2x',
    height: '2x',
    fill: {
      '': '(#slider-thumb, #primary)',
      hovered: '(#slider-thumb-hovered, #primary-text)',
      dragged: '(#slider-thumb, #primary)',
      readonly: '(#slider-thumb, #dark-02)',
      valid: '#success',
      invalid: '#danger',
      disabled: '#disabled-surface-text',
    },
    cursor: {
      '': '$pointer',
      readonly: 'default',
    },
    outline: {
      '': '$ring-width #primary-text.0',
      focused: '$ring-width #primary-text',
    },
    // oxlint-disable-next-line tasty/prefer-shorthand-property -- `HueSlider` passes its own whole `outline` as `thumbStyles` and would drop an offset folded into this one
    outlineOffset: '$outline-offset',
    radius: '50%',
    transition: 'theme',
    zIndex: {
      '': 0,
      'collapsed & !stuck': 1,
    },
  },
});

export const SliderTrackContainerElement = tasty({
  qa: 'SliderTrackContainer',
  styles: {
    inset: {
      '': '0 top, 0.875x left',
      horizontal: '0.875x top, 0 left',
    },
    position: 'absolute',
    fill: '#dark-05',
    // The track's thickness, in device pixels.
    '$track-size': '2px',
    height: {
      '': 'initial 10x 100%',
      horizontal: '$track-size',
    },
    width: {
      '': '$track-size',
      horizontal: '100%',
    },
    radius: true,

    Fill: {
      $: '&::before',
      content: '""',
      display: 'block',
      position: 'absolute',
      inset: {
        '': '0 bottom dock',
        horizontal: '0 left dock',
        range: 'auto 0 $slider-range-start 0',
        'range & horizontal': '0 auto 0 $slider-range-start',
      },
      fill: {
        '': '#primary',
        readonly: '#dark-02',
        valid: '#success',
        invalid: '#danger',
        disabled: '#disabled-surface-text',
      },
      width: {
        '': 'auto',
        horizontal: '$slider-value',
        range: 'auto',
        'range & horizontal': '($slider-range-end - $slider-range-start)',
      },
      height: {
        '': '$slider-value',
        horizontal: 'auto',
        range: '($slider-range-end - $slider-range-start)',
        'range & horizontal': 'auto',
      },
    },
  },
});

export const SliderGradationElement = tasty({
  qa: 'SliderGradation',
  styles: {
    position: 'absolute',
    inset: '2x top, 0 left right',

    display: 'flex',
    placeContent: 'space-between',
  },
});

export const SliderGradeElement = tasty({
  qa: 'SliderGrade',
  styles: {
    display: 'grid',
    width: 'max 0',
    placeContent: 'center',
    preset: 'c2',
    color: '#dark-03',
  },
});

export const SliderControlsElement = tasty({
  qa: 'SliderControls',
  styles: {
    position: 'relative',
    height: {
      '': 'initial 8x 100%',
      horizontal: '2x',
    },
    width: {
      '': '2x',
      horizontal: '(100% - 2x)',
    },

    '$slider-thumb-offset-top': {
      '': '0',
      horizontal: '1x',
    },
    '$slider-thumb-offset-left': {
      '': '1x',
      horizontal: '0',
    },
  },
});

export const SliderElement = tasty({
  qa: 'RangeSlider',
  as: 'section',
  styles: {
    display: 'inline-flex',
    verticalAlign: {
      '': 'middle',
      'side-label & !horizontal': 'top',
    },
    position: 'relative',
    height: {
      '': 'initial 10x 100%',
      horizontal: '2x',
    },
    width: {
      '': '2x',
      horizontal: '100%',
    },

    alignItems: 'center',
    flow: {
      '': 'column',
      inputs: 'row',
    },
  },
});
