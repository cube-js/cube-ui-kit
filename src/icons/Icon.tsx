import {
  BASE_STYLES,
  BaseProps,
  BaseStyleProps,
  COLOR_STYLES,
  ColorStyleProps,
  mergeStyles,
  OUTER_STYLES,
  OuterStyleProps,
  Styles,
  tasty,
} from '@tenphi/tasty';
import { ForwardedRef, forwardRef, memo, ReactElement } from 'react';

const IconElement = tasty({
  as: 'span',
  styles: {
    display: 'inline-grid',
    placeContent: 'center',
    verticalAlign: 'sub',
    width: '1em 1em',
    height: 'min 1em',
    // The em the box above is sized in, which `size` sets, not text: the
    // `icon` preset would also pin the line height to the icon size, and no
    // preset sets the case alone.
    // oxlint-disable-next-line tasty/prefer-shorthand-property -- the box's em, which `size` sets; see above
    fontSize: '$icon-size',
    transition: 'theme, width, height',
    textAlign: 'center',
    // oxlint-disable-next-line tasty/prefer-shorthand-property -- only the case; see above
    textTransform: 'none',
    textRendering: 'optimizeLegibility',
    '-webkit-font-smoothing': 'antialiased',

    Svg: {
      $: 'svg',
      transition: 'all',
      width: 'min 1em',
      height: '1em 1em',
      strokeWidth: '$stroke-width',
      preset: 'inherit',
    },
  },
  styleProps: [...OUTER_STYLES, ...BASE_STYLES, ...COLOR_STYLES],
});

export interface CubeIconProps
  extends BaseProps, OuterStyleProps, ColorStyleProps, BaseStyleProps {
  size?: Styles['fontSize'];
  stroke?: number;
  children?: ReactElement;
  title?: string;
}

export const Icon = memo(
  forwardRef(function Icon(
    props: CubeIconProps,
    ref: ForwardedRef<HTMLSpanElement>,
  ) {
    const { size, styles, stroke, ...rest } = props;

    // Keeps `styles` itself when there is nothing to add, so tasty's
    // per-object cache still hits.
    const finalStyles =
      size || stroke
        ? mergeStyles(
            styles,
            // oxlint-disable-next-line tasty/no-runtime-styles-mutation, tasty/prefer-shorthand-property -- forwards the consumer's `size` prop to the box's em
            size ? { fontSize: size } : null,
            // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the consumer's `stroke` prop
            stroke ? { '$stroke-width': stroke } : null,
          )
        : styles;

    return <IconElement ref={ref} qa="Icon" {...rest} styles={finalStyles} />;
  }),
);
