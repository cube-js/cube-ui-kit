import { page, server, userEvent } from 'vitest/browser';

import { renderWithRoot, screen } from '../../test/render';
import { Button } from '../Button/Button';

import { Menu } from './Menu';
import { useContextMenu } from './use-context-menu';

// Real keys only, while the tray slides in.
function Target() {
  const { targetRef, rendered, isOpen } = useContextMenu<HTMLButtonElement>(
    () => (
      <Menu aria-label="Row actions" footer={<Button>Manage</Button>}>
        <Menu.Item key="copy">Copy</Menu.Item>
        <Menu.SubMenuTrigger key="share-menu">
          <Menu.Item key="share">Share</Menu.Item>
          <Menu>
            <Menu.Item key="link">Link</Menu.Item>
          </Menu>
        </Menu.SubMenuTrigger>
      </Menu>
    ),
    { mobileType: 'tray' },
  );

  return (
    <>
      <button ref={targetRef} data-is-open={isOpen} type="button">
        Open
      </button>
      {rendered}
    </>
  );
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe.runIf(server.browser === 'webkit')('keys', () => {
  beforeAll(() => page.viewport(390, 844));
  afterAll(() => page.viewport(414, 896));

  it.each(
    [0, 1, 2, 3, 4].flatMap((run) =>
      [0, 20, 40, 60, 80, 120, 160, 240].map((wait) => ({ wait, run })),
    ),
  )('after $wait ms #$run', async ({ wait }) => {
    const log: string[] = [];
    let top = 0;
    const tray = () =>
      Math.round(
        document.querySelector('[data-overlay-layer]')?.getBoundingClientRect()
          .top ?? -1,
      );
    const isOpen = () =>
      document.querySelector('[data-is-open]')?.getAttribute('data-is-open') ===
      'true';
    const onScroll = (event: Event) => {
      if (event.target === document) {
        log.push(`scroll y=${window.scrollY} tray@${tray()}`);
      }
    };
    const watch = setInterval(() => (top = Math.max(top, window.scrollY)), 4);

    window.addEventListener('scroll', onScroll, true);
    onTestFinished(() => {
      clearInterval(watch);
      window.removeEventListener('scroll', onScroll, true);
    });
    renderWithRoot(<Target />);
    screen.getByRole('button', { name: 'Open' }).focus();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    for (let i = 0; i < 300 && !isOpen(); i++) await sleep(5);
    await sleep(wait);
    log.push(`keys tray@${tray()}`);
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    log.push(`submenu tray@${tray()} y=${window.scrollY}`);
    await userEvent.keyboard('{Tab}');
    await sleep(500);

    const result = isOpen() ? 'open' : 'CLOSED';

    console.log(`KEYS wait=${wait} ${result} top=${top} | ${log.join(' | ')}`);
    expect(result).toBe('open');
  });
});
