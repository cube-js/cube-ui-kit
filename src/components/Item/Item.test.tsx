import { getCSSTextForNode } from '@tenphi/tasty';
import { createRef } from 'react';

import {
  act,
  hoverWithPointer,
  renderWithRoot,
  screen,
  userEvent,
  waitFor,
} from '../../test';
import { ItemButton } from '../ItemButton/ItemButton';

import { Item } from './Item';

describe('<Item />', () => {
  // jsdom skips `@media` rules, so a hidden state that sits only under one makes
  // a consumer's `not.toBeVisible()` fail.
  it.each([
    ['Item', Item],
    ['ItemButton', ItemButton],
  ] as const)('hides auto-hidden %s actions until focus', async (_, Row) => {
    renderWithRoot(
      <Row
        autoHideActions
        actions={<Item.Action qa="Action" aria-label="Pin" />}
      >
        Name
      </Row>,
    );

    const action = screen.getByTestId('Action');

    expect(action).not.toBeVisible();

    await act(async () => action.focus());

    await waitFor(() => expect(action).toBeVisible());
  });

  // jsdom before 27 drops a rule whose selector has a `:not()` in a list, which
  // left always-shown actions at the hidden opacity in a consumer's tests. This
  // repo's jsdom reads such a rule, so the test checks the rules instead.
  it('shows always-shown actions with a rule of their own', () => {
    const { container } = renderWithRoot(
      <Item actions={<Item.Action aria-label="Pin" />}>Name</Item>,
    );

    const states = [
      ...getCSSTextForNode(container).matchAll(
        /:where\(([^{}]*)\) > \[data-element="Actions"\] \{[^}]*\bopacity: (?:1|100%);/g,
      ),
    ].map(([, state]) => state);

    expect(states).toContain(':not([data-auto-hide-actions])');
  });

  describe('current theme', () => {
    it('should render the item shape by default', () => {
      renderWithRoot(
        <Item qa="Current" theme="current">
          label
        </Item>,
      );

      const item = screen.getByTestId('Current');

      expect(item).toHaveAttribute('data-theme', 'current');
      expect(item).toHaveAttribute('data-type', 'item');
    });

    it('should compose with every type', () => {
      renderWithRoot(
        <Item qa="Current" theme="current" type="outline">
          label
        </Item>,
      );

      const item = screen.getByTestId('Current');

      expect(item).toHaveAttribute('data-theme', 'current');
      expect(item).toHaveAttribute('data-type', 'outline');
    });
  });

  describe('disabled state', () => {
    it('should announce the disabled state without the native attribute', () => {
      renderWithRoot(
        <Item isDisabled qa="Item">
          Label
        </Item>,
      );

      const item = screen.getByTestId('Item');

      // A `div` cannot carry a meaningful `disabled` attribute.
      expect(item).not.toHaveAttribute('disabled');
      expect(item).toHaveAttribute('aria-disabled', 'true');
      expect(item).toHaveAttribute('data-disabled');
    });

    it('should show the tooltip while disabled', async () => {
      renderWithRoot(
        <Item isDisabled tooltip="Available on a higher plan" qa="Item">
          Label
        </Item>,
      );

      await hoverWithPointer(screen.getByTestId('Item'));

      await waitFor(() => {
        expect(
          screen.getByText('Available on a higher plan'),
        ).toBeInTheDocument();
      });
    });

    it('should not run activation handlers while disabled', async () => {
      const onClick = vi.fn();

      renderWithRoot(
        <Item isDisabled qa="Item" {...{ onClick }}>
          Label
        </Item>,
      );

      // The attribute never stopped anything on a `div`, so the item is kept
      // inert by dropping the handlers instead.
      await userEvent.click(screen.getByTestId('Item'));

      expect(onClick).not.toHaveBeenCalled();
    });
  });

  describe('actions placement', () => {
    const actions = <Item.Action>Retry</Item.Action>;

    it('should leave an item that does not use it as it was', () => {
      renderWithRoot(
        <Item qa="Item" actions={actions}>
          Label
        </Item>,
      );

      const item = screen.getByTestId('Item');

      // Every item renders these mods; the feature adds no attribute to an
      // item that does not ask for it.
      expect(item).not.toHaveAttribute('data-actions-below');
      expect(item).not.toHaveAttribute('data-has-pinned-actions');
      expect(
        item.querySelector('[data-element="PinnedActions"]'),
      ).not.toBeInTheDocument();
    });

    it('should move the actions below on request', () => {
      renderWithRoot(
        <Item qa="Item" actions={actions} actionsPlacement="below">
          Label
        </Item>,
      );

      expect(screen.getByTestId('Item')).toHaveAttribute('data-actions-below');
    });

    it('should keep auto-hidden actions at the end', () => {
      // Hidden, a run below would leave an empty row behind.
      renderWithRoot(
        <Item
          qa="Item"
          autoHideActions
          actions={actions}
          actionsPlacement="below"
        >
          Label
        </Item>,
      );

      expect(screen.getByTestId('Item')).not.toHaveAttribute(
        'data-actions-below',
      );
    });

    it('should render pinned actions in a zone of their own after the run', () => {
      renderWithRoot(
        <Item qa="Item" actions={actions} pinnedActions={<Item.CloseAction />}>
          Label
        </Item>,
      );

      const item = screen.getByTestId('Item');
      const zone = item.querySelector('[data-element="PinnedActions"]');

      expect(item).toHaveAttribute('data-has-pinned-actions');
      expect(item).toHaveAttribute('data-has-end-content');
      // Last in reading and tab order: the message, its actions, then close.
      expect(item.lastElementChild).toBe(zone);
      expect(zone).toContainElement(
        screen.getByRole('button', { name: 'Close' }),
      );
    });
  });

  describe('<Item.CloseAction />', () => {
    it('should be named Close by default', () => {
      renderWithRoot(<Item.CloseAction />);

      expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    });

    it('should take its name from aria-label or tooltip', () => {
      renderWithRoot(
        <>
          <Item.CloseAction aria-label="Remove filter" />
          <Item.CloseAction tooltip="Hide banner" />
        </>,
      );

      expect(
        screen.getByRole('button', { name: 'Remove filter' }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Hide banner' }),
      ).toBeInTheDocument();
    });

    it('should keep its name when the tooltip names nothing', () => {
      // A tooltip object without a title, or an empty tooltip, used to leave
      // the icon-only button unnamed.
      renderWithRoot(
        <>
          <Item.CloseAction qa="Object" tooltip={{ placement: 'bottom' }} />
          <Item.CloseAction qa="Empty" tooltip="" />
        </>,
      );

      expect(screen.getByTestId('Object')).toHaveAccessibleName('Close');
      expect(screen.getByTestId('Empty')).toHaveAccessibleName('Close');
    });

    it('should call onPress', async () => {
      const onPress = vi.fn();

      renderWithRoot(<Item.CloseAction onPress={onPress} />);

      await userEvent.click(screen.getByRole('button', { name: 'Close' }));

      expect(onPress).toHaveBeenCalledTimes(1);
    });
  });
});

describe('wrapDescription', () => {
  const description = 'Can view every dashboard, but cannot edit them';

  it.each([
    ['an item', {}, false],
    ['an item with the prop', { wrapDescription: true }, true],
    ['a card', { type: 'card' as const }, true],
    ['a header', { type: 'header' as const }, true],
    [
      'a card with the prop off',
      { type: 'card' as const, wrapDescription: false },
      false,
    ],
  ])('wraps the description of %s: %s', (_, props, wraps) => {
    renderWithRoot(
      <Item qa="Item" description={description} {...props}>
        Viewer
      </Item>,
    );

    const item = screen.getByTestId('Item');

    if (wraps) {
      expect(item).toHaveAttribute('data-wrap-description');
    } else {
      expect(item).not.toHaveAttribute('data-wrap-description');
    }
  });

  it('has nothing to wrap without a description', () => {
    renderWithRoot(
      <Item wrapDescription qa="Item">
        Viewer
      </Item>,
    );

    expect(screen.getByTestId('Item')).not.toHaveAttribute(
      'data-wrap-description',
    );
  });
});

describe('hiddenActionsSpace', () => {
  const actions = <Item.Action aria-label="Edit" />;

  it.each([
    {
      name: '`preserve` keeps',
      props: { hiddenActionsSpace: 'preserve' as const },
      preserved: true,
    },
    {
      name: 'the deprecated alias keeps',
      props: { preserveActionsSpace: true },
      preserved: true,
    },
    {
      name: '`collapse` over the alias does not keep',
      props: {
        hiddenActionsSpace: 'collapse' as const,
        preserveActionsSpace: true,
      },
      preserved: false,
    },
  ])('$name the hidden actions’ space', ({ props, preserved }) => {
    renderWithRoot(
      <Item qa="Item" autoHideActions actions={actions} {...props}>
        Viewer
      </Item>,
    );

    const item = screen.getByTestId('Item');

    if (preserved) {
      expect(item).toHaveAttribute('data-preserve-actions-space');
    } else {
      expect(item).not.toHaveAttribute('data-preserve-actions-space');
    }
  });

  it.each([
    {
      name: 'take',
      when: 'with a suffix and actions',
      props: {},
      replaces: true,
    },
    {
      name: 'do not take',
      when: 'without a suffix',
      props: { suffix: undefined },
      replaces: false,
    },
    {
      name: 'do not take',
      when: 'without autoHideActions',
      props: { autoHideActions: false },
      replaces: false,
    },
  ])('the actions $name the suffix’s place $when', ({ props, replaces }) => {
    renderWithRoot(
      <Item
        qa="Item"
        autoHideActions
        hiddenActionsSpace="suffix"
        suffix="INT"
        actions={actions}
        {...props}
      >
        Viewer
      </Item>,
    );

    const item = screen.getByTestId('Item');

    if (replaces) {
      expect(item).toHaveAttribute('data-actions-replace-suffix');
    } else {
      expect(item).not.toHaveAttribute('data-actions-replace-suffix');
    }
  });

  it('keeps an ItemButton’s actions in their run, even when asked for `suffix`', () => {
    renderWithRoot(
      <ItemButton
        qa="Item"
        autoHideActions
        // A JS caller can still pass it: `ItemButton`'s type leaves it out.
        {...({ hiddenActionsSpace: 'suffix' } as object)}
        suffix="INT"
        actions={actions}
      >
        Viewer
      </ItemButton>,
    );

    expect(screen.getByTestId('Item')).not.toHaveAttribute(
      'data-actions-replace-suffix',
    );
  });
});

describe('suffixPlacement', () => {
  it('marks the placement only when there is a suffix', () => {
    renderWithRoot(
      <>
        <Item qa="WithSuffix" suffix="Beta" suffixPlacement="after-label">
          Revenue
        </Item>
        <Item qa="WithoutSuffix" suffixPlacement="after-label">
          Revenue
        </Item>
      </>,
    );

    expect(screen.getByTestId('WithSuffix')).toHaveAttribute(
      'data-suffix-placement',
      'after-label',
    );
    expect(screen.getByTestId('WithoutSuffix')).not.toHaveAttribute(
      'data-suffix-placement',
    );
  });
});

describe('labelRef', () => {
  // `labelRef` used to fall through to the element's DOM attributes
  // (`labelref="[object Object]"`) and never reach the label.
  it('points at the label of an Item and an ItemButton', () => {
    const itemRef = createRef<HTMLElement>();
    const buttonRef = createRef<HTMLElement>();

    renderWithRoot(
      <>
        <Item qa="Item" labelRef={itemRef}>
          Item label
        </Item>
        <ItemButton qa="Button" labelRef={buttonRef}>
          Button label
        </ItemButton>
      </>,
    );

    expect(itemRef.current).toHaveAttribute('data-element', 'Label');
    expect(itemRef.current).toHaveTextContent('Item label');
    expect(buttonRef.current).toHaveTextContent('Button label');
    expect(screen.getByTestId('Item')).not.toHaveAttribute('labelref');
    expect(screen.getByTestId('Button')).not.toHaveAttribute('labelref');
  });
});

describe('<ItemButton />', () => {
  describe('disabled state', () => {
    it('should use the native attribute when there is no tooltip', () => {
      renderWithRoot(
        <ItemButton isDisabled qa="Item">
          Label
        </ItemButton>,
      );

      expect(screen.getByTestId('Item')).toBeDisabled();
    });

    it('should show the tooltip while disabled', async () => {
      renderWithRoot(
        <ItemButton isDisabled tooltip="Available on a higher plan" qa="Item">
          Label
        </ItemButton>,
      );

      const item = screen.getByTestId('Item');

      // The native attribute makes the browser drop the events the tooltip
      // trigger listens to, so the disabled state is expressed with
      // `aria-disabled` instead.
      expect(item).not.toBeDisabled();
      expect(item).toHaveAttribute('aria-disabled', 'true');
      expect(item).toHaveAttribute('data-disabled');

      await hoverWithPointer(item);

      await waitFor(() => {
        expect(
          screen.getByText('Available on a higher plan'),
        ).toBeInTheDocument();
      });
    });

    it('should stay inert while disabled with a tooltip', async () => {
      const onPress = vi.fn();
      const onClick = vi.fn();

      renderWithRoot(
        <ItemButton
          isDisabled
          tooltip="Available on a higher plan"
          qa="Item"
          onPress={onPress}
          onClick={onClick}
        >
          Label
        </ItemButton>,
      );

      await userEvent.click(screen.getByTestId('Item'));

      expect(onPress).not.toHaveBeenCalled();
      expect(onClick).not.toHaveBeenCalled();
    });
  });
});
