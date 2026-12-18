import { tasty } from '@tenphi/tasty';

import { Block } from '../Block/Block';

import { InternalSpinner } from './InternalSpinner';
import { CubeSpinProps } from './types';

const SpinContainer = tasty(Block, {
  // oxlint-disable-next-line tasty/prefer-shorthand-property -- collapses the line box around the spinner: no preset has a zero line height, and `Block` sets none
  styles: { lineHeight: '0' },
});

export function Spin(props: CubeSpinProps) {
  const { size = 'default', spinning = true, children, styles } = props;

  if (!spinning) {
    return <>{children}</>;
  }

  return (
    <SpinContainer styles={styles}>
      <InternalSpinner size={size} />
    </SpinContainer>
  );
}
