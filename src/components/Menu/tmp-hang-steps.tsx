import { page, server, userEvent } from 'vitest/browser';

import { renderWithRoot, screen } from '../../test/render';
import { Button } from '../Button/Button';

import { Menu } from './Menu';
import { MenuTrigger } from './MenuTrigger';
import { useContextMenu } from './use-context-menu';

const items = () => [
  <Menu.Item key="copy">Copy</Menu.Item>,
  <Menu.SubMenuTrigger key="share-menu">
    <Menu.Item key="share">Share</Menu.Item>
    <Menu>
      <Menu.Item key="link">Link</Menu.Item>
    </Menu>
  </Menu.SubMenuTrigger>,
];

function ContextMenuTarget() {
  const { targetRef, rendered } = useContextMenu<HTMLButtonElement>(
    () => (
      <Menu aria-label="Row actions" footer={<Button>Manage</Button>}>
        {items()}
      </Menu>
    ),
    { mobileType: 'tray' },
  );

  return (
    <>
      <button ref={targetRef} type="button">
        Open
      </button>
      {rendered}
    </>
  );
}

const realFrame = window.requestAnimationFrame;
const spinner = URL.createObjectURL(
  new Blob(['for (;;) Math.sqrt(Math.random());'], { type: 'text/javascript' }),
);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const name = (el: Element | null | undefined) =>
  el ? `${el.tagName}:${(el.textContent ?? '').trim().slice(0, 8)}` : 'null';

export function hangSteps({
  repeat,
  frameDelays = [0],
  load = 0,
}: {
  repeat: number;
  frameDelays?: number[];
  load?: number;
}) {
  const cases = Array.from({ length: repeat }, (_, i) => i).flatMap((run) =>
    frameDelays.flatMap((delay) =>
      ['useContextMenu', 'MenuTrigger'].map((kind) => ({ kind, delay, run })),
    ),
  );

  describe.runIf(server.browser === 'webkit')('hang', () => {
    let workers: Worker[] = [];

    beforeAll(async () => {
      await page.viewport(390, 844);
      workers = Array.from({ length: load }, () => new Worker(spinner));
    });
    afterAll(async () => {
      workers.forEach((worker) => worker.terminate());
      await page.viewport(414, 896);
    });
    beforeEach(() =>
      userEvent.hover(document.documentElement, {
        position: { x: 1, y: 800 },
        force: true,
      }),
    );

    it.each(cases)('$kind frames+$delay #$run', async ({ kind, delay }) => {
      const log: string[] = [];
      const t0 = performance.now();
      let last = t0;
      let result = 'UNFINISHED';

      const at = (message: string) => {
        const now = performance.now();
        const tray = document.querySelector('[data-overlay-layer]');
        const phase = tray
          ? tray
              .getAttributeNames()
              .filter((n) => /^data-(open|enter|exit|unm)/.test(n))
              .map((n) => n.slice(5))
              .join('+')
          : 'none';

        log.push(
          `${Math.round(now - t0)} ${message} | ${name(document.activeElement)} tray=${phase}@${tray ? Math.round(tray.getBoundingClientRect().top) : ''} anims=${document.getAnimations().length} y=${window.scrollY}/${document.documentElement.scrollHeight} menus=${document.querySelectorAll('[role=menu]').length} page=${document.hasFocus()}`,
        );
        last = now;
      };

      const onScroll = (event: Event) =>
        at(
          `  SCROLL ${event.target instanceof Element ? name(event.target) : 'document'}`,
        );
      const onKey = (event: Event) =>
        at(`  ${event.type} ${(event as KeyboardEvent).key}`);
      const onFocus = (event: Event) =>
        at(
          `  ${event.type} ${event.target instanceof Element ? name(event.target) : 'window'}`,
        );
      const events: [string, (event: Event) => void][] = [
        ['scroll', onScroll],
        ['keydown', onKey],
        ['keyup', onKey],
        ['focus', onFocus],
        ['blur', onFocus],
      ];
      events.forEach(([type, fn]) => window.addEventListener(type, fn, true));

      onTestFinished(() => {
        events.forEach(([type, fn]) =>
          window.removeEventListener(type, fn, true),
        );
        window.requestAnimationFrame = realFrame;
        const total = Math.round(last - t0);

        at('finished');
        console.log(
          `TIMELINE ${kind} delay=${delay} load=${load} ${result} ${total}ms` +
            (result === 'ok' && total < 4000 ? '' : `\n${log.join('\n')}`),
        );
      });

      const command = async (keys: string) => {
        at(`> ${keys}`);
        await userEvent.keyboard(keys);
        at(`< ${keys}`);
      };
      const until = async (what: string, ok: () => boolean) => {
        const start = performance.now();

        result = `HANGS in ${what}`;
        while (!ok()) {
          if (performance.now() - start > 6000) {
            result = `STUCK ${what}`;
            at(result);
            throw new Error(result);
          }
          await sleep(20);
        }
        at(what);
        result = `HANGS after ${what}`;
      };
      const item = (label: string) =>
        screen.queryByRole('menuitem', { name: label });
      const button = (label: string) =>
        screen.queryByRole('button', { name: label });
      const focused = (el: () => HTMLElement | null) => () =>
        !!el() && document.activeElement === el();
      const menus = (count: number) => () =>
        screen.queryAllByRole('menu').length === count;

      renderWithRoot(
        <>
          <Button>Before</Button>
          {kind === 'useContextMenu' ? (
            <ContextMenuTarget />
          ) : (
            <MenuTrigger mobileType="tray">
              <Button>Open</Button>
              <Menu footer={<Button>Manage</Button>}>{items()}</Menu>
            </MenuTrigger>
          )}
          <Button>After</Button>
        </>,
      );

      if (delay) {
        window.requestAnimationFrame = (callback) =>
          setTimeout(() => realFrame(callback), delay) as unknown as number;
      }

      button('Open')!.focus();
      await command(
        kind === 'useContextMenu' ? '{Shift>}{F10}{/Shift}' : '{Enter}',
      );
      await until(
        'Copy focused',
        focused(() => item('Copy')),
      );
      await until('no animations', () => document.getAnimations().length === 0);
      item('Share')!.focus();
      await command('{ArrowRight}');
      await until(
        'Link focused',
        focused(() => item('Link')),
      );
      await command('{Tab}');
      await until(
        'Manage focused',
        focused(() => button('Manage')),
      );
      await until('one menu', menus(1));
      await command('{Tab}');
      await until(
        'Share focused',
        focused(() => item('Share')),
      );
      await command('{Escape}');
      await until('no menu', menus(0));
      await until(
        'Open focused',
        focused(() => button('Open')),
      );
      result = 'ok';
    });
  });
}
