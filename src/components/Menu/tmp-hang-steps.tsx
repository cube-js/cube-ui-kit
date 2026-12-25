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
  const { targetRef, rendered, isOpen } = useContextMenu<HTMLButtonElement>(
    () => (
      <Menu aria-label="Row actions" footer={<Button>Manage</Button>}>
        {items()}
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

const realFrame = window.requestAnimationFrame;
const spinner = URL.createObjectURL(
  new Blob(['for (;;) Math.sqrt(Math.random());'], { type: 'text/javascript' }),
);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const name = (el: Element | null | undefined) =>
  el ? `${el.tagName}:${(el.textContent ?? '').trim().slice(0, 8)}` : 'null';

export function hangSteps({
  repeat,
  kinds = ['useContextMenu', 'MenuTrigger'],
  loop = false,
  load = 0,
}: {
  repeat: number;
  kinds?: string[];
  loop?: boolean;
  load?: number;
}) {
  const cases = Array.from({ length: repeat }, (_, i) => i).flatMap((run) =>
    kinds.map((kind) => ({ kind, run })),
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

    it.each(cases)(
      '$kind #$run',
      async ({ kind, run }) => {
        const log: string[] = [];
        const t0 = performance.now();
        let last = t0;
        let result = 'UNFINISHED';
        let looping = false;

        const isClosed = () => {
          const target = [
            ...document.querySelectorAll('[data-is-open], [aria-expanded]'),
          ].find((el) => el.textContent?.trim() === 'Open');
          return (
            (target?.getAttribute('data-is-open') ??
              target?.getAttribute('aria-expanded')) !== 'true'
          );
        };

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
            `${Math.round(now - t0)} ${message} | ${name(document.activeElement)} tray=${phase}@${tray ? Math.round(tray.getBoundingClientRect().top) : ''} anims=${document.getAnimations().length} y=${window.scrollY}/${document.documentElement.scrollHeight} menus=${document.querySelectorAll('[role=menu]').length} closed=${isClosed()} ${document.visibilityState}`,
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
          looping = false;
          const total = Math.round(last - t0);

          at('finished');
          console.log(
            `TIMELINE ${kind} loop=${loop} load=${load} #${run} ${result} ${total}ms` +
              (result === 'ok' && total < 4000 ? '' : `\n${log.join('\n')}`),
          );
        });

        const command = async (keys: string) => {
          at(`> ${keys}`);
          await userEvent.keyboard(keys);
          at(`< ${keys}`);
        };
        // What brings the frames back: only asking for one, a change of the page, or
        // the mouse.
        const nudge = async () => {
          const steps: [string, () => unknown][] = [
            ['only a frame request', () => {}],
            [
              'a style change',
              () => {
                document.body.style.outline = '1px solid red';
              },
            ],
            [
              'the mouse',
              () => userEvent.hover(document.body, { force: true }),
            ],
          ];

          for (const [what, act] of steps) {
            let frames = 0;
            let timers = 0;
            let first = -1;
            const start = performance.now();
            const tick = () => {
              if (!frames++) first = Math.round(performance.now() - start);
              if (performance.now() - start < 1500) realFrame(tick);
            };

            realFrame(tick);
            act();
            while (performance.now() - start < 1500) {
              await sleep(10);
              timers++;
            }
            at(
              `  NUDGE ${what}: ${frames} frames, the first after ${first} ms, ${timers} timers`,
            );
          }
          document.body.style.outline = '';
        };
        const until = async (what: string, ok: () => boolean) => {
          const start = performance.now();

          result = `HANGS in ${what}`;
          while (!ok()) {
            if (performance.now() - start > 5000) {
              result = `STUCK ${what}`;
              at(result);
              await nudge();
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

        if (loop) {
          const tick = () => {
            if (looping) realFrame(tick);
          };
          looping = true;
          tick();
        }

        button('Open')!.focus();
        await command(
          kind === 'useContextMenu' ? '{Shift>}{F10}{/Shift}' : '{Enter}',
        );
        await until(
          'Copy focused',
          focused(() => item('Copy')),
        );
        await until(
          'no animations',
          () => document.getAnimations().length === 0,
        );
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
      },
      60000,
    );
  });
}
