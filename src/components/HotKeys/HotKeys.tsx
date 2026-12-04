import {
  BasePropsWithoutChildren,
  CONTAINER_STYLES,
  ContainerStyleProps,
  filterBaseProps,
  tasty,
} from '@tenphi/tasty';
import { Children, forwardRef, Fragment } from 'react';
import { VisuallyHidden } from 'react-aria';

import { useKeySymbols } from '../../hooks/use-key-symbols';
import { useI18n } from '../../i18n/use-i18n';
import { extractStyles } from '../../utils/styles';
import { Space } from '../Space/Space';
import { Text } from '../Text/Text';

const StyledHotKeys = tasty(Space, {
  qa: 'HotKeys',
  role: 'group',
  styles: {
    display: 'inline-flex',
    flow: 'row',
    gap: '1x',
    placeSelf: 'center',
  },
});

const KeyElement = tasty({
  as: 'kbd',
  styles: {
    display: 'inline-flex',
    // Holds the visually hidden name, which is absolutely positioned: without
    // it, the name escapes a scroller that isn't positioned and makes an
    // outer one scroll.
    position: 'relative',
    placeContent: 'center',
    placeItems: 'center start',
    radius: '1r',
    preset: 'tag',
    boxSizing: 'border-box',
    width: '2.5x max-content max-content',
    height: 'min-content',
    textAlign: 'left',
    whiteSpace: 'nowrap',
    padding: '0 (.5x - 1bw)',
    color: {
      '': '#dark.65',
      'type=primary': '#white',
      'type=inherit': '#current',
    },
    fill: {
      '': '#dark.04',
      'type=primary | type=inherit': '#clear',
    },
    // `1bw` in every type: a hairline on a dense screen, like other borders.
    border: {
      '': '1bw solid #border',
      'type=primary': '1bw solid #white',
      'type=inherit': '1bw solid #current',
    },
  },
});

export interface CubeHotKeysProps
  extends BasePropsWithoutChildren, ContainerStyleProps {
  /**
   * Key combinations, such as `"mod+k, /"`. An array of text, which
   * `<Trans>` passes to a component slot, is joined into one string first.
   */
  children?: string | readonly (string | number)[];
  type?: 'default' | 'primary' | 'inherit';
}

function HotKeys(props: CubeHotKeysProps, ref) {
  const { children, type, ...otherProps } = props;
  const { t } = useI18n();
  const combinations = useKeySymbols(Children.toArray(children).join(''));
  const styles = extractStyles(otherProps, CONTAINER_STYLES);

  // The group has a name only when the caller gives it one. A tooltip or a
  // menu item described by the hint would otherwise say that name in place of
  // the keys ("Redo, Keyboard shortcuts"), and a button would add it to its
  // own label ("Search Keyboard shortcuts").
  return (
    <StyledHotKeys
      qa="HotKeys"
      {...filterBaseProps(otherProps, { eventProps: true, labelable: true })}
      ref={ref}
      styles={styles}
    >
      {/* One cap per combination: its keys are pressed together. "or" is
          read out, so two alternatives don't sound like one sequence. */}
      {combinations.map((combination, index) => (
        <Fragment key={index}>
          {index > 0 && <Text color="#dark-03">{t('hotKeys.or', 'or')}</Text>}
          {/* A screen reader reads the keys' names, not the drawing: a glyph
              read out ("↵") doesn't say which key to press. */}
          <KeyElement data-type={type}>
            <span aria-hidden="true">{combination.text}</span>
            <VisuallyHidden elementType="span">
              {combination.label}
            </VisuallyHidden>
          </KeyElement>
        </Fragment>
      ))}
    </StyledHotKeys>
  );
}

const _HotKeys = forwardRef(HotKeys);

_HotKeys.displayName = 'HotKeys';

export { _HotKeys as HotKeys };
