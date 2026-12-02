import { page } from 'vitest/browser';

import { renderWithRoot, screen } from '../../test';
import { contrast } from '../../test/contrast';

import { Banner } from './Banner';

/**
 * On a phone the actions take a row of their own below the message, instead of
 * a column beside it that squeezes the label and description to a few
 * characters, and the dismiss button keeps the top-right corner. `@mobile` is a
 * media query, so this needs a real viewport.
 */
describe('Banner actions placement', () => {
  afterEach(async () => {
    // Other specs in this project assume the default 414x896.
    await page.viewport(414, 896);
  });

  const rectOf = (element: Element) => element.getBoundingClientRect();
  const part = (name: string) =>
    screen.getByTestId('Banner').querySelector(`[data-element="${name}"]`)!;

  function renderBanner(props: { isDismissable?: boolean } = {}) {
    renderWithRoot(
      <Banner
        theme="danger"
        shape="sharp"
        description="Please make sure your data model compiles and try again."
        actions={
          <>
            <Banner.Action>Check logs</Banner.Action>
            <Banner.Action>Upload updated Cube project</Banner.Action>
          </>
        }
        {...props}
      >
        Last build failed
      </Banner>,
    );
  }

  it('moves the actions below the message on a phone', async () => {
    await page.viewport(390, 844);
    renderBanner({ isDismissable: true });

    const label = rectOf(part('Label'));
    const description = rectOf(part('Description'));
    const actions = rectOf(part('Actions'));
    const dismiss = rectOf(screen.getByRole('button', { name: 'Hide banner' }));

    expect(actions.top).toBeGreaterThanOrEqual(description.bottom - 1);
    // Squeezed beside the actions, the label was cut to "Las…" (37px).
    const labelElement = part('Label');

    expect(labelElement.scrollWidth).toBeLessThanOrEqual(
      labelElement.clientWidth,
    );
    // Lined up with the text above.
    expect(Math.round(actions.left)).toBe(Math.round(label.left));
    // The dismiss button stays in the corner, on the label's line.
    expect(dismiss.bottom).toBeLessThanOrEqual(actions.top);
    expect(dismiss.top).toBeLessThan(label.bottom);
    expect(dismiss.left).toBeGreaterThanOrEqual(label.right);
  });

  it('keeps the actions at the end on a desktop', async () => {
    await page.viewport(1200, 900);
    renderBanner({ isDismissable: true });

    const description = rectOf(part('Description'));
    const actions = rectOf(part('Actions'));
    const dismiss = rectOf(screen.getByRole('button', { name: 'Hide banner' }));

    expect(actions.top).toBeLessThan(description.bottom);
    expect(actions.left).toBeGreaterThan(description.right - 1);
    // Actions first, then the dismiss button.
    expect(dismiss.left).toBeGreaterThanOrEqual(actions.right - 1);
  });

  it('keeps the actions at the end on a phone when asked to', async () => {
    await page.viewport(390, 844);
    renderWithRoot(
      <Banner
        actionsBelowState={false}
        actions={<Banner.Action>Learn more</Banner.Action>}
      >
        Tip
      </Banner>,
    );

    const label = rectOf(part('Label'));
    const actions = rectOf(part('Actions'));

    expect(actions.top).toBeLessThan(label.bottom);
  });
});

/**
 * A sharp banner runs across the page, so like a sharp `Alert` it drops the
 * border along with the radius. The border width is a `var(--border-width)`,
 * which jsdom does not resolve, so this needs a real browser.
 */
describe('Banner shape', () => {
  const borderOf = (qa: string) =>
    getComputedStyle(screen.getByTestId(qa)).borderTopWidth;

  it('keeps the border of the default shape', () => {
    renderWithRoot(<Banner qa="Default">Note</Banner>);

    expect(borderOf('Default')).toBe('1px');
  });

  it('drops the border when sharp', () => {
    renderWithRoot(
      <Banner qa="Sharp" shape="sharp">
        Note
      </Banner>,
    );

    expect(borderOf('Sharp')).toBe('0px');
  });
});

/**
 * A banner action's white label sits on its chip, which sits on the banner
 * fill. The fills clear white by a hair, so the label stays at WCAG AA only
 * while the chip darkens the fill rather than lightening it. Axe sees the
 * resting state only; this measures hover, focus, press and selection too.
 * The colors come from the scheme's tokens, which only a real engine
 * resolves.
 */
describe('Banner action contrast', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-scheme');
    document.documentElement.removeAttribute('data-contrast');
  });

  const THEMES = ['danger', 'warning', 'note', 'success'] as const;
  const STATES = {
    rest: {},
    hovered: { hovered: true },
    focused: { focused: true },
    pressed: { pressed: true },
    selected: { selected: true },
  };

  it.each([
    ['light', 'normal'],
    ['dark', 'normal'],
    ['light', 'high'],
    ['dark', 'high'],
  ])('keeps AA on every action state in %s / %s contrast', (scheme, level) => {
    document.documentElement.setAttribute('data-scheme', scheme);
    document.documentElement.setAttribute('data-contrast', level);

    for (const theme of THEMES) {
      const view = renderWithRoot(
        <Banner
          qa="Banner"
          theme={theme}
          actions={Object.entries(STATES).map(([name, mods]) => (
            <Banner.Action
              key={name}
              qa={name}
              mods={mods}
              styles={{ transition: 'none' }}
            >
              Upgrade
            </Banner.Action>
          ))}
        >
          Message
        </Banner>,
      );

      const banner = getComputedStyle(screen.getByTestId('Banner'));

      for (const name of Object.keys(STATES)) {
        const action = getComputedStyle(screen.getByTestId(name));

        expect(
          contrast(
            action.color,
            banner.backgroundColor,
            action.backgroundColor,
          ),
          `${theme}: ${name}`,
        ).toBeGreaterThanOrEqual(4.5);
      }

      view.unmount();
    }
  });
});
