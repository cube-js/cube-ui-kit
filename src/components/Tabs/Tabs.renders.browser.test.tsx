import { useState } from 'react';

import { act, renderWithRoot, screen, userEvent } from '../../test';
import { Menu } from '../Menu/Menu';

import { Tabs } from './Tabs';

const counts = vi.hoisted(() => ({ menuTrigger: 0 }));

vi.mock('../ItemAction/ItemAction', async (importOriginal) => {
  const original =
    await importOriginal<typeof import('../ItemAction/ItemAction')>();
  const { forwardRef } = await import('react');
  const { ItemAction } = original;

  return {
    ...original,
    ItemAction: forwardRef<
      HTMLElement,
      React.ComponentProps<typeof ItemAction>
    >(function CountedItemAction(props, ref) {
      counts.menuTrigger++;

      return <ItemAction {...props} ref={ref as never} />;
    }),
  };
});

/**
 * A tab renders with its list, but its `⋮` doesn't: React Compiler keeps it
 * while its props stay the same. In the browser suite because it runs compiled.
 */
it('renders no ⋮ again when the list renders with the same props', async () => {
  const menu = <Menu.Item key="rename">Rename</Menu.Item>;

  function Page() {
    const [count, setCount] = useState(0);

    return (
      <>
        <button onClick={() => setCount(count + 1)}>Render {count}</button>
        <Tabs contextMenu menu={menu}>
          <Tabs.Tab key="a" title="One" />
          <Tabs.Tab key="b" title="Two" />
        </Tabs>
      </>
    );
  }

  renderWithRoot(<Page />);
  await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
  expect(counts.menuTrigger).toBeGreaterThan(0);
  counts.menuTrigger = 0;

  await userEvent.click(screen.getByText('Render 0'));
  expect(screen.getByText('Render 1')).toBeInTheDocument();
  expect(counts.menuTrigger).toBe(0);
});
