import { DialogContext } from '../components/Dialog/DialogContext';
import { I18nProvider } from '../i18n/I18nProvider';
import { createUIKitI18n } from '../i18n/instance';
import {
  Alert,
  AlertDialog,
  Avatar,
  Badge,
  Banner,
  Button,
  ButtonSplit,
  Checkbox,
  ComboBox,
  CommandMenu,
  CommandTextArea,
  CopyPasteBlock,
  CopySnippet,
  DataTable,
  DatePicker,
  Dialog,
  DialogContainer,
  DialogForm,
  DialogTrigger,
  Disclosure,
  DisplayTransition,
  FileInput,
  FilterListBox,
  FilterPicker,
  Form,
  GridProvider,
  HotKeys,
  HueSlider,
  InfoBadge,
  InlineInput,
  Item,
  ItemAction,
  ItemBadge,
  ItemButton,
  ItemCard,
  ItemTable,
  Layout,
  ListBox,
  LoadingAnimation,
  Menu,
  MenuTrigger,
  NumberInput,
  Pagination,
  PasswordInput,
  Picker,
  Placeholder,
  Portal,
  Prefix,
  PrismCode,
  Radio,
  RadioGroup,
  ResizablePanel,
  Result,
  SearchComboBox,
  SearchInput,
  Select,
  Skeleton,
  Slider,
  Space,
  Spin,
  Suffix,
  Switch,
  Tab,
  Tabs,
  Tag,
  TagInput,
  Text,
  TextArea,
  TextInput,
  TextInputMapper,
  TextItem,
  Title,
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
  Tree,
} from '../index';
import { ItemActionProvider } from '../providers/ItemActionContext';

import { Fixture } from './probe';

import type { CubeDialogFormProps, CubeFormProps } from '../index';

/**
 * Render fixtures for the prover.
 *
 * Each fixture supplies whatever a component needs to render at all (required
 * props, collection children, wrappers) and merges the probed prop on top.
 * Components without a fixture are recorded as `skip: 'no-fixture'` rather than
 * silently omitted, so registry coverage is always explicit.
 *
 * `conditions` are where accuracy comes from: any prop whose redundancy verdict
 * changes under one of them is excluded from the rule.
 */

/** A `<Form>` with the controller it requires; the probed props pass through. */
function ControlledForm(props: Omit<CubeFormProps, 'form'>) {
  const form = Form.useController();

  return <Form {...props} form={form} />;
}

/** A `<DialogForm>` with the controller it requires. */
function ControlledDialogForm(props: Omit<CubeDialogFormProps, 'form'>) {
  const form = Form.useController();

  return <DialogForm {...props} form={form} />;
}

/** A `<Form orientation="horizontal">` supplies `labelPosition` to every field. */
const insideHorizontalForm = {
  label: 'inside <Form orientation="horizontal">',
  wrap: (ui: React.ReactElement) => (
    <ControlledForm orientation="horizontal">{ui}</ControlledForm>
  ),
};

/**
 * A translated default (`label = t('…', 'Tabs')`) equals its English literal
 * only in English: elsewhere, passing the literal keeps the English text. A
 * fixture that renders the text only in some state spreads this into a
 * condition with the props that reach it.
 */
const inAnotherLocale = {
  label: 'in the fr-FR locale',
  wrap: (ui: React.ReactElement) => (
    <I18nProvider i18n={createUIKitI18n('fr-FR')}>{ui}</I18nProvider>
  ),
};

/**
 * A dialog's `isQueryContainer` defaults to `type !== 'popover'`, the type
 * coming from its trigger. The `AlertDialog` and `DialogForm` fixtures open
 * their own modal trigger, so no condition can put them in a popover.
 */
const DIALOG_QUERY_CONTAINER_SKIP = {
  reason: 'context' as const,
  note: 'Defaults to `true` except in a popover, where `isQueryContainer` is what makes the dialog a query container. Not safe to strip.',
};

/**
 * `Item` and `Badge` render `aria-selected={isSelected}`, so omitting the prop
 * drops the attribute entirely while `isSelected={false}` emits
 * `aria-selected="false"`. Assistive tech treats those differently, so the
 * explicit `false` is load-bearing even though it equals the default.
 */
const ARIA_SELECTED_SKIP = {
  reason: 'reflected-attribute' as const,
  note: 'Reflected as `aria-selected={isSelected}`, so omitting the prop removes the attribute while `false` emits `aria-selected="false"`. Not safe to strip.',
};

/**
 * `hiddenActionsSpace` wins over the deprecated `preserveActionsSpace`, so
 * `hiddenActionsSpace="collapse"` next to `preserveActionsSpace` is not the
 * default: omitting it turns the row to `preserve`.
 */
const PRESERVE_ACTIONS_SPACE_CONDITION = {
  label: 'preserveActionsSpace',
  props: { preserveActionsSpace: true },
};

export const FIXTURES: Fixture[] = [
  {
    name: 'Button',
    render: (props) => <Button {...props}>Label</Button>,
    conditions: [
      // Button's `size` default is `type === 'link' ? 'inline' : 'medium'`.
      { label: 'type="link"', props: { type: 'link' } },
      { label: 'theme="special"', props: { theme: 'special' } },
      // A Button without `type` or `theme` takes the split's.
      {
        label: 'inside <ButtonSplit type="primary" theme="danger">',
        wrap: (ui) => (
          <ButtonSplit type="primary" theme="danger">
            {ui}
          </ButtonSplit>
        ),
      },
    ],
  },
  {
    name: 'Item',
    render: (props) => <Item {...props}>Label</Item>,
    conditions: [
      {
        label: 'inside <ItemActionProvider theme="danger">',
        wrap: (ui) => (
          <ItemActionProvider theme="danger">{ui}</ItemActionProvider>
        ),
      },
      { label: 'type="card"', props: { type: 'card' } },
      PRESERVE_ACTIONS_SPACE_CONDITION,
    ],
    curatedSkips: { isSelected: ARIA_SELECTED_SKIP },
  },
  {
    name: 'Badge',
    render: (props) => <Badge {...props}>1</Badge>,
    conditions: [PRESERVE_ACTIONS_SPACE_CONDITION],
    curatedSkips: { isSelected: ARIA_SELECTED_SKIP },
  },
  {
    name: 'Alert',
    render: (props) => <Alert {...props}>Message</Alert>,
    conditions: [{ label: 'isDisabled', props: { isDisabled: true } }],
  },
  {
    name: 'Switch',
    render: (props) => <Switch label="Switch" {...props} />,
    conditions: [insideHorizontalForm],
    ignoreProps: ['label'],
  },
  {
    name: 'TextInput',
    render: (props) => <TextInput label="Input" {...props} />,
    conditions: [insideHorizontalForm],
    ignoreProps: ['label'],
  },
  {
    name: 'Select',
    render: (props) => (
      <Select label="Select" {...props}>
        <Select.Item key="1">Blue</Select.Item>
        <Select.Item key="2">Red</Select.Item>
      </Select>
    ),
    conditions: [insideHorizontalForm],
    ignoreProps: ['label', 'children'],
  },
  {
    name: 'Menu',
    render: (props) => (
      <Menu aria-label="Menu" {...props}>
        <Menu.Item key="a">A</Menu.Item>
        <Menu.Item key="b">B</Menu.Item>
      </Menu>
    ),
    ignoreProps: ['children'],
  },
  {
    name: 'Tabs',
    render: (props) => (
      <Tabs defaultActiveKey="tab1" {...props}>
        <Tab key="tab1" title="Tab 1">
          Content 1
        </Tab>
        <Tab key="tab2" title="Tab 2">
          Content 2
        </Tab>
      </Tabs>
    ),
    ignoreProps: ['children', 'defaultActiveKey'],
    conditions: [inAnotherLocale],
    curatedSkips: {
      // The real default is `medium` (TabButton: `tabData.size ?? size ??
      // 'medium'`) and it does not vary by `type`. But Tabs renders
      // `data-size={size}`, so passing the default still changes the DOM.
      size: {
        reason: 'reflected-attribute',
        note: "Default is 'medium', but Tabs renders `data-size={size}`, so omitting the prop drops the attribute while 'medium' emits it. Not lintable.",
      },
    },
  },
  {
    name: 'Dialog',
    render: (props) => (
      <Dialog aria-label="Dialog" {...props}>
        Dialog content
      </Dialog>
    ),
    // Dialog normalises S/M/L onto small/medium/large through a lookup table
    // (Dialog.tsx), so `medium` really is the `M` default spelled differently.
    curatedAliases: { size: ['medium'] },
    /**
     * `Dialog.tsx` resolves `isDismissable = contextProps.isDismissable` with no
     * literal fallback, and `DialogContainer`/`DialogTrigger` default that context
     * value to `true`. So bare, `isDismissable={false}` matches the undefined
     * default; nested in a dismissable container it is what opts the inner dialog
     * out. Probing under the context is the only way to see the difference.
     */
    conditions: [
      {
        label: 'inside <DialogContext isDismissable>',
        wrap: (ui) => (
          <DialogContext.Provider value={{ isDismissable: true }}>
            {ui}
          </DialogContext.Provider>
        ),
      },
      /**
       * `isQueryContainer` defaults to `type !== 'popover'`, the type coming
       * from context: in a popover, `isQueryContainer` is what opts in.
       */
      {
        label: 'inside <DialogContext type="popover">',
        wrap: (ui) => (
          <DialogContext.Provider value={{ type: 'popover' }}>
            {ui}
          </DialogContext.Provider>
        ),
      },
    ],
  },

  /* ── Content ──────────────────────────────────────────────────────────── */
  {
    name: 'Tag',
    render: (props) => <Tag {...props}>Tag</Tag>,
    conditions: [PRESERVE_ACTIONS_SPACE_CONDITION],
    // Tag and Banner both render through `Item`, which reflects `aria-selected`.
    curatedSkips: { isSelected: ARIA_SELECTED_SKIP },
  },
  {
    name: 'Banner',
    render: (props) => <Banner {...props}>Message</Banner>,
    conditions: [PRESERVE_ACTIONS_SPACE_CONDITION],
    curatedSkips: { isSelected: ARIA_SELECTED_SKIP },
  },
  {
    name: 'InfoBadge',
    render: (props) => <InfoBadge tooltip="Info" {...props} />,
  },
  {
    name: 'ItemBadge',
    /**
     * Sits under `ItemActionContext` the same way `ItemAction` does, so it gets
     * the same conditions — see `ItemAction` below for what they are for.
     */
    render: (props) => <ItemBadge {...props}>1</ItemBadge>,
    conditions: [
      {
        label: 'inside <ItemActionProvider theme="danger">',
        wrap: (ui) => (
          <ItemActionProvider theme="danger">{ui}</ItemActionProvider>
        ),
      },
      {
        label: 'inside <ItemActionProvider type="primary">',
        wrap: (ui) => (
          <ItemActionProvider type="primary">{ui}</ItemActionProvider>
        ),
      },
    ],
    curatedSkips: { isSelected: ARIA_SELECTED_SKIP },
  },
  {
    name: 'ItemButton',
    render: (props) => <ItemButton {...props}>Label</ItemButton>,
    conditions: [
      {
        label: 'inside <ItemActionProvider theme="danger">',
        wrap: (ui) => (
          <ItemActionProvider theme="danger">{ui}</ItemActionProvider>
        ),
      },
      PRESERVE_ACTIONS_SPACE_CONDITION,
    ],
  },
  {
    name: 'ItemAction',
    /**
     * Every prop `ItemAction` reads off `ItemActionContext` needs a condition
     * here, because the fallback chain is `prop ?? context ?? literal`
     * (`ItemAction.tsx`: `isDisabledProp ?? contextIsDisabled`, which loading
     * overrides).
     * Probed bare, the literal wins and the prop looks like a plain default;
     * probed under a provider that supplies a different value, the prop is what
     * stops the inherited one from applying. `<Item isDisabled>` renders its
     * `actions` in exactly such a provider, so `<ItemAction isDisabled={false}>`
     * is the documented way to keep one action live inside a disabled item.
     *
     * `type` and `theme` no longer come from context at all — the default
     * `current` theme tracks the host through `currentcolor` instead — so the
     * provider conditions exist purely for `isDisabled`, the one prop still
     * resolved that way.
     */
    render: (props) => <ItemAction {...props}>Label</ItemAction>,
    conditions: [
      {
        label: 'inside <ItemActionProvider theme="danger">',
        wrap: (ui) => (
          <ItemActionProvider theme="danger">{ui}</ItemActionProvider>
        ),
      },
      {
        label: 'inside <ItemActionProvider type="primary">',
        wrap: (ui) => (
          <ItemActionProvider type="primary">{ui}</ItemActionProvider>
        ),
      },
      {
        label: 'inside <ItemActionProvider isDisabled>',
        wrap: (ui) => <ItemActionProvider isDisabled>{ui}</ItemActionProvider>,
      },
    ],
  },
  { name: 'TextItem', render: (props) => <TextItem {...props}>Text</TextItem> },
  { name: 'Text', render: (props) => <Text {...props}>Text</Text> },
  { name: 'Title', render: (props) => <Title {...props}>Title</Title> },
  { name: 'Result', render: (props) => <Result title="Done" {...props} /> },
  { name: 'Skeleton', render: (props) => <Skeleton {...props} /> },
  {
    name: 'CopySnippet',
    render: (props) => <CopySnippet code="npm install" {...props} />,
    conditions: [inAnotherLocale],
    ignoreProps: ['code'],
  },
  {
    name: 'HotKeys',
    render: (props) => <HotKeys {...props}>mod+k</HotKeys>,
    curatedSkips: {
      // `type` has no destructuring default and is rendered as
      // `data-type={type}`, so omitting it leaves the attribute off entirely.
      type: {
        reason: 'reflected-attribute',
        note: 'Rendered as `data-type={type}` with no default, so omitting the prop drops the attribute while "default" emits it.',
      },
    },
  },
  { name: 'Placeholder', render: (props) => <Placeholder {...props} /> },
  { name: 'Avatar', render: (props) => <Avatar {...props}>A</Avatar> },
  { name: 'Layout', render: (props) => <Layout {...props}>Content</Layout> },
  {
    name: 'Disclosure',
    render: (props) => (
      <Disclosure title="Title" {...props}>
        Content
      </Disclosure>
    ),
  },
  { name: 'Spin', render: (props) => <Spin {...props} /> },

  /* ── Fields ───────────────────────────────────────────────────────────── */
  {
    name: 'Checkbox',
    render: (props) => <Checkbox label="Checkbox" {...props} />,
    conditions: [insideHorizontalForm],
    ignoreProps: ['label'],
  },
  {
    name: 'NumberInput',
    render: (props) => <NumberInput label="Number" {...props} />,
    conditions: [insideHorizontalForm],
    ignoreProps: ['label'],
  },
  {
    name: 'TextArea',
    render: (props) => <TextArea label="Text" {...props} />,
    conditions: [insideHorizontalForm],
    ignoreProps: ['label'],
  },
  {
    name: 'PasswordInput',
    render: (props) => <PasswordInput label="Password" {...props} />,
    conditions: [insideHorizontalForm],
    ignoreProps: ['label'],
  },
  {
    name: 'SearchInput',
    render: (props) => <SearchInput label="Search" {...props} />,
    conditions: [insideHorizontalForm],
    ignoreProps: ['label'],
  },
  {
    name: 'Slider',
    render: (props) => <Slider label="Slider" {...props} />,
    conditions: [insideHorizontalForm],
    ignoreProps: ['label'],
  },
  {
    name: 'RadioGroup',
    /**
     * `size` only reaches the DOM through the radios, and a plain `type="radio"`
     * radio renders identically at every size — so probed bare, *any* documented
     * value verifies. That is how `(default: xsmall)` survived in the docs while
     * `Radio.tsx` resolves `size ?? contextSize ?? 'medium'`: the probe could not
     * tell the two apart, and the rule then offered to strip `size="xsmall"` from
     * consumer code. The `type="button"` condition is what makes the size probe
     * able to fail.
     */
    render: (props) => (
      <RadioGroup label="Radio" {...props}>
        <Radio value="a">A</Radio>
        <Radio value="b">B</Radio>
      </RadioGroup>
    ),
    conditions: [
      insideHorizontalForm,
      { label: 'type="button"', props: { type: 'button' } },
      { label: 'type="tabs"', props: { type: 'tabs' } },
    ],
    ignoreProps: ['label', 'children'],
  },
  {
    name: 'ListBox',
    render: (props) => (
      <ListBox label="ListBox" {...props}>
        <ListBox.Item key="1">Blue</ListBox.Item>
        <ListBox.Item key="2">Red</ListBox.Item>
      </ListBox>
    ),
    ignoreProps: ['label', 'children'],
  },
  {
    name: 'ComboBox',
    render: (props) => (
      <ComboBox label="ComboBox" {...props}>
        <ComboBox.Item key="1">Blue</ComboBox.Item>
        <ComboBox.Item key="2">Red</ComboBox.Item>
      </ComboBox>
    ),
    conditions: [insideHorizontalForm],
    ignoreProps: ['label', 'children'],
  },
  {
    name: 'Picker',
    render: (props) => (
      <Picker label="Picker" {...props}>
        <Picker.Item key="1">Blue</Picker.Item>
        <Picker.Item key="2">Red</Picker.Item>
      </Picker>
    ),
    ignoreProps: ['label', 'children'],
  },
  {
    name: 'FilterPicker',
    render: (props) => (
      <FilterPicker label="Filter" {...props}>
        <FilterPicker.Item key="1">Blue</FilterPicker.Item>
        <FilterPicker.Item key="2">Red</FilterPicker.Item>
      </FilterPicker>
    ),
    conditions: [
      // An omitted `selectionMode` is single for a list but multiple with
      // `treeData`, where only an explicit "single" shows the picked leaf.
      {
        label: 'treeData with a picked leaf',
        props: {
          treeData: [{ key: 'blue', title: 'Blue' }],
          defaultSelectedKey: 'blue',
        },
      },
      // `selectAllLabel` shows in the trigger once every option is picked.
      {
        ...inAnotherLocale,
        label: 'every option picked, in the fr-FR locale',
        props: { selectionMode: 'multiple', defaultSelectedKeys: 'all' },
      },
    ],
    ignoreProps: ['label', 'children'],
  },
  {
    name: 'FilterListBox',
    render: (props) => (
      <FilterListBox label="Filter" {...props}>
        <FilterListBox.Item key="1">Blue</FilterListBox.Item>
        <FilterListBox.Item key="2">Red</FilterListBox.Item>
      </FilterListBox>
    ),
    ignoreProps: ['label', 'children'],
  },
  {
    name: 'TagInput',
    render: (props) => (
      <TagInput label="Tags" defaultValue={['1']} {...props}>
        <TagInput.Item key="1">Blue</TagInput.Item>
        <TagInput.Item key="2">Red</TagInput.Item>
      </TagInput>
    ),
    conditions: [insideHorizontalForm],
    ignoreProps: ['label', 'children', 'defaultValue'],
  },
  {
    name: 'SearchComboBox',
    render: (props) => (
      <SearchComboBox label="Search" {...props}>
        <SearchComboBox.Item key="1">Blue</SearchComboBox.Item>
        <SearchComboBox.Item key="2">Red</SearchComboBox.Item>
      </SearchComboBox>
    ),
    ignoreProps: ['label', 'children'],
  },
  {
    name: 'CommandMenu',
    render: (props) => (
      <CommandMenu {...props}>
        <CommandMenu.Item key="1" id="1">
          Create file
        </CommandMenu.Item>
      </CommandMenu>
    ),
    conditions: [
      // `emptyLabel` shows only for a search that matches nothing; the
      // search input's placeholder is there either way.
      {
        ...inAnotherLocale,
        label: 'a search with no match, in the fr-FR locale',
        props: { searchValue: 'zzz' },
      },
    ],
    ignoreProps: ['children'],
  },
  {
    name: 'CommandTextArea',
    render: (props) => (
      <CommandTextArea label="Message" {...props}>
        <CommandTextArea.Item key="/clear" textValue="/clear">
          /clear
        </CommandTextArea.Item>
      </CommandTextArea>
    ),
    ignoreProps: ['label', 'children'],
  },
  {
    name: 'InlineInput',
    render: (props) => <InlineInput defaultValue="Hello" {...props} />,
    ignoreProps: ['defaultValue'],
  },
  {
    name: 'DatePicker',
    render: (props) => <DatePicker aria-label="Date" {...props} />,
  },
  {
    name: 'FileInput',
    render: (props) => <FileInput {...props} />,
  },
  {
    name: 'TextInputMapper',
    render: (props) => <TextInputMapper name="field" {...props} />,
    conditions: [inAnotherLocale],
    ignoreProps: ['name'],
  },
  {
    name: 'HueSlider',
    render: (props) => (
      <HueSlider aria-label="Hue" defaultValue={180} {...props} />
    ),
    ignoreProps: ['defaultValue'],
  },
  {
    name: 'Tree',
    render: (props) => (
      <Tree
        treeData={[
          {
            key: 'fruits',
            title: 'Fruits',
            children: [{ key: 'a', title: 'Apple' }],
          },
        ]}
        defaultExpandedKeys={['fruits']}
        {...props}
      />
    ),
    ignoreProps: ['treeData', 'defaultExpandedKeys'],
  },
  {
    name: 'ItemCard',
    render: (props) => (
      <ItemCard title="Card" {...props}>
        Body
      </ItemCard>
    ),
    ignoreProps: ['title'],
    conditions: [PRESERVE_ACTIONS_SPACE_CONDITION],
    // ItemCard renders through `Item`, which reflects `aria-selected`.
    curatedSkips: { isSelected: ARIA_SELECTED_SKIP },
  },
  {
    name: 'Form',
    render: (props) => (
      <ControlledForm {...props}>
        <TextInput name="field" label="Field" />
      </ControlledForm>
    ),
    ignoreProps: ['children'],
  },
  {
    // Renders bare: `direction="right"` used to sit here, needed only because the
    // prop was mistyped as required, and it made the rule strip an explicit
    // `direction="right"` from consumers whose build then failed. See
    // `fixture-hygiene.test.tsx` for why hardcoding a documented default here
    // makes the probe unable to prove it — that guard now enforces this.
    name: 'ResizablePanel',
    render: (props) => <ResizablePanel {...props} />,
  },
  {
    name: 'GridProvider',
    render: (props) => (
      <GridProvider {...props}>
        <div>cell</div>
      </GridProvider>
    ),
    ignoreProps: ['children'],
  },
  {
    name: 'DisplayTransition',
    // `children` must be a function; `isShown` is required.
    render: (props) => (
      <DisplayTransition isShown {...props}>
        {({ ref }: any) => <div ref={ref}>content</div>}
      </DisplayTransition>
    ),
    ignoreProps: ['children', 'isShown'],
  },
  {
    name: 'Space',
    render: (props) => (
      <Space {...props}>
        <div>a</div>
        <div>b</div>
      </Space>
    ),
  },
  { name: 'Prefix', render: (props) => <Prefix {...props}>@</Prefix> },
  { name: 'Suffix', render: (props) => <Suffix {...props}>x</Suffix> },
  {
    name: 'LoadingAnimation',
    render: (props) => <LoadingAnimation {...props} />,
  },
  {
    name: 'CopyPasteBlock',
    render: (props) => <CopyPasteBlock value="some text" {...props} />,
    ignoreProps: ['value'],
  },
  {
    name: 'PrismCode',
    render: (props) => <PrismCode code="SELECT 1;" language="sql" {...props} />,
    ignoreProps: ['code', 'language'],
  },
  { name: 'Tooltip', render: (props) => <Tooltip {...props}>Tip</Tooltip> },
  { name: 'Portal', render: (props) => <Portal {...props}>content</Portal> },

  /* ── Triggers and overlays ────────────────────────────────────────────── */
  {
    name: 'DialogTrigger',
    // Throws unless it has exactly two children; `defaultOpen` makes the
    // portalled dialog render at all.
    render: (props) => (
      <DialogTrigger defaultOpen {...props}>
        <Button>Open</Button>
        <Dialog aria-label="Dialog">Dialog content</Dialog>
      </DialogTrigger>
    ),
    ignoreProps: ['children', 'defaultOpen'],
  },
  {
    name: 'MenuTrigger',
    render: (props) => (
      <MenuTrigger defaultOpen {...props}>
        <Button aria-label="Open">Open</Button>
        <Menu>
          <Menu.Item key="copy">Copy</Menu.Item>
        </Menu>
      </MenuTrigger>
    ),
    ignoreProps: ['children', 'defaultOpen'],
  },
  {
    name: 'TooltipTrigger',
    render: (props) => (
      <TooltipTrigger defaultOpen {...props}>
        <Button>Hover</Button>
        <Tooltip>Tip</Tooltip>
      </TooltipTrigger>
    ),
    ignoreProps: ['children', 'defaultOpen'],
  },
  {
    name: 'TooltipProvider',
    render: (props) => (
      <TooltipProvider title="Tip" defaultOpen {...props}>
        <Button>Hover</Button>
      </TooltipProvider>
    ),
    ignoreProps: ['children', 'title', 'defaultOpen'],
  },
  {
    name: 'DialogContainer',
    render: (props) => (
      <DialogContainer isOpen onDismiss={() => {}} {...props}>
        <Dialog aria-label="Dialog">Dialog content</Dialog>
      </DialogContainer>
    ),
    ignoreProps: ['children', 'isOpen', 'onDismiss'],
  },
  {
    name: 'AlertDialog',
    // Needs a Dialog host: it calls `useDialogContext()`.
    render: (props) => (
      <DialogTrigger defaultOpen isDismissable>
        <Button>Open</Button>
        {() => <AlertDialog title="Title" content="Body" {...props} />}
      </DialogTrigger>
    ),
    ignoreProps: ['title', 'content'],
    curatedSkips: { isQueryContainer: DIALOG_QUERY_CONTAINER_SKIP },
  },
  {
    name: 'DialogForm',
    render: (props) => (
      <DialogTrigger defaultOpen>
        <Button>Open</Button>
        <ControlledDialogForm title="Form" onSubmit={async () => {}} {...props}>
          <TextInput name="name" label="Name" />
        </ControlledDialogForm>
      </DialogTrigger>
    ),
    ignoreProps: ['children', 'title', 'onSubmit'],
    curatedSkips: { isQueryContainer: DIALOG_QUERY_CONTAINER_SKIP },
  },
  {
    name: 'ButtonSplit',
    render: (props) => (
      <ButtonSplit
        defaultActionKey="deploy"
        actions={[{ key: 'deploy', label: 'Deploy' }]}
        {...props}
      />
    ),
    ignoreProps: ['actions', 'defaultActionKey'],
  },
  {
    name: 'Pagination',
    render: (props) => <Pagination total={200} pageSize={20} {...props} />,
    ignoreProps: ['total', 'pageSize'],
  },
  {
    name: 'DataTable',
    render: (props) => (
      <DataTable
        data={[{ id: '1', name: 'Alpha' }]}
        columns={[{ key: 'name', title: 'Name' }]}
        {...props}
      />
    ),
    conditions: [
      // Same shape as `ItemTable`: `sortMode` only resolves to `'client'` when
      // a column opts into sorting.
      {
        label: 'with a sortable column',
        props: { columns: [{ key: 'name', title: 'Name', isSortable: true }] },
      },
    ],
    ignoreProps: ['data', 'columns', 'isFiltered', 'sorts', 'defaultSorts'],
  },
  {
    name: 'ItemTable',
    render: (props) => (
      <ItemTable
        data={[{ id: '1', name: 'Alpha' }]}
        columns={[{ key: 'name', title: 'Name' }]}
        {...props}
      />
    ),
    conditions: [
      // `sortMode` defaults to `'client'` only when a column opts into sorting,
      // and to `'off'` otherwise. Probing both shapes lets the prover exclude
      // it if the verdict is not stable.
      {
        label: 'with a sortable column',
        props: { columns: [{ key: 'name', title: 'Name', isSortable: true }] },
      },
    ],
    // `isFiltered` has no literal default — it falls back to whatever the
    // built-in search reports, which settles through a debounce. Probing it
    // yields either verdict depending on timing, and `isFiltered={false}` is
    // not redundant anyway once a search is active.
    ignoreProps: ['data', 'columns', 'isFiltered'],
  },
];

export const FIXTURES_BY_NAME = new Map(FIXTURES.map((f) => [f.name, f]));
