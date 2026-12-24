import {
  AlertDialog,
  Checkbox,
  ColorPicker,
  ColorSwatch,
  ColorSwatchGroup,
  CommandMenu,
  DataTable,
  Dialog,
  DialogForm,
  FilterPicker,
  Form,
  GridLayout,
  GridProvider,
  ItemTable,
  Label,
  Layout,
  ListBox,
  Picker,
  Placeholder,
  Prefix,
  Radio,
  Select,
  Suffix,
  Tabs,
  ToggleGroup,
  Tooltip,
  Tree,
} from '../index';
import { renderWithRoot, screen } from '../test';

import type { CubeDialogFormProps } from './Dialog/DialogForm';
import type { CubeFormProps } from './Form/Form';

const customization = {
  qaVal: 'example',
  className: 'custom-control',
  style: { outline: '1px solid red' },
  tokens: { '$custom-token': '7px' },
  mods: { custom: true },
  element: 'CustomControl' as const,
  title: 'Native title override',
};

function expectCustomization(element: HTMLElement) {
  expect(element).toHaveAttribute('data-qaval', 'example');
  expect(element).toHaveClass('custom-control');
  expect(element).toHaveStyle({
    outline: '1px solid red',
    '--custom-token': '7px',
  });
  expect(element).toHaveAttribute('data-custom');
  expect(element).not.toHaveAttribute('data-element', 'CustomControl');
  expect(element).not.toHaveAttribute('title', 'Native title override');
  expect(element).not.toHaveAttribute('data-theme', 'unsupported-theme');
}

function TestForm(props: Omit<CubeFormProps, 'form'>) {
  const form = Form.useController();

  return <Form {...props} form={form} />;
}

function TestDialogForm(props: Omit<CubeDialogFormProps, 'form'>) {
  const form = Form.useController();

  return <DialogForm {...props} form={form} />;
}

// The fields are in `field-promises.test.tsx`, which runs over all of them.
describe('component base props', () => {
  it('forwards ListBox props in the reorderable path', () => {
    renderWithRoot(
      <ListBox
        {...customization}
        qa="custom"
        label="Fruit"
        isReorderable
        onReorder={() => {}}
      >
        <ListBox.Item key="pear">Pear</ListBox.Item>
      </ListBox>,
    );
    expectCustomization(screen.getByRole('listbox'));
  });

  it.each([
    [
      'ColorSwatch',
      <ColorSwatch {...customization} qa="custom" color="#abc" />,
    ],
    [
      'Tree',
      <Tree {...customization} qa="custom" treeData={[]} ariaLabel="Tree" />,
    ],
    [
      'Tabs',
      <Tabs {...customization} qa="custom" aria-label="Tabs">
        <Tabs.Tab key="one" title="One" />
      </Tabs>,
    ],
    [
      'Dialog',
      <Dialog {...customization} qa="custom" aria-label="Dialog">
        Content
      </Dialog>,
    ],
    [
      'AlertDialog',
      <AlertDialog
        {...customization}
        qa="custom"
        title="Alert"
        content="Content"
      />,
    ],
    [
      'DialogForm',
      <TestDialogForm {...customization} qa="custom" title="Form">
        Content
      </TestDialogForm>,
      'customDialog',
    ],
    [
      'Tooltip',
      <Tooltip {...customization} qa="custom">
        Tooltip text
      </Tooltip>,
    ],
    [
      'ItemTable',
      <ItemTable
        {...customization}
        qa="custom"
        ariaLabel="Items"
        data={[]}
        columns={[{ key: 'value', title: 'Value' }]}
      />,
    ],
    [
      'DataTable',
      <DataTable
        {...customization}
        qa="custom"
        ariaLabel="Data"
        data={[]}
        columns={[{ key: 'value', title: 'Value' }]}
      />,
    ],
    [
      'ItemTable loading',
      <ItemTable
        {...customization}
        qa="custom"
        isLoading
        data={[]}
        columns={[]}
      />,
    ],
    [
      'DataTable loading',
      <DataTable
        {...customization}
        qa="custom"
        isLoading
        data={[]}
        columns={[]}
      />,
    ],
  ] as const)('forwards props on %s', (_, component, qa?: string) => {
    renderWithRoot(component);
    expectCustomization(screen.getByTestId(qa ?? 'custom'));
  });

  it('retains semantic trigger themes and content titles', () => {
    renderWithRoot(
      <>
        <ColorPicker qa="color" label="Color" theme="special" />
        <Select qa="select" label="Fruit" theme="special">
          <Select.Item key="pear">Pear</Select.Item>
        </Select>
        <Tabs aria-label="Tabs">
          <Tabs.Tab key="one" title="Tab title" />
        </Tabs>
        <Layout>
          <Layout.Header title="Page title" />
        </Layout>
      </>,
    );

    expect(screen.getByTestId('color')).toHaveAttribute(
      'data-theme',
      'special',
    );
    expect(screen.getByTestId('select')).toHaveAttribute(
      'data-theme',
      'special',
    );
    expect(screen.getByRole('tab', { name: 'Tab title' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Page title' }),
    ).toBeInTheDocument();
  });

  it('keeps picker themes on their triggers and slot names on their wrappers', () => {
    renderWithRoot(
      <>
        <Picker {...customization} qa="picker" label="Fruit" theme="special">
          <Picker.Item key="pear">Pear</Picker.Item>
        </Picker>
        <FilterPicker
          {...customization}
          qa="filter-picker"
          label="Filtered fruit"
          theme="special"
        >
          <FilterPicker.Item key="pear">Pear</FilterPicker.Item>
        </FilterPicker>
      </>,
    );

    for (const label of ['Fruit', 'Filtered fruit']) {
      const trigger = screen.getByRole('button', { name: label });
      expect(trigger).toHaveAttribute('data-theme', 'special');
      const wrapper = trigger.closest<HTMLElement>('.custom-control');

      expect(wrapper).toHaveAttribute('data-qaval', 'example');
      expect(wrapper).toHaveStyle({ '--custom-token': '7px' });
      expect(wrapper).not.toHaveAttribute('data-element', 'CustomControl');
      expect(wrapper).not.toHaveAttribute('title');
      expect(trigger).toHaveAttribute('data-custom');
    }
  });

  it('keeps group and toggle button customization on their controls', () => {
    const props = { ...customization, theme: 'unsupported-theme' };
    renderWithRoot(
      <>
        <Radio.Group {...props} qa="radio-group" label="Radio">
          <Radio value="one">One</Radio>
        </Radio.Group>
        <Checkbox.Group {...props} qa="checkbox-group" label="Checkbox">
          <Checkbox value="one">One</Checkbox>
        </Checkbox.Group>
        <ColorSwatchGroup
          {...props}
          qa="swatch-group"
          label="Swatch"
          colors={['#abc']}
        />
        <ToggleGroup
          {...props}
          qa="toggle-group"
          label="Toggle"
          defaultSelectedKey="one"
        >
          <ToggleGroup.Item
            {...props}
            qa="toggle-item"
            key="one"
            mods={{ custom: true, selected: false, theme: 'danger' }}
          >
            One
          </ToggleGroup.Item>
        </ToggleGroup>
      </>,
    );

    for (const qa of [
      'radio-group',
      'checkbox-group',
      'swatch-group',
      'toggle-group',
      'toggle-item',
    ]) {
      expectCustomization(screen.getByTestId(qa));
    }
    const toggle = screen.getByTestId('toggle-item');
    expect(toggle).toHaveAttribute('data-theme', 'default');
    expect(toggle).toHaveAttribute('data-selected');
    expect(toggle).toHaveAttribute('aria-checked', 'true');
  });

  it('omits generic theme from roots with no appearance variant', () => {
    const props = { theme: 'unsupported-theme' };
    renderWithRoot(
      <>
        <TestForm {...props} qa="form" />
        <Layout {...props} qa="layout">
          <Layout.Header {...props} qa="header" title="Heading" />
        </Layout>
        <Tooltip {...props} qa="tooltip">
          Help
        </Tooltip>
      </>,
    );

    for (const qa of ['form', 'layout', 'header', 'tooltip']) {
      expect(screen.getByTestId(qa)).not.toHaveAttribute('data-theme');
    }
  });

  it.each([undefined, 'button', 'tabs'] as const)(
    'forwards props to the native radio in %s mode',
    (type) => {
      renderWithRoot(
        <Radio.Group type={type} label="Fruit">
          <Radio {...customization} qa="custom" value="pear">
            Pear
          </Radio>
        </Radio.Group>,
      );
      expectCustomization(screen.getByTestId('custom'));
    },
  );

  it.each([
    [
      'Placeholder',
      <Placeholder qa="custom" mods={{ custom: true, animated: false }} />,
    ],
    ['Form', <TestForm qa="custom" mods={{ custom: true }} />],
    [
      'Label',
      <Label qa="custom" mods={{ custom: true }}>
        Label
      </Label>,
    ],
    [
      'CommandMenu',
      <CommandMenu qa="custom" mods={{ custom: true }}>
        <CommandMenu.Item key="one">One</CommandMenu.Item>
      </CommandMenu>,
    ],
    [
      'Tab',
      <Tabs aria-label="Tabs">
        <Tabs.Tab key="one" qa="custom" title="One" mods={{ custom: true }} />
      </Tabs>,
    ],
  ] as const)('merges caller modifiers on %s', (_, component) => {
    renderWithRoot(component);
    expect(screen.getByTestId('custom')).toHaveAttribute('data-custom');
  });

  it.each([
    [
      'Prefix',
      <Prefix qa="custom" outerGap="2x" tokens={customization.tokens}>
        Prefix
      </Prefix>,
      '--prefix-gap',
    ],
    [
      'Suffix',
      <Suffix qa="custom" outerGap="2x" tokens={customization.tokens}>
        Suffix
      </Suffix>,
      '--suffix-gap',
    ],
    [
      'GridProvider',
      <GridProvider
        {...{ 'data-qa': 'custom' }}
        width="40x"
        tokens={customization.tokens}
      >
        Grid
      </GridProvider>,
      '--grid-width',
    ],
  ] as const)('merges caller tokens on %s', (_, component, internalToken) => {
    renderWithRoot(component);
    const control = screen.getByTestId('custom');

    expect(control).toHaveStyle({ '--custom-token': '7px' });
    expect(control.style.getPropertyValue(internalToken)).toBeTruthy();
  });

  it('merges customization on Layout and its compound components', () => {
    renderWithRoot(
      <Layout {...customization} qa="layout">
        <Layout.Header {...customization} qa="header" title="Header" />
        <Layout.Toolbar {...customization} qa="toolbar">
          Toolbar
        </Layout.Toolbar>
        <Layout.Panel {...customization} qa="panel" side="left">
          Panel
        </Layout.Panel>
        <Layout.Pane {...customization} qa="pane">
          Pane
        </Layout.Pane>
        <Layout.Content {...customization} qa="content">
          Content
        </Layout.Content>
        <Layout.Block {...customization} qa="block">
          Block
        </Layout.Block>
        <Layout.Flex {...customization} qa="flex">
          Flex
        </Layout.Flex>
        <Layout.Grid {...customization} qa="grid">
          Grid
        </Layout.Grid>
        <Layout.Footer {...customization} qa="footer">
          Footer
        </Layout.Footer>
      </Layout>,
    );
    for (const qa of [
      'layout',
      'header',
      'toolbar',
      'panel',
      'pane',
      'content',
      'block',
      'flex',
      'grid',
      'footer',
    ]) {
      expectCustomization(screen.getByTestId(qa));
    }
  });

  it('forwards panel props in dialog mode', () => {
    renderWithRoot(
      <Layout>
        <Layout.Panel
          {...customization}
          qa="custom"
          side="left"
          mode="dialog"
          isDialogOpen
          aria-label="Panel"
        >
          Panel
        </Layout.Panel>
      </Layout>,
    );
    expectCustomization(screen.getByTestId('custom'));
  });

  it('merges customization on GridLayout', () => {
    renderWithRoot(
      <GridLayout {...customization} qa="custom">
        Grid
      </GridLayout>,
    );
    expectCustomization(screen.getByTestId('custom'));
  });
});
