import { ReactElement, RefObject } from 'react';

import { Button } from '../components/Button/Button';
import { Checkbox } from '../components/Checkbox/Checkbox';
import { InlineInput } from '../components/InlineInput/InlineInput';
import { Item } from '../components/Item/Item';
import { ItemAction } from '../components/ItemAction/ItemAction';
import { ItemButton } from '../components/ItemButton/ItemButton';
import { ListBox } from '../components/ListBox/ListBox';
import { Menu } from '../components/Menu/Menu';
import { NumberInput } from '../components/NumberInput/NumberInput';
import { Radio } from '../components/RadioGroup/Radio';
import { Switch } from '../components/Switch/Switch';
import { TextInput } from '../components/TextInput/TextInput';
import { TooltipProvider } from '../components/Tooltip/TooltipProvider';
import { act, renderWithRoot, screen, userEvent, waitFor } from '../test';

const REASON = 'Nothing to export yet';

const tap = (target: Element) =>
  userEvent.pointer({ keys: '[TouchA]', target });

const expectNoTooltip = () =>
  waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());

/**
 * The reason a control is disabled goes in the control's own `tooltip`, and a
 * phone has neither the hover nor the keyboard focus that opens it.
 */
describe("a disabled control's own tooltip on touch", () => {
  const CONTROLS: [
    name: string,
    render: (props: { isDisabled: boolean }) => ReactElement,
    getControl: () => Element,
  ][] = [
    [
      'Button',
      (props) => (
        <Button tooltip={REASON} {...props}>
          Export
        </Button>
      ),
      () => screen.getByRole('button'),
    ],
    [
      'ItemButton',
      (props) => (
        <ItemButton tooltip={REASON} {...props}>
          Export
        </ItemButton>
      ),
      () => screen.getByRole('button'),
    ],
    [
      'labelled ItemAction',
      (props) => (
        <ItemAction tooltip={REASON} {...props}>
          Export
        </ItemAction>
      ),
      () => screen.getByRole('button'),
    ],
    [
      'Checkbox',
      (props) => (
        <Checkbox tooltip={REASON} {...props}>
          Export
        </Checkbox>
      ),
      () => screen.getByRole('checkbox'),
    ],
    [
      'Switch',
      (props) => (
        <Switch tooltip={REASON} {...props}>
          Export
        </Switch>
      ),
      () => screen.getByRole('switch'),
    ],
    [
      'Radio',
      (props) => (
        <Radio.Group aria-label="Format">
          <Radio value="csv" tooltip={REASON} {...props}>
            Export
          </Radio>
        </Radio.Group>
      ),
      () => screen.getByRole('radio'),
    ],
    [
      'button Radio',
      (props) => (
        <Radio.Group type="button" aria-label="Format">
          <Radio value="csv" tooltip={REASON} {...props}>
            Export
          </Radio>
        </Radio.Group>
      ),
      () => screen.getByRole('radio'),
    ],
    [
      'TextInput',
      (props) => <TextInput aria-label="Export" tooltip={REASON} {...props} />,
      () => screen.getByRole('textbox'),
    ],
    [
      'NumberInput',
      (props) => (
        <NumberInput aria-label="Export" tooltip={REASON} {...props} />
      ),
      () => screen.getByRole('textbox'),
    ],
    [
      'InlineInput',
      (props) => (
        <InlineInput defaultValue="Export" tooltip={REASON} {...props} />
      ),
      () => screen.getByText('Export'),
    ],
  ];

  it.each(CONTROLS)(
    'toggles on a tap on a %s',
    async (_, render, getControl) => {
      renderWithRoot(render({ isDisabled: true }));

      await tap(getControl());
      expect(await screen.findByRole('tooltip')).toHaveTextContent(REASON);

      await tap(getControl());
      await expectNoTooltip();
    },
  );

  it.each(CONTROLS)(
    'stays closed on a tap on a %s that is not disabled',
    async (_, render, getControl) => {
      renderWithRoot(render({ isDisabled: false }));

      await tap(getControl());

      await act(async () => {});
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    },
  );

  // No control is under the finger there, so only the state of the control the
  // tooltip belongs to can tell.
  it.each([
    [
      "an enabled field's prefix",
      <TextInput key="field" aria-label="Price" prefix="$" tooltip={REASON} />,
      '$',
    ],
    [
      'an enabled item',
      <Item key="item" tooltip={REASON}>
        Export
      </Item>,
      'Export',
    ],
  ])('stays closed on a tap on %s', async (_, element, text) => {
    renderWithRoot(element);

    await tap(screen.getByText(text));

    await act(async () => {});
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  // Rendered through `Item`, and disabled by the collection's `disabledKeys`.
  it.each([
    [
      'option',
      <ListBox key="listbox" aria-label="Formats" disabledKeys={['csv']}>
        <ListBox.Item key="csv" tooltip={REASON}>
          Export
        </ListBox.Item>
      </ListBox>,
    ],
    [
      'menuitem',
      <Menu key="menu" aria-label="Formats" disabledKeys={['csv']}>
        <Menu.Item key="csv" tooltip={REASON}>
          Export
        </Menu.Item>
      </Menu>,
    ],
  ])('toggles on a tap on a disabled %s', async (_, element) => {
    renderWithRoot(element);

    await tap(screen.getByText('Export'));
    expect(await screen.findByRole('tooltip')).toHaveTextContent(REASON);

    await tap(screen.getByText('Export'));
    await expectNoTooltip();
  });

  // The group disables the radio and the checkbox, not a prop of their own.
  it.each([
    [
      'radio',
      <Radio.Group key="radio" isDisabled aria-label="Format">
        <Radio value="csv" tooltip={REASON}>
          Export
        </Radio>
      </Radio.Group>,
    ],
    [
      'checkbox',
      <Checkbox.Group key="checkbox" isDisabled aria-label="Format">
        <Checkbox value="csv" tooltip={REASON}>
          Export
        </Checkbox>
      </Checkbox.Group>,
    ],
  ])('opens on a tap on a %s in a disabled group', async (role, element) => {
    renderWithRoot(element);

    await tap(screen.getByRole(role));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(REASON);
  });

  it('closes on a tap elsewhere and on Escape', async () => {
    renderWithRoot(
      <>
        <Button isDisabled tooltip={REASON}>
          Export
        </Button>
        <p>Elsewhere</p>
      </>,
    );

    await tap(screen.getByRole('button'));
    await screen.findByRole('tooltip');
    await tap(screen.getByText('Elsewhere'));
    await expectNoTooltip();

    await tap(screen.getByRole('button'));
    await screen.findByRole('tooltip');
    await userEvent.keyboard('{Escape}');
    await expectNoTooltip();
  });

  // The tooltip is portaled, and React carries its events to the parent of the
  // control: a card's click, say.
  it('closes on a tap on the tooltip, which nothing around the control gets', async () => {
    const onClick = vi.fn();

    renderWithRoot(
      <div onClick={onClick}>
        <Button isDisabled tooltip={REASON}>
          Export
        </Button>
      </div>,
    );

    await tap(screen.getByRole('button'));

    const tooltip = await screen.findByRole('tooltip');

    onClick.mockClear();
    await tap(tooltip);

    await expectNoTooltip();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('leaves the tap to an enabled button inside a disabled field', async () => {
    const onPress = vi.fn();

    renderWithRoot(
      <TextInput
        isDisabled
        aria-label="Token"
        tooltip={REASON}
        suffix={<Button aria-label="Copy" icon={<span />} onPress={onPress} />}
      />,
    );

    await tap(screen.getByRole('button', { name: 'Copy' }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('opens only its own tooltip inside a TooltipProvider', async () => {
    renderWithRoot(
      <TooltipProvider title="Around">
        {(triggerProps, ref) => (
          <div {...triggerProps} ref={ref as RefObject<HTMLDivElement>}>
            <Button isDisabled tooltip={REASON}>
              Export
            </Button>
          </div>
        )}
      </TooltipProvider>,
    );

    await tap(screen.getByRole('button'));

    const tooltips = await screen.findAllByRole('tooltip');

    expect(tooltips).toHaveLength(1);
    expect(tooltips[0]).toHaveTextContent(REASON);
  });

  // A tooltip that can't open leaves the tap to the one around the control.
  it.each([
    ['disabled', { title: REASON, isDisabled: true }],
    ['focus-only', { title: REASON, trigger: 'focus' as const }],
  ])(
    'leaves the tap to a TooltipProvider while its own tooltip is %s',
    async (_, tooltip) => {
      renderWithRoot(
        <TooltipProvider title="Around">
          {(triggerProps, ref) => (
            <div {...triggerProps} ref={ref as RefObject<HTMLDivElement>}>
              <Button isDisabled tooltip={tooltip}>
                Export
              </Button>
            </div>
          )}
        </TooltipProvider>,
      );

      await tap(screen.getByRole('button'));

      expect(await screen.findByRole('tooltip')).toHaveTextContent('Around');
    },
  );

  // The nearest control decides, not the row around it, which is enabled.
  it('opens in a row that takes focus', async () => {
    renderWithRoot(
      <div role="grid" aria-label="Exports">
        <div role="row" tabIndex={0}>
          <div role="gridcell">
            <Button isDisabled tooltip={REASON}>
              Export
            </Button>
          </div>
        </div>
      </div>,
    );

    await tap(screen.getByRole('button'));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(REASON);
  });

  // It only repeats the label, as on a `Tag`, whose tap leaves it closed too.
  it('never opens the automatic tooltip of a cut-off label', async () => {
    const scrollWidth = vi
      .spyOn(Element.prototype, 'scrollWidth', 'get')
      .mockReturnValue(100);

    onTestFinished(() => scrollWidth.mockRestore());
    renderWithRoot(
      <Item isDisabled qa="Item" tooltip={{ defaultOpen: true }}>
        Export
      </Item>,
    );

    // Open from the start, so the label is known to have the tooltip.
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Export');

    const item = screen.getByTestId('Item');

    // A press closes it, and the next tap would open one a tap toggles.
    await tap(item);
    await expectNoTooltip();
    await tap(item);

    await act(async () => {});
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
