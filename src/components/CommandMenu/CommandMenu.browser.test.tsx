import { page, userEvent } from 'vitest/browser';

import { renderWithRoot, screen, waitFor } from '../../test';
import { Button } from '../Button/Button';
import { MenuTrigger } from '../Menu/MenuTrigger';

import { CommandMenu } from './CommandMenu';

/**
 * A tray stands on the bottom edge of the screen, no taller than `90dvh`. A
 * menu with a larger cap, or a border outside it, runs below the screen.
 */
describe('CommandMenu height in an overlay', () => {
  afterEach(async () => {
    // Other specs in this project assume the default 414x896.
    await page.viewport(414, 896);
  });

  async function openLongMenu(mobileType: 'popover' | 'tray') {
    renderWithRoot(
      <MenuTrigger mobileType={mobileType}>
        <Button>Open</Button>
        <CommandMenu aria-label="Commands">
          {Array.from({ length: 40 }, (_, index) => (
            <CommandMenu.Item
              key={index}
            >{`Item ${index + 1}`}</CommandMenu.Item>
          ))}
        </CommandMenu>
      </MenuTrigger>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Open' }));

    const menu = await screen.findByTestId('CommandMenu');

    await waitFor(() => {
      const tray = screen.queryByTestId('Tray');

      // A tray slides up as it opens, and has no translate once in place.
      if (tray) expect(getComputedStyle(tray).translate).toBe('none');

      expect(document.getAnimations()).toHaveLength(0);
    });

    return menu;
  }

  it.each([
    [390, 844],
    [390, 568],
  ])(
    'ends a tall tray menu at the bottom of a %ix%i screen',
    async (width, height) => {
      await page.viewport(width, height);

      const menu = await openLongMenu('tray');
      const box = menu.getBoundingClientRect();

      expect(screen.getByTestId('Tray')).toContainElement(menu);
      expect(box.bottom).toBeCloseTo(height, 0);
      expect(box.height).toBeCloseTo(height * 0.9, 0);
    },
  );

  it('keeps its popover cap, with the border outside it', async () => {
    await page.viewport(390, 844);

    const menu = await openLongMenu('popover');

    // `50vh - $size-md`, and a 1px border on each side.
    expect(menu.getBoundingClientRect().height).toBeCloseTo(422 - 32 + 2, 0);
  });
});
