import { createRef, StrictMode } from 'react';

import { AutoTooltipValue } from '../../hooks/use-auto-tooltip';
import {
  act,
  hoverWithPointer,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
} from '../../test';

import { TextItem, TextItemWithNativeLink } from './TextItem';

/**
 * Hovers the button and expects the tooltip with `title`, or none for `null`.
 * The tooltip describes the button only when the caller set its title: the
 * automatic one repeats the label, which is already the button's name.
 */
async function expectTooltipOnHover(title: string | null, describes = true) {
  await hoverWithPointer(screen.getByRole('button'));
  // Disabled/absent providers must stay absent past the open delay.
  if (title === null) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-describedby');
  } else {
    await waitFor(() => {
      const tooltip = screen.getByRole('tooltip');
      expect(tooltip.textContent).toBe(title);
      if (describes) {
        expect(screen.getByRole('button')).toHaveAttribute(
          'aria-describedby',
          tooltip.id,
        );
      } else {
        expect(screen.getByRole('button')).not.toHaveAttribute(
          'aria-describedby',
        );
      }
    });
  }
}

describe('<TextItem /> tooltip contracts', () => {
  let overflow: boolean;

  beforeEach(() => {
    overflow = true;
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(() =>
      overflow ? 200 : 20,
    );
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(80);
  });
  afterEach(() => vi.restoreAllMocks());

  it.each<{
    name: string;
    tooltip: AutoTooltipValue;
    title: string | null;
    auto?: boolean;
  }>([
    { name: 'automatic', tooltip: true, title: 'Label', auto: true },
    { name: 'disabled', tooltip: false, title: null },
    { name: 'fixed string', tooltip: 'Fixed', title: 'Fixed' },
    { name: 'automatic object', tooltip: {}, title: 'Label', auto: true },
    { name: 'auto off', tooltip: { auto: false }, title: null },
    { name: 'fixed object', tooltip: { title: 'Fixed' }, title: 'Fixed' },
    {
      name: 'fixed title with auto',
      tooltip: { title: 'Fixed', auto: true },
      title: 'Fixed',
    },
    {
      name: 'disabled object',
      tooltip: { title: 'Fixed', isDisabled: true },
      title: null,
    },
    // A nullish title falls back to the auto title, like `{}`.
    {
      name: 'explicit undefined title',
      tooltip: { title: undefined },
      title: 'Label',
      auto: true,
    },
    {
      name: 'explicit null title',
      tooltip: { title: null },
      title: 'Label',
      auto: true,
    },
    // Empty content opens no bubble at all.
    { name: 'explicit empty title', tooltip: { title: '' }, title: null },
    { name: 'explicit false title', tooltip: { title: false }, title: null },
    { name: 'explicit zero title', tooltip: { title: 0 }, title: '0' },
  ])('preserves $name resolution', async ({ tooltip, title, auto }) => {
    await act(async () => {
      renderWithRoot(
        <TextItem as="button" tooltip={tooltip}>
          Label
        </TextItem>,
      );
    });
    await expectTooltipOnHover(title, !auto);
  });

  /**
   * The tooltip's trigger forwarders cover only the hover handlers React Aria
   * itself uses: pointer events here, so a caller's mouse handlers are not
   * replaced while a tooltip exists.
   */
  it("keeps the caller's mouse handlers while a tooltip exists", async () => {
    const onMouseEnter = vi.fn();
    const onMouseLeave = vi.fn();

    await act(async () => {
      renderWithRoot(
        <TextItem
          as="button"
          tooltip="Help"
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
        >
          Label
        </TextItem>,
      );
    });

    await userEvent.hover(screen.getByRole('button'));
    await userEvent.unhover(screen.getByRole('button'));

    expect(onMouseEnter).toHaveBeenCalled();
    expect(onMouseLeave).toHaveBeenCalled();
  });

  // An element label, such as a coloured commit hash before its message
  // (CUB-7286). The automatic tooltip has no text to show for it, so it stays
  // off; a title of its own still waits for the overflow.
  it.each<{
    name: string;
    tooltip: AutoTooltipValue;
    title: string | null;
  }>([
    { name: 'automatic', tooltip: true, title: null },
    { name: 'automatic object', tooltip: {}, title: null },
    { name: 'fixed string', tooltip: 'Fixed', title: 'Fixed' },
    { name: 'fixed object', tooltip: { title: 'Fixed' }, title: 'Fixed' },
    {
      name: 'fixed title with auto',
      tooltip: { title: 'Fixed', auto: true },
      title: 'Fixed',
    },
  ])('resolves $name for an element label', async ({ tooltip, title }) => {
    await act(async () => {
      renderWithRoot(
        <TextItem as="button" tooltip={tooltip}>
          <b>abc12345:</b> Label
        </TextItem>,
      );
    });
    await expectTooltipOnHover(title);
  });

  it.each(['text', 'element'] as const)(
    'does not activate an auto title while the %s label fits',
    async (kind) => {
      overflow = false;
      renderWithRoot(
        <TextItem
          tooltip={{ title: 'Fixed', auto: true, isOpen: true }}
          as="button"
        >
          {kind === 'text' ? 'Label' : <b>Label</b>}
        </TextItem>,
      );
      await hoverWithPointer(screen.getByRole('button'));
      await new Promise((resolve) => setTimeout(resolve, 350));
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    },
  );

  it.each([undefined, 't3'] as const)(
    'keeps %s preset automatic tooltip hover on a hidden native target without hiding its text',
    async (preset) => {
      const ref = createRef<HTMLElement>();
      await act(async () => {
        renderWithRoot(
          <TextItemWithNativeLink
            ref={ref}
            preset={preset}
            highlight="Label"
            nativeLinkProps={{
              href: '/records/label',
              // The internal target cannot become a second keyboard or screen
              // reader entry even if these attributes were supplied accidentally.
              tabIndex: 0,
              'aria-hidden': false,
            }}
          >
            Label
          </TextItemWithNativeLink>,
        );
      });
      const link = screen.getByRole('link', { hidden: true });
      expect(link).toHaveAttribute('tabindex', '-1');
      expect(link).toHaveAttribute('aria-hidden', 'true');
      expect(link).toHaveAttribute('href', '/records/label');
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
      expect(ref.current).toContainElement(link);
      expect(ref.current).not.toHaveAttribute('aria-hidden');
      expect(ref.current?.querySelector('mark')).toHaveTextContent('Label');

      await hoverWithPointer(link);
      await waitFor(() =>
        expect(screen.getByRole('tooltip').textContent).toBe('Label'),
      );
      await userEvent.unhover(link);
      await waitFor(() =>
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
      );
    },
  );

  it('forwards replacement refs and keeps current text, highlight and options', async () => {
    const before = vi.fn();
    const after = createRef<HTMLElement>();
    const content = (changed: boolean) => (
      <StrictMode>
        <TextItem
          as="button"
          ref={changed ? after : before}
          highlight={changed ? 'New' : 'Old'}
          tooltip={{
            title: changed ? 'New tip' : 'Old tip',
            isOpen: true,
            qa: 'OwnTooltip',
            isLight: changed,
          }}
          preset="t3"
        >
          {changed ? 'New label' : 'Old label'}
        </TextItem>
      </StrictMode>
    );
    const { rerender, unmount } = renderWithRoot(content(false));
    await waitFor(() =>
      expect(screen.getByTestId('OwnTooltip')).toHaveTextContent('Old tip'),
    );
    const button = screen.getByRole('button');
    rerender(content(true));
    expect(before).toHaveBeenLastCalledWith(null);
    expect(after.current).toBe(button);
    expect(button.querySelector('mark')).toHaveTextContent('New');
    await waitFor(() =>
      expect(screen.getByTestId('OwnTooltip')).toHaveTextContent('New tip'),
    );
    await userEvent.keyboard('{Escape}');
    unmount();
    expect(after.current).toBeNull();
  });

  it('keeps the handlers and the description of the consumer beside a tooltip', async () => {
    const onPointerEnter = vi.fn();
    const onPointerOut = vi.fn();

    renderWithRoot(
      <TextItem
        tooltip="Details"
        aria-describedby="own"
        onPointerEnter={onPointerEnter}
        onPointerOut={onPointerOut}
      >
        Label
      </TextItem>,
    );

    const label = screen.getByText('Label');

    await hoverWithPointer(label);

    const tooltip = await screen.findByRole('tooltip');

    expect(onPointerEnter).toHaveBeenCalled();
    expect(label).toHaveAttribute('aria-describedby', `own ${tooltip.id}`);

    await userEvent.unhover(label);

    expect(onPointerOut).toHaveBeenCalled();
  });
});
