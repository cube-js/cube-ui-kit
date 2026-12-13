import { IconCopy } from '@tabler/icons-react';
import { useState } from 'react';

import {
  hoverWithPointer,
  render,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
} from '../../test';
import { Menu } from '../Menu/Menu';
import { MenuTrigger } from '../Menu/MenuTrigger';

import { Button } from './Button';

describe('<Button />', () => {
  it('should add data-qa', () => {
    render(<Button data-qa="Test">label</Button>);

    expect(screen.getByTestId('Test')).toBeInTheDocument();
  });

  it('should have data-loading', () => {
    render(
      <Button isLoading data-qa="ApplyDbConnection">
        Apply
      </Button>,
    );

    expect(screen.getByTestId('ApplyDbConnection')).toHaveAttribute(
      'data-loading',
      '',
    );
  });

  it('should have data-loading after rerender', () => {
    const { rerender } = render(
      <Button isLoading={false} data-qa="ApplyDbConnection">
        Apply
      </Button>,
    );

    rerender(
      <Button isLoading data-qa="ApplyDbConnection">
        Apply
      </Button>,
    );

    expect(screen.getByTestId('ApplyDbConnection')).toHaveAttribute(
      'data-loading',
      '',
    );
  });

  // Runs before the cases below that do warn: the warning fires once per page
  // per key, so after them a regression here would log nothing.
  it.each([
    ['aria-label', { 'aria-label': 'test' }],
    ['aria-labelledby', { 'aria-labelledby': 'test' }],
    ['label', { label: 'test' }],
    ['children', { children: 'test' }],
    ['aria-label and children', { 'aria-label': 'test', children: 'test' }],
    ['label and children', { label: 'test', children: 'test' }],
    ['icon and children', { icon: <IconCopy />, children: 'test' }],
    ['icon and label', { icon: <IconCopy />, label: 'test' }],
    ['icon and aria-label', { icon: <IconCopy />, 'aria-label': 'test' }],
    // prettier-ignore
    ['icon and aria-labelledby', { icon: <IconCopy />, 'aria-labelledby': 'test' }],
    // prettier-ignore
    ['rightIcon and children', { rightIcon: <IconCopy />, children: 'test' }],
    ['rightIcon and label', { rightIcon: <IconCopy />, label: 'test' }],
    // prettier-ignore
    ['rightIcon and aria-label', { rightIcon: <IconCopy />, 'aria-label': 'test' }],
    // prettier-ignore
    ['rightIcon and aria-labelledby', { rightIcon: <IconCopy />, 'aria-labelledby': 'test' }],
  ])('should not warn if %s is provided', (_, value) => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    spy.mockClear();
    render(<Button {...value} />);

    // Only the accessibility warning is under test: a `label` case also logs
    // the (once-per-page) deprecation of `label` itself.
    expect(
      spy.mock.calls.filter((args) => args.includes('accessibility issue:')),
    ).toHaveLength(0);

    spy.mockRestore();
  });

  it.each([
    ['none', {}],
    ['icon', { icon: <IconCopy /> }],
  ])(`should warn if %s specified`, (_, value) => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    render(<Button {...value} />);

    expect(spy).toHaveBeenCalled();

    spy.mockRestore();
  });

  describe('collapsing', () => {
    it('marks what a collapsing button collapses to', () => {
      render(
        <>
          <Button qa="Icon" icon={<IconCopy />} collapseState>
            Copy
          </Button>
          <Button
            qa="Short"
            icon={<IconCopy />}
            collapseState="@media(w < 600px)"
            shortLabel="Cp"
          >
            Copy
          </Button>
          <Button qa="Plain" icon={<IconCopy />}>
            Copy
          </Button>
        </>,
      );

      expect(screen.getByTestId('Icon')).toHaveAttribute(
        'data-collapse',
        'icon',
      );
      expect(screen.getByTestId('Short')).toHaveAttribute(
        'data-collapse',
        'label',
      );
      expect(screen.getByTestId('Plain')).not.toHaveAttribute('data-collapse');
      expect(screen.getByTestId('Plain')).not.toHaveAttribute('data-collapsed');
    });

    it('marks a button with `autoCollapse` as collapsing to its icon', () => {
      render(
        <Button qa="Auto" icon={<IconCopy />} autoCollapse>
          Copy
        </Button>,
      );

      // jsdom lays nothing out, so the row is never measured as too narrow.
      expect(screen.getByTestId('Auto')).toHaveAttribute(
        'data-collapse',
        'icon',
      );
      expect(screen.getByTestId('Auto')).not.toHaveAttribute('data-collapsed');
    });

    it('collapses from `isCollapsed`', () => {
      const { rerender } = render(
        <Button qa="Flag" icon={<IconCopy />} isCollapsed>
          Copy
        </Button>,
      );

      expect(screen.getByTestId('Flag')).toHaveAttribute('data-collapsed');
      expect(screen.getByTestId('Flag')).toHaveAttribute(
        'data-collapse',
        'icon',
      );

      rerender(
        <Button qa="Flag" icon={<IconCopy />} isCollapsed={false}>
          Copy
        </Button>,
      );

      expect(screen.getByTestId('Flag')).not.toHaveAttribute('data-collapsed');
      expect(screen.getByTestId('Flag')).toHaveAttribute(
        'data-collapse',
        'icon',
      );
    });

    it('renders a short label beside the full one only when given', () => {
      render(
        <>
          <Button qa="Short" isCollapsed shortLabel="Add">
            Add new item
          </Button>
          <Button qa="Icon" icon={<IconCopy />} isCollapsed>
            Add new item
          </Button>
        </>,
      );

      const short = screen.getByTestId('Short');

      expect(
        short.querySelector('[data-element="FullLabel"]'),
      ).toHaveTextContent('Add new item');
      expect(
        short.querySelector('[data-element="ShortLabel"]'),
      ).toHaveTextContent('Add');
      expect(
        screen.getByTestId('Icon').querySelector('[data-element="ShortLabel"]'),
      ).toBeNull();
    });

    it('warns when there is nothing to collapse', () => {
      const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      render(<Button collapseState>Copy</Button>);

      expect(
        spy.mock.calls.some((args) =>
          args.some(
            (arg) =>
              typeof arg === 'string' && arg.includes('nothing to collapse'),
          ),
        ),
      ).toBe(true);

      spy.mockRestore();
    });
  });

  describe('current theme', () => {
    it('should render the outline shape by default', () => {
      render(
        <Button qa="Current" theme="current">
          label
        </Button>,
      );

      const button = screen.getByTestId('Current');

      expect(button).toHaveAttribute('data-theme', 'current');
      expect(button).toHaveAttribute('data-type', 'outline');
    });

    it('should compose with every type', () => {
      render(
        <Button qa="Current" theme="current" type="primary">
          label
        </Button>,
      );

      const button = screen.getByTestId('Current');

      expect(button).toHaveAttribute('data-theme', 'current');
      expect(button).toHaveAttribute('data-type', 'primary');
    });
  });

  describe('disabled state', () => {
    it('should use the native attribute when there is no tooltip', () => {
      render(<Button isDisabled>Label</Button>);

      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should show the tooltip while disabled', async () => {
      renderWithRoot(
        <Button isDisabled tooltip="Not enough permissions">
          Label
        </Button>,
      );

      const button = screen.getByRole('button');

      // The native attribute makes the browser drop the events the tooltip
      // trigger listens to, so a disabled button with a tooltip is marked
      // with `aria-disabled` instead.
      expect(button).not.toBeDisabled();
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).toHaveAttribute('data-disabled');

      await hoverWithPointer(button);

      await waitFor(() => {
        expect(screen.getByText('Not enough permissions')).toBeInTheDocument();
      });
    });

    it('should stay inert while disabled with a tooltip', async () => {
      const onPress = vi.fn();

      renderWithRoot(
        <Button isDisabled tooltip="Not enough permissions" onPress={onPress}>
          Label
        </Button>,
      );

      await userEvent.click(screen.getByRole('button'));

      expect(onPress).not.toHaveBeenCalled();
    });

    it('should let the keyboard reach the tooltip while disabled', async () => {
      renderWithRoot(
        <Button isDisabled tooltip="Not enough permissions">
          Label
        </Button>,
      );

      // Staying in the tab order is the point: the tooltip carries the reason
      // the button is unavailable, so keyboard users have to be able to read it.
      await userEvent.tab();

      const button = screen.getByRole('button');

      expect(button).toHaveFocus();
      expect(button).toHaveAttribute('data-focused');

      await waitFor(() => {
        expect(screen.getByText('Not enough permissions')).toBeInTheDocument();
      });
    });

    it.each([
      ['ArrowDown', 'disabled', '{ArrowDown}'],
      ['Enter', 'disabled', '{Enter}'],
      ['Space', 'disabled', ' '],
      ['ArrowDown', 'loading', '{ArrowDown}'],
      ['Enter', 'loading', '{Enter}'],
      ['Space', 'loading', ' '],
    ])(
      'should not open its menu with %s while %s with a tooltip',
      async (_name, state, key) => {
        renderWithRoot(
          <MenuTrigger>
            <Button
              isDisabled={state === 'disabled'}
              isLoading={state === 'loading'}
              tooltip="Not enough permissions"
            >
              More
            </Button>
            <Menu aria-label="Actions">
              <Menu.Item key="copy">Copy</Menu.Item>
            </Menu>
          </MenuTrigger>,
        );

        await userEvent.tab();

        expect(screen.getByRole('button', { name: 'More' })).toHaveFocus();

        await userEvent.keyboard(key);

        // `MenuTrigger` hands the trigger its own key handler, which ignores
        // the trigger's disabled state; without the native attribute it has to
        // be dropped.
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      },
    );

    it.each([
      ['Enter', '{Enter}'],
      ['Space', ' '],
    ])(
      'should not click its container with %s while disabled with a tooltip',
      async (_name, key) => {
        const onClick = vi.fn();

        renderWithRoot(
          <div onClick={onClick}>
            <Button isDisabled tooltip="Not enough permissions">
              Save
            </Button>
          </div>,
        );

        await userEvent.tab();
        await userEvent.keyboard(key);

        // The browser turns Enter and Space on a focused button into a click,
        // which would reach the container's handler.
        expect(onClick).not.toHaveBeenCalled();
      },
    );

    it('should keep focus while loading', async () => {
      function Save() {
        const [isLoading, setIsLoading] = useState(false);

        return (
          <Button isLoading={isLoading} onPress={() => setIsLoading(true)}>
            Save
          </Button>
        );
      }

      renderWithRoot(<Save />);

      await userEvent.tab();
      await userEvent.keyboard('{Enter}');

      const button = screen.getByRole('button', { name: 'Save' });

      // The native attribute would drop focus to the page, and the user would
      // have to Tab back from the top.
      await waitFor(() => expect(button).toHaveAttribute('data-loading'));
      expect(button).toHaveFocus();
      expect(button).not.toHaveAttribute('disabled');
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).toHaveAttribute('aria-busy', 'true');
    });

    it('should stay inert while loading', async () => {
      const onPress = vi.fn();
      const onSubmit = vi.fn((event) => event.preventDefault());

      renderWithRoot(
        <form onSubmit={onSubmit}>
          <input aria-label="Name" />
          <Button isLoading htmlType="submit" onPress={onPress}>
            Save
          </Button>
        </form>,
      );

      await userEvent.click(screen.getByRole('button', { name: 'Save' }));
      // Implicit submission clicks the default button too.
      await userEvent.type(screen.getByRole('textbox'), 'x{Enter}');

      expect(onPress).not.toHaveBeenCalled();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('should stay natively disabled while loading and disabled', () => {
      // `Form.Submit` sets both while a submission runs, and
      // `Form/modern/submission.test.tsx` expects it `disabled` then.
      render(
        <Button isLoading isDisabled>
          Save
        </Button>,
      );

      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should leave the tab order while loading, as a disabled button does', async () => {
      renderWithRoot(
        <>
          <Button isLoading>Save</Button>
          <Button>Next</Button>
        </>,
      );

      await userEvent.tab();

      expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    });

    it('should mark a disabled link with aria-disabled', () => {
      render(
        <Button isDisabled to="/somewhere" qa="Link">
          Label
        </Button>,
      );

      // `disabled` is not a valid attribute on an anchor, so the state can only
      // be announced through ARIA.
      const link = screen.getByTestId('Link');

      expect(link).toHaveAttribute('aria-disabled', 'true');
      expect(link).not.toHaveAttribute('disabled');
    });
  });
});

describe('<Button /> tooltip description', () => {
  /**
   * The tooltip's id used to replace the button's own `aria-describedby`
   * while the tooltip was open, so a screen reader read the tooltip instead of
   * the hint or error the button pointed at.
   */
  it('keeps its own description while the tooltip is open', async () => {
    renderWithRoot(
      <>
        <p id="hint">Saves the draft</p>
        <Button aria-describedby="hint" tooltip="Save changes">
          Save
        </Button>
      </>,
    );

    await userEvent.tab();

    const tooltip = await screen.findByRole('tooltip');

    expect(screen.getByRole('button')).toHaveAttribute(
      'aria-describedby',
      `hint ${tooltip.id}`,
    );
    expect(screen.getByRole('button')).toHaveAccessibleDescription(
      'Saves the draft Save changes',
    );
  });
});

describe('<Button /> aria-pressed', () => {
  /**
   * `isSelected` used to set `data-selected` and nothing else, so every Cloud
   * call site using it for a real toggle hand-set `aria-pressed` alongside —
   * while Button.docs.mdx said the component managed it. These pin the
   * behaviour the docs describe, including the two cases it must NOT apply to.
   */
  it('derives aria-pressed from isSelected', () => {
    render(
      <Button isSelected data-qa="On">
        Hi
      </Button>,
    );

    expect(screen.getByTestId('On')).toHaveAttribute('aria-pressed', 'true');
  });

  it('reports an unpressed toggle rather than omitting the state', () => {
    render(
      <Button isSelected={false} data-qa="Off">
        Hi
      </Button>,
    );

    // `isSelected={false}` says "a toggle, currently off", which a screen
    // reader can only announce if the attribute is present.
    expect(screen.getByTestId('Off')).toHaveAttribute('aria-pressed', 'false');
  });

  it('adds nothing when isSelected is not used', () => {
    render(<Button data-qa="Plain">Hi</Button>);

    expect(screen.getByTestId('Plain')).not.toHaveAttribute('aria-pressed');
  });

  it('lets an explicit aria-pressed win', () => {
    render(
      <Button isSelected aria-pressed={false} data-qa="Explicit">
        Hi
      </Button>,
    );

    expect(screen.getByTestId('Explicit')).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('skips a link, where aria-pressed is not valid', () => {
    render(
      <Button isSelected to="/somewhere" data-qa="Link">
        Hi
      </Button>,
    );

    expect(screen.getByTestId('Link')).not.toHaveAttribute('aria-pressed');
  });

  it('skips a button the call site has given another role', () => {
    // A selected tab or option needs `aria-selected` / `aria-current`, and only
    // the call site knows which.
    render(
      <Button isSelected role="tab" data-qa="Tab">
        Hi
      </Button>,
    );

    expect(screen.getByTestId('Tab')).not.toHaveAttribute('aria-pressed');
  });
});
