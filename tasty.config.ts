/**
 * Tasty lint configuration
 *
 * `@tenphi/eslint-plugin-tasty` reads this file. It lists the token names,
 * presets, recipes and state aliases UI Kit defines, which a project's styles
 * are checked against, and the components consumers customize through their
 * props rather than by restyling them (`protectedComponents`). The plugin
 * loads it with jiti, which follows the import of `tasty.config.generated.ts`.
 * A loader that only parses the object literal, such as the plugin's own
 * fallback when jiti fails, can't evaluate the spreads and reads no config.
 *
 * Projects using @cube-dev/ui-kit can extend this config:
 * ```typescript
 * export default {
 *   extends: '@cube-dev/ui-kit',
 *   // Add project-specific tokens, states, presets, etc.
 * };
 * ```
 */

import { runtimeNames } from './tasty.config.generated';

/**
 * Component tokens a component's docs offer consumers: to read inside the
 * component that sets them, so their own content lines up with it, or to set
 * on it. Each is part of that component's documented API:
 * `pnpm check:component-tokens` fails when one is in no component's
 * `.docs.mdx`, and `src/tokens/tasty-config.test.ts` when no component sets
 * it. UI Kit's internal component tokens are in `src/tasty.config.ts`, which
 * consumers' lint never reads.
 */
export const componentTokens = [
  // Dialog
  '$dialog-size',
  '$dialog-padding-h',
  '$dialog-title-padding-v',
  '$dialog-content-padding-v',
  '$dialog-footer-v',
  // Item, Button and the text inputs publish their height; ColorSwatch reads it.
  '$size',
  '$prefix-gap',
  '$suffix-gap',
  // ItemButton's actions
  '$action-size',
  // ItemTable's rows and cells
  '#row-base',
  '#row-band',
  '#row-band-odd',
  '#row-overlay',
  '#row-text',
  '$row-overlay-weight',
  '$dim',
  '$row-height',
  '$header-height',
  '$cell-padding-x',
  '$cell-padding-y',
  // Layout, for its sub-components
  '$content-padding',
  // FieldWrapper's side label, for a row without one
  '$full-label-width',
  // GridProvider
  '$grid-width',
  '$columns-amount',
  '$column-gap',
  '$column-width',
  // Slider and HueSlider, through `thumbTokens`
  '#slider-thumb',
  // Notifications and Toast: an app sets it to keep the stack below its bar.
  '$overlay-inset-top',
];

/**
 * The style props a container keeps: those that place or size it, and those
 * that lay out the content the consumer puts in it, including `textAlign` and
 * the `container` that its container queries read. `Layout` and `GridLayout`
 * cover their sub-components, such as `Layout.Content`, whose `scrollbar` is
 * their own prop; `ResizablePanel`'s `direction` is the side it resizes from.
 * `display` picks the layout: a block `Card` needs `flex` or `grid` before
 * `flow`, `grid*` or `place*` do anything.
 */
const containerStyleProps = [
  'position',
  'dimension',
  'display',
  'flow',
  'gap',
  'columnGap',
  'rowGap',
  'place',
  'placeItems',
  'placeContent',
  'align',
  'alignItems',
  'alignContent',
  'justify',
  'justifyItems',
  'justifyContent',
  'gridColumns',
  'gridRows',
  'gridTemplate',
  'gridAreas',
  'gridAutoFlow',
  'gridAutoColumns',
  'gridAutoRows',
  'padding',
  'blockPadding',
  'inlinePadding',
  'overflow',
  'scrollbar',
  'textAlign',
  'container',
  'direction',
];

/**
 * A field's or a menu's header and footer, which are one element, `Menu`'s.
 * It holds content the consumer supplies, as a container does, and draws no
 * fill of its own, so a fill behind that content is the consumer's too, as on
 * a `Layout` section. Its border, which divides it from the list, is UI Kit's.
 */
const headerFooterStyleProps = [...containerStyleProps, 'fill'];

export default {
  extends: '@tenphi/tasty',

  /**
   * Consumers re-export `tasty` from this package rather than from
   * `@tenphi/tasty`, and the ESLint plugin only inspects `tasty({ styles })`
   * calls whose import it can trace back to a tracked source. Without this,
   * every downstream project sees zero findings. Unioned with the parent's
   * list, so ui-kit's own `@tenphi/tasty` imports stay covered.
   */
  importSources: ['@cube-dev/ui-kit'],

  /**
   * Components a consumer customizes through their props (`type`, `theme`,
   * `size`, …) rather than by restyling them. `tasty/no-protected-restyle`
   * reports their instance `styles` and `*Styles` props, appearance style
   * props, and `tasty()` wrappers that restyle them, so an intended override
   * carries a reasoned disable. Every export is protected except the layout
   * and typography primitives, the bases meant for extension and the icons,
   * whose `styles` are their API. Style props that place or size the root
   * stay allowed, and containers also keep the props that lay out their
   * content. A field's `*Styles` props for its popover, list, label, header
   * and footer, and a menu's for its header and footer, take what
   * `allowedInnerStyleProps` lists for each. The first matching entry decides, so the last entry holds the
   * rest. A sub-component such as `Layout.Content` counts as the export it
   * hangs off, unless an entry names its member path, which then decides
   * first. Our own source imports components by relative path, which never
   * matches `source`, so the rule holds consumers only.
   *
   * Without `typeAwareJSX`, the rule reads any prop named like a Tasty style
   * as one, so a component whose own prop shares such a name gets that name
   * allowed in an entry of its own.
   */
  protectedComponents: [
    // `direction` places a field's popover, `filter` matches its options and
    // `resize` is a text field's resize handle. The fields share one entry, so
    // a field without one of these props still gets its name, which is no
    // plausible restyle of a field.
    //
    // A field's popover, overlay, list box and list can only be sized from
    // outside: how wide they open and how tall they grow depends on the
    // options and the screen they sit in. A label row may need its height
    // pinned so the fields in a row line up. A header or footer holds content
    // the consumer supplies, so its layout, its spacing and its fill are the
    // consumer's (`headerFooterStyleProps`). The trigger, input and options
    // keep their look.
    {
      source: '@cube-dev/ui-kit',
      include: [
        'ComboBox',
        'SearchComboBox',
        'Select',
        'TagInput',
        'CommandTextArea',
        'CommandMenu',
        'FilterListBox',
        'FilterPicker',
        'ListBox',
        'Picker',
        'Input',
        'TextInputBase',
        'TextInput',
        'TextArea',
        'PasswordInput',
        'NumberInput',
        'SearchInput',
      ],
      allowedStyleProps: [
        'position',
        'dimension',
        'direction',
        'filter',
        'resize',
      ],
      allowedInnerStyleProps: {
        popoverStyles: ['dimension'],
        overlayStyles: ['dimension'],
        listBoxStyles: ['dimension'],
        listStyles: ['position', 'dimension'],
        labelStyles: ['dimension'],
        headerStyles: headerFooterStyleProps,
        footerStyles: headerFooterStyleProps,
      },
    },
    // A menu's header and footer are the fields' element, on the same terms:
    // a menu's title or a card in `header` takes its layout, spacing and fill
    // there. The list, items and sections keep their look.
    {
      source: '@cube-dev/ui-kit',
      include: ['Menu'],
      allowedStyleProps: ['position', 'dimension'],
      allowedInnerStyleProps: {
        headerStyles: headerFooterStyleProps,
        footerStyles: headerFooterStyleProps,
      },
    },
    {
      source: '@cube-dev/ui-kit',
      include: ['ColorSwatch'],
      allowedStyleProps: ['position', 'dimension', 'color'],
    },
    {
      source: '@cube-dev/ui-kit',
      include: ['AlertDialog'],
      allowedStyleProps: ['position', 'dimension', 'content'],
    },
    {
      source: '@cube-dev/ui-kit',
      include: ['Root'],
      allowedStyleProps: ['position', 'dimension', 'font'],
    },
    {
      source: '@cube-dev/ui-kit',
      include: ['GridProvider'],
      allowedStyleProps: ['position', 'dimension', 'gap'],
    },
    // Containers that draw a surface of their own: a fill, a border, a
    // radius or a theme. `Alert` and `Result` hold content the consumer
    // supplies, so how that content is spaced is the consumer's call. A
    // member path decides before the export it hangs off, so `Layout.Panel`
    // and `Layout.PanelHeader` are listed before `Layout`.
    {
      source: '@cube-dev/ui-kit',
      include: [
        'Card',
        'Layout.Panel',
        'Layout.PanelHeader',
        'Alert',
        'Result',
      ],
      allowedStyleProps: containerStyleProps,
    },
    // Layout's sections draw no fill, so the backdrop is the consumer's; their
    // border is UI Kit's, which separates stacked sections or underlines a
    // header, so it stays protected. `fade` masks the edges of the consumer's
    // scrolling content, like `overflow`, so containers without a surface keep
    // it, unless the mask would also fade something UI Kit draws.
    {
      source: '@cube-dev/ui-kit',
      include: [
        'Layout.Content',
        'Layout.Header',
        'Layout.Footer',
        'Layout.Toolbar',
        'Layout.Block',
        'Layout.Flex',
        'Layout.Grid',
        'Layout.Center',
        'Layout.Container',
      ],
      allowedStyleProps: [...containerStyleProps, 'fill', 'fade'],
    },
    // A `Skeleton` lays its placeholders out in a plain `Flow`, `Space` or
    // `Grid`, so a fill behind them is the backdrop of the region it stands in
    // for. The line under its `topbar` layout and the placeholders are UI
    // Kit's, so it takes neither `border` nor `fade`.
    {
      source: '@cube-dev/ui-kit',
      include: ['Skeleton'],
      allowedStyleProps: [...containerStyleProps, 'fill'],
    },
    // Frames whose `fade` would also mask what UI Kit draws in them: a resize
    // handle, or a panel's surface. The member paths would otherwise take
    // `fade` from `Layout` and `GridLayout` below.
    {
      source: '@cube-dev/ui-kit',
      include: [
        'ResizablePanel',
        'Layout.Pane',
        'GridLayout.Pane',
        'GridLayout.Panel',
        'GridLayout.PanelHeader',
      ],
      allowedStyleProps: [...containerStyleProps, 'fill', 'border'],
    },
    // Frames that draw neither a fill nor a border, such as a page `Layout`
    // or a plain `Panel`: there is no surface to protect, so a fill or a
    // border on one is the consumer's, as on a `Block`.
    {
      source: '@cube-dev/ui-kit',
      include: ['Panel', 'Content', 'Header', 'Footer', 'Layout', 'GridLayout'],
      allowedStyleProps: [...containerStyleProps, 'fill', 'border', 'fade'],
    },
    // A placeholder stands in for content of any shape, so `radius` is its
    // shape, like `dimension`.
    {
      source: '@cube-dev/ui-kit',
      include: ['Placeholder'],
      allowedStyleProps: ['position', 'dimension', 'radius'],
    },
    {
      source: '@cube-dev/ui-kit',
      // `*Icon` also matches `Icon`. `Button.Group` is `ButtonGroup`, a
      // `Space`, and its member path decides before `Button` does.
      exclude: [
        'Element',
        'Block',
        'Flex',
        'Flow',
        'Grid',
        'Space',
        'ButtonGroup',
        'Button.Group',
        'Prefix',
        'Suffix',
        'Text',
        'TextItem',
        'Title',
        'Paragraph',
        'Typography',
        'Action',
        '*Icon',
        'IconSwitch',
      ],
      allowedStyleProps: ['position', 'dimension'],
    },
  ],

  /**
   * The names UI Kit defines at runtime come from `tasty.config.generated.ts`,
   * which `pnpm generate:tasty-config` writes: the tokens `getTokens()` emits,
   * the state aliases and recipes `<Root>` registers, and the typography
   * presets. Built-in units (x, r, cr, bw, ow, lh, sf) need no list.
   */
  tokens: [
    ...runtimeNames.tokens,

    // Set for the whole app outside `getTokens()`: `<Root>`'s `tokens`, and
    // the `html` block `GlobalStyles` writes.
    '$pointer',
    '$font-sans',
    '$font-mono',

    ...componentTokens,
  ],
  states: runtimeNames.states,
  presets: runtimeNames.presets,
  recipes: runtimeNames.recipes,
};
