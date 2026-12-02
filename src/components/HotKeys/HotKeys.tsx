import {
  BasePropsWithoutChildren,
  CONTAINER_STYLES,
  ContainerStyleProps,
  filterBaseProps,
  tasty,
} from '@tenphi/tasty';
import { Children, forwardRef, Fragment } from 'react';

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
  role: 'text',
  styles: {
    display: 'inline-flex',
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
    border: {
      '': true,
      'type=primary': '#white',
      'type=inherit': '#current',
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

  // The group has a name only when the caller gives it one. A tooltip, a menu
  // item or a button that reads its text from the hint would otherwise say
  // that name in place of the keys ("Redo, Keyboard shortcuts").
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
          <KeyElement
            data-type={type}
            as="kbd"
            role="text"
            aria-label={combination.label}
          >
            {combination.text}
          </KeyElement>
        </Fragment>
      ))}
    </StyledHotKeys>
  );
}

const _HotKeys = forwardRef(HotKeys);

_HotKeys.displayName = 'HotKeys';

export { _HotKeys as HotKeys };
