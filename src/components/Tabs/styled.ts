import { mergeStyles, tasty } from '@tenphi/tasty';

import { Item } from '../Item/Item';

import {
  SEGMENTED_LIST_STYLES,
  SEGMENTED_SEGMENT_STYLES,
  SEGMENTED_TRACK_STYLES,
} from './segmented-styles';

import type { Styles } from '@tenphi/tasty';

// =============================================================================
// Main Tabs Container — flex wrapper holding the tab Bar and the panels.
// `placement` mod drives `flex-direction` so DOM order stays "bar then panels"
// and visual order is controlled with `column / column-reverse / row / row-reverse`.
// =============================================================================

export const TabsElement = tasty({
  styles: {
    display: 'flex',
    flow: {
      '': 'column',
      'placement=bottom': 'column-reverse',
      'placement=left': 'row',
      'placement=right': 'row-reverse',
    },
    // Participate in parent flex layouts; allow shrinking on both axes so we
    // never force the parent into overflow. The Bar keeps `flex-shrink: 0`,
    // which makes the practical minimum of the wrapper along the main axis
    // equal to the tablist's intrinsic size. When there are no panels the
    // wrapper has only the Bar inside it, so we lock its sizing to the Bar's
    // intrinsic size — matching the pre-wrapper behavior of a panel-less Tabs.
    flexShrink: { '': 0, 'has-panels': 1 },
    flexGrow: { '': 0, 'has-panels': 1 },
    width: 'min 0',
    height: 'min 0',
    overflow: 'visible',

    // ============================================
    // Bar — the tab strip (Prefix + ScrollWrapper + Suffix). For the radio
    // type it is the segmented control's track (`segmented-styles.ts`).
    // ============================================
    Bar: mergeStyles(
      {
        $: '>',
        display: 'flex',
        flow: {
          '': 'row',
          'placement=left | placement=right': 'column',
        },
        placeItems: {
          '': 'end stretch',
          'placement=bottom': 'start stretch',
          'placement=left': 'stretch end',
          'placement=right': 'stretch start',
          'type=radio | type=file': 'stretch',
        },
        overflow: 'visible',
        border: {
          '': 0,
          '!type=radio & has-panels': 'bottom',
          '!type=radio & has-panels & placement=bottom': 'top',
          '!type=radio & has-panels & placement=left': 'right',
          '!type=radio & has-panels & placement=right': 'left',
        },
        // Bar sizing — always follow the outer wrapper along the main axis so
        // `width` / `height` props on `<Tabs>` apply to the strip as they did
        // before the wrapper was introduced.
        // - horizontal placements: main-axis = wrapper width  (100%), cross-axis intrinsic (auto)
        // - vertical   placements: main-axis = wrapper height (100%), cross-axis intrinsic (auto / max-content for radio)
        // `border-box` keeps the radio padding inside that 100%. Without a global
        // border-box reset in the app, the pill would otherwise paint `1x` past
        // the wrapper and into the gap before its sibling.
        boxSizing: 'border-box',
        width: {
          '': '100%',
          'placement=left | placement=right': 'auto',
          'type=radio & (placement=left | placement=right)': 'max-content',
        },
        height: {
          '': 'auto',
          'placement=left | placement=right': '100%',
          'type=radio & (placement=left | placement=right)': 'max-content',
        },
        padding: 0,
        radius: 0,
        fill: '#clear',
        // Never let the Bar shrink/grow within the outer wrapper — this is what
        // gives the wrapper its effective "tablist-size minimum" on the main axis.
        flexShrink: 0,
        flexGrow: 0,

        $transition: '$tab-transition',
        // The indicator line's thickness, in device pixels.
        '$tab-indicator-size': {
          '': '2px',
          'size=large': '1ow',
        },
      },
      SEGMENTED_TRACK_STYLES,
    ),

    // ============================================
    // Prefix — slot before the scroll area.
    // ============================================
    Prefix: {
      $: '> Bar >',
      display: 'flex',
      placeItems: 'center',
      placeContent: 'center',
      flexShrink: 0,
      placeSelf: 'stretch',
      padding: {
        '': 0,
        'type=default | type=chip': '.5x 0 .5x 1x',
        '(type=default | type=chip) & (placement=left | placement=right)':
          '1x .5x 0 .5x',
      },
      gap: {
        '': 0,
        'type=default | type=chip': '.5x',
      },
      border: {
        '': 0,
        'type=file': 'right',
        'type=file & (placement=left | placement=right)': 'bottom',
      },
    },

    // ============================================
    // Suffix — slot after the scroll area.
    // ============================================
    Suffix: {
      $: '> Bar >',
      display: 'flex',
      placeItems: 'center',
      placeContent: 'center',
      flexShrink: 0,
      placeSelf: 'stretch',
      padding: {
        '': 0,
        'type=default | type=chip': '.5x 1x .5x 0',
        '(type=default | type=chip) & (placement=left | placement=right)':
          '0 .5x 1x .5x',
      },
      gap: {
        '': 0,
        'type=default | type=chip': '.5x',
      },
      border: {
        '': 0,
        'type=file': 'left',
        'type=file & (placement=left | placement=right)': 'top',
      },
    },

    // Wrapper for scroll area and scrollbar (scrollbar is positioned relative to this)
    ScrollWrapper: {
      $: '> Bar >',
      position: 'relative',
      display: 'flex',
      flexGrow: 1,
      flexShrink: 1,
      width: {
        '': 'min 0',
        'placement=left | placement=right': 'auto',
      },
      height: {
        '': 'auto',
        'placement=left | placement=right': 'min 0',
      },
      overflow: {
        '': 'hidden',
        'type=radio': 'visible',
      },
    },

    Scroll: {
      $: '> Bar > ScrollWrapper >',
      position: 'relative',
      display: 'block',
      overflow: {
        '': 'auto hidden',
        'placement=left | placement=right': 'hidden auto',
        'type=radio': 'visible',
      },
      scrollbar: 'none',
      flexGrow: 1,
      width: '100%',
      // Add padding/margin for radio type to allow shadow to render outside
      padding: {
        '': 0,
        'type=radio': '.5x',
      },
      margin: {
        '': 0,
        'type=radio': '-.5x',
      },
      // Multi-group fade with axis-neutral color tokens for smooth transitions.
      // Direction flips based on placement.
      fade: {
        '': '2x left #tabs-fade-start #black, 2x right #tabs-fade-end #black',
        'placement=left | placement=right':
          '2x top #tabs-fade-start #black, 2x bottom #tabs-fade-end #black',
      },
      // ##name outputs --name-color (literal CSS property name)
      transition:
        '##tabs-fade-start $tab-transition ease-in, ##tabs-fade-end $tab-transition ease-in',

      // Transition transparent color: opaque (no fade) -> transparent (fade visible)
      '#tabs-fade-start': {
        '': '#black',
        'fade-start': '#black.0',
      },
      '#tabs-fade-end': {
        '': '#black',
        'fade-end': '#black.0',
      },
    },

    TabList: mergeStyles(
      {
        $: '> Bar > ScrollWrapper > Scroll >',
        position: 'relative',
        display: 'grid',
        // `border-box` is required because we set `width: 100%` for vertical
        // placements AND apply padding. With the default `content-box`, the
        // TabList's outer box would be `100% + padding × 2` and overflow Scroll
        // horizontally — and the side selection indicator (positioned at
        // `right: 0` / `left: 0` of TabList) would land in that overflow region
        // and get clipped by Scroll's `overflow-x: hidden`.
        boxSizing: 'border-box',
        flow: {
          '': 'column',
          'placement=left | placement=right': 'row',
        },
        gridAutoColumns: {
          '': 'auto',
          'type=radio': '1fr',
        },
        gridAutoRows: {
          '': 'auto',
          'type=radio & (placement=left | placement=right)': '1fr',
        },
        gap: {
          '': 0,
          'type=default': '1x',
          // A chip's own fill marks its edges, so chips sit closer together.
          'type=chip': '.5x',
          'type=narrow': '2x',
          // Tabs stack vertically — collapse the gap so the strip reads as a
          // single column. `narrow` is coerced to `default` in vertical, but we
          // keep the rule defensive in case the styled element is consumed
          // directly with a `type=narrow` mod set.
          '(type=default | type=chip | type=narrow) & (placement=left | placement=right)':
            '$item-gap',
        },
        placeContent: 'start',
        overflow: 'visible',
        width: {
          '': 'max-content',
          'type=radio': '100%',
          'placement=left | placement=right': '100%',
        },
        height: {
          '': 'auto',
          'placement=left | placement=right': 'max-content',
        },
        // For vertical default/chip/narrow we apply `$tablist-padding` on ALL
        // sides (instead of only the parallel axis) so the breathing room around
        // the tabs (and their selection indicator, where the type draws one) can
        // be tuned via the `tabListPadding` prop — the same prop that controls
        // horizontal start/end padding.
        padding: {
          '': '0 $tablist-padding',
          'placement=left | placement=right': '$tablist-padding 0',
          '(type=default | type=chip | type=narrow) & (placement=left | placement=right)':
            '$tablist-padding',
        },

        // Default `$tablist-padding` per type. Vertical default/chip/narrow gets
        // the smaller `.5x` default since it applies to all four sides; the
        // `tabListPadding` prop overrides this via inline CSS variable.
        '$tablist-padding': {
          '': '0',
          'type=default | type=chip | type=narrow': '1x',
          '(type=default | type=chip | type=narrow) & (placement=left | placement=right)':
            '.5x',
        },
      },
      SEGMENTED_LIST_STYLES,
    ),

    // Size variable for actions (if ItemAction is used instead of TabsAction)
    $size: {
      '': '$size-md',
      'size=xsmall': '$size-xs',
      'size=small': '$size-sm',
      'size=medium': '$size-md',
      'size=large': '$size-lg',
      'size=xlarge': '$size-xl',
    },

    // Custom tiny scrollbar — positioned relative to ScrollWrapper. Switches
    // edges and dimensions based on placement; the driving CSS custom
    // properties come from `useTinyScrollbar.handleHTokens` / `handleVTokens`.
    Scrollbar: {
      $: '> Bar > ScrollWrapper >',
      // It sits a device pixel in from the edge.
      '$scrollbar-inset': '1px',
      position: 'absolute',
      bottom: {
        '': '$scrollbar-inset',
        'placement=left | placement=right': 'auto',
      },
      top: {
        '': 'auto',
        'placement=left | placement=right': '$scrollbar-v-top',
      },
      left: {
        '': '$scrollbar-h-left',
        'placement=left | placement=right': 'auto',
      },
      right: {
        '': 'auto',
        'placement=left | placement=right': '$scrollbar-inset',
      },
      height: {
        '': '1ow',
        'placement=left | placement=right': '$scrollbar-v-height',
      },
      width: {
        '': '$scrollbar-h-width',
        'placement=left | placement=right': '1ow',
      },
      radius: 'round',
      fill: '#surface-text.35',
      opacity: {
        '': 0,
        'focused | scrolling': 1,
      },
      transition: 'opacity $scrollbar-transition',
      pointerEvents: 'none',
    },
  },
});

// =============================================================================
// Tab Button (extends Item)
// =============================================================================

// What every tab shares whatever its look: its shape, type scale, focus and
// rename rings and label layout. Its colors come on top, per element below.
const TAB_BASE_STYLES: Styles = {
  radius: {
    '': false,
    'type=default | type=chip': true,
    'type=narrow': 'top',
    'type=narrow & placement=bottom': 'bottom',
    'type=narrow & placement=left': 'left',
    'type=narrow & placement=right': 'right',
  },
  preset: {
    '': 't3m',
    'size=xsmall': 't4',
  },
  shadow: {
    '': '$selection-shadow',
    'focused & focus-visible':
      'inset 0 0 0 $ring-width #primary-accent-text, $selection-shadow',
    editing: 'inset 0 0 0 $ring-width #primary-accent-text, $selection-shadow',
  },
  outline: 'none',
  // oxlint-disable-next-line tasty/require-default-state -- extends Item's own gridTemplate map
  gridTemplate: {
    // Sized by content like a radio button, but the label column keeps a
    // zero minimum (as `Item`'s `1sf` does), so a tab given less room than
    // its title truncates it — and gets the auto tooltip — instead of
    // spilling the title out of the tab.
    'type=radio':
      '"icon prefix label suffix rightIcon actions" auto / max-content max-content minmax(0, max-content) max-content max-content max-content',
  },
  // File-type selection indicator: an inset shadow on the edge that faces
  // the panel area. Flips with placement so the highlight always sits on
  // the edge adjacent to the content.
  '$selection-shadow': {
    '': 'inset 0 0 0 0 #primary-accent-surface',
    'type=file & selected':
      'inset 0 (-1 * $tab-indicator-size) 0 0 #primary-accent-surface',
    'type=file & selected & placement=bottom':
      'inset 0 $tab-indicator-size 0 0 #primary-accent-surface',
    'type=file & selected & placement=left':
      'inset (-1 * $tab-indicator-size) 0 0 0 #primary-accent-surface',
    'type=file & selected & placement=right':
      'inset $tab-indicator-size 0 0 0 #primary-accent-surface',
    '!type=file': 'inset 0 0 0 0 #primary-accent-surface.0',
  },
  // Collapse horizontal padding for narrow type
  '$label-padding-left': {
    '': '$inline-padding',
    'has-start-content': 0,
    'type=narrow': 0,
  },
  '$label-padding-right': {
    '': '$inline-padding',
    'has-end-content': 0,
    'type=narrow': 0,
  },
  Label: {
    placeSelf: {
      '': 'center start',
      'type=radio': 'center start',
      'type=radio & !has-prefix & !has-suffix & !has-icon & !has-right-icon':
        'center',
    },
  },
  Actions: {
    transition: false,
  },
};

// The colors of the `default`, `narrow`, `file` and `radio` tabs. A radio tab
// is a segment of the control `Radio.Tabs` shares: its look comes from
// `segmented-styles.ts`, merged in after the tab's own styles.
const TAB_ELEMENT_STYLES = mergeStyles(
  TAB_BASE_STYLES,
  {
    // Tab colors read current tokens, not the legacy aliases that point at them
    // (`#dark-02`, `#primary-text`, `#primary`). Root resolves an alias once, on
    // the page root, so a caller re-declaring the current token on `Tabs` would
    // never reach it. The contract is under "Theming" in `Tabs.docs.mdx`.
    color: {
      '': '#surface-text-soft',
      'type=narrow & (hovered & !selected)': '#primary-accent-text',
      '(type=default | type=narrow) & selected': '#primary-accent-text',
      disabled: '#disabled-surface-text',
    },
    fill: {
      '': '#clear',
      'hovered & !type=narrow': '#surface-text.03',
      'type=file': '#surface-3',
      'type=file & hovered': '#surface-3.5',
      'type=file & selected': '#surface',
      // Spring-load hint: a widget is hovering this tab and it is about to open.
      'drop-pending': '#primary-accent-surface.10',
    },
    border: {
      '': '#clear',
      'type=file': '0 #clear',
    },
  },
  SEGMENTED_SEGMENT_STYLES,
  // The spring-load hint stays above the segment's own fill.
  { fill: { 'drop-pending': '@inherit' } },
);

// A chip tab declares no colors: it is an `Item` of type `item`
// (`TabButton.tsx`), so that theme's fill and label mark it hovered, pressed
// and selected, as they mark a menu row. No accent underline, no accent label.
// `NavTabs` items wear the same look, so it lives in one place.
export const CHIP_TAB_ELEMENT_STYLES = mergeStyles(TAB_BASE_STYLES, {
  // Spring-load hint, added on top of the `item` theme's fill.
  // oxlint-disable-next-line tasty/require-default-state -- extends the theme's fill map
  fill: { 'drop-pending': '#primary-accent-surface.10' },
});

export const TabElement = tasty(Item, {
  as: 'button',
  styles: TAB_ELEMENT_STYLES,
});

export const ChipTabElement = tasty(Item, {
  as: 'button',
  styles: CHIP_TAB_ELEMENT_STYLES,
});

// =============================================================================
// Tab Container (wrapper for tab + actions)
// =============================================================================

export const TabContainer = tasty({
  styles: {
    position: 'relative',
    display: 'grid',
    margin: {
      '': 0,
      // Horizontal strip: .5x top/bottom is the space outside the tabs. For
      // `default` it is also the gap to the bottom-edge indicator (which sits
      // at `bottom: 0` of TabList); `chip` draws no indicator but keeps it.
      'type=default | type=chip': '.5x 0',
      // Vertical strip: the breathing room around the tabs (and the gap from
      // the side indicator, for `default`) is provided by the TabList's own
      // `.5x` padding — don't add per-tab horizontal margin on top of it.
      '(type=default | type=chip) & (placement=left | placement=right)': 0,
    },
    border: {
      '': 0,
      'type=file': 'right',
      'type=file & (placement=left | placement=right)': 'bottom',
    },
    cursor: {
      '': 'default',
      draggable: 'grab',
      dragging: 'grabbing',
    },
  },
});

// =============================================================================
// Drop Indicator for Drag-and-Drop
// Geometry flips based on placement: a vertical bar between horizontal tabs,
// a horizontal bar between vertical tabs. `before`/`after` mods come from
// `TabDropIndicator` and decide which edge inset is applied.
// =============================================================================

export const DropIndicatorElement = tasty({
  styles: {
    zIndex: 10,
    position: 'absolute',
    pointerEvents: 'none',
    opacity: {
      '': 0,
      'drop-target': 1,
    },
    fill: '#primary-accent-surface',
    width: {
      '': '.5x',
      'placement=left | placement=right': 'auto',
    },
    height: {
      '': 'auto',
      'placement=left | placement=right': '.5x',
    },
    top: {
      '': 0,
      'placement=left | placement=right': 'auto',
      '(placement=left | placement=right) & before': '-.25x',
    },
    bottom: {
      '': 0,
      'placement=left | placement=right': 'auto',
      '(placement=left | placement=right) & after': '-.25x',
    },
    left: {
      '': 'auto',
      'before & !(placement=left | placement=right)': '-.25x',
      'placement=left | placement=right': 0,
    },
    right: {
      '': 'auto',
      'after & !(placement=left | placement=right)': '-.25x',
      'placement=left | placement=right': 0,
    },
  },
});

// =============================================================================
// Tab Selection Indicator (for default/narrow type)
// Position flips with placement; the measured offset and length along the tab
// axis arrive as `$indicator-start` / `$indicator-size` tokens from
// `useTabIndicator` in `Tabs.tsx` (left/width for horizontal, top/height for
// vertical).
// =============================================================================

export const TabIndicatorElement = tasty({
  styles: {
    position: 'absolute',
    bottom: {
      '': '0',
      'placement=bottom | placement=left | placement=right': 'auto',
    },
    top: {
      '': 'auto',
      'placement=bottom': '0',
      'placement=left | placement=right': '$indicator-start',
    },
    left: {
      '': '$indicator-start',
      'placement=left': 'auto',
      'placement=right': '0',
    },
    right: {
      '': 'auto',
      'placement=left': '0',
    },
    height: {
      '': '$tab-indicator-size',
      'placement=left | placement=right': '$indicator-size',
    },
    width: {
      '': '$indicator-size',
      'placement=left | placement=right': '$tab-indicator-size',
    },
    fill: '#primary-accent-surface',
    // Transition all four properties unconditionally — only the two relevant
    // ones change per render, the others stay constant.
    transition:
      'left $tab-transition ease-in-out, width $tab-transition ease-in-out, top $tab-transition ease-in-out, height $tab-transition ease-in-out',
    pointerEvents: 'none',
  },
});

// =============================================================================
// Tab Panel
// =============================================================================

export const TabPanelElement = tasty({
  as: 'section',
  styles: {
    display: 'contents',
    hide: {
      '': true,
      active: false,
    },
  },
});
