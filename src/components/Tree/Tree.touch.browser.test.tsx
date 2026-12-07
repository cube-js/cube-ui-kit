import { renderWithRoot, screen } from '../../test';
import {
  centerOf,
  expectMenuClearOfFinger,
  touchHold,
  useTouchEmulation,
} from '../../test/touch';
import { Menu } from '../Menu/Menu';

import { Tree } from './Tree';

import type { CubeTreeNodeData } from './types';

const DATA: CubeTreeNodeData[] = [
  { key: 'a', title: 'Alpha' },
  { key: 'b', title: 'Beta' },
];

describe('Tree on a touch screen', () => {
  useTouchEmulation();

  // A placement on the row's `useContextMenu` would win over the touch default
  // and open the menu under the finger.
  it('opens a row’s menu above the finger on a long press', async () => {
    const { container } = renderWithRoot(
      // Room above the tree for the menu.
      <div style={{ paddingTop: 200, width: 300 }}>
        <Tree
          contextMenu="context-only"
          treeData={DATA}
          menu={<Menu.Item key="rename">Rename</Menu.Item>}
        />
      </div>,
    );
    const point = centerOf(container.querySelector('[data-qa-key="b"]')!);

    await touchHold(point, 700);

    await screen.findByRole('menu', {}, { timeout: 2000 });
    await expectMenuClearOfFinger(point);
  });
});
