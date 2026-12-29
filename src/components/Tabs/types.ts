import type { OuterStyleProps, Styles } from '@tenphi/tasty';
import type { ReactNode } from 'react';
import type { ComponentBaseProps } from '../../utils/component-base-props';
import type { CubeItemProps, ItemGridActionsProps } from '../Item/Item';
import type { CubeItemActionProps } from '../ItemAction/ItemAction';
import type { CubeMenuProps } from '../Menu';

// =============================================================================
// Core Types
// =============================================================================

/** Visual appearance type for tabs */
export type TabType = 'default' | 'chip' | 'narrow' | 'file' | 'radio';

/**
 * Where the tab bar sits relative to its panels.
 * - `'top'` / `'bottom'` keep the bar horizontal.
 * - `'left'` / `'right'` switch it to a vertical strip.
 */
export type TabPlacement = 'top' | 'bottom' | 'left' | 'right';

/** Position for TabPicker and scroll arrows */
export type TabsActionPosition = 'prefix' | 'suffix';

/**
 * Tab size options.
 * Radio type only supports 'medium' | 'large' (mapped to smaller Item sizes).
 */
export type TabSize = 'xsmall' | 'small' | 'medium' | 'large';

/**
 * Size mapping for radio type tabs.
 * API sizes mapped to Item button sizes:
 * medium (default) -> xsmall (32px total), large -> medium (40px total).
 */
export const RADIO_SIZE_MAP: Record<'medium' | 'large', TabSize> = {
  medium: 'xsmall',
  large: 'medium',
};

/** How the tab `menu` is exposed alongside or instead of the overflow trigger. */
export type TabContextMenu = boolean | 'context-only';

// =============================================================================
// Shared Props Interfaces
// =============================================================================

/** Common props for panel rendering behavior */
export interface PanelBehaviorProps {
  /** If true, panel is rendered but hidden when not active. */
  prerender?: boolean;
  /** If true, once visited the panel stays in DOM. */
  keepMounted?: boolean;
}

/** Common props for QA attributes */
export interface QAProps {
  /** QA selector attribute. */
  qa?: string;
  /** Additional QA value attribute. */
  qaVal?: string;
}

// =============================================================================
// Tab Style Props
// =============================================================================

/** Props from CubeItemProps that don't apply to Tab */
type OmittedItemProps =
  | 'id' // Tab has its own id as Key type
  | 'type' // Type is decided at the Tabs level, never per-tab
  | 'size' // Tab has its own TabSize
  | 'theme' // Tabs have internal theming
  | 'element' // Tabs own their slot names
  | 'shape' // Tabs have internal shape logic
  | 'description' // Tabs don't have descriptions
  | 'descriptionPlacement'
  | 'descriptionProps'
  | 'hotkeys' // Tabs have their own keyboard navigation
  | 'keyboardShortcutProps'
  | 'labelProps' // Tabs use title prop instead
  | 'labelRef'
  | 'level' // Tabs don't use heading levels
  | 'highlight' // Tabs don't use highlighting
  | 'highlightCaseSensitive'
  | 'highlightStyles'
  | 'variant' // Tabs have internal variant logic
  | 'htmlType' // Tab is always a button
  | 'isSelected' // Handled internally by state
  | 'preserveActionsSpace' // Set internally in TabButton
  | 'hiddenActionsSpace' // Set internally in TabButton
  | 'disableActionsFocus' // Not used in Tab
  | 'actions' // Tab has its own actions definition
  | 'autoHideActions' // Tab has its own autoHideActions
  | ItemGridActionsProps // A tab's actions run is a sibling of the tab button
  | 'insideWrapper' // Internal Item wrapper prop
  | 'showActions' // Internal Item wrapper prop
  | 'skipActionsWidthTransition'; // Internal Item wrapper prop

/** Common styling props for tabs - inherits style props from CubeItemProps */
export interface TabStyleProps extends Omit<CubeItemProps, OmittedItemProps> {
  /**
   * Tab size. Supports 'xsmall', 'small', 'medium', 'large'.
   * Radio type supports 'medium' (default, 32px) and 'large' (40px),
   * mapped to Item button sizes xsmall (24px) and medium (32px).
   */
  size?: TabSize;
  /** Whether to show actions only on hover. A device without hover always shows them. */
  autoHideActions?: boolean;
}

// =============================================================================
// Component Props
// =============================================================================

/** Cache key type - primitives only for reliable comparison */
export type CacheKeyValue = string | number | boolean | null | undefined;

export interface CubeTabsProps
  extends ComponentBaseProps, OuterStyleProps, PanelBehaviorProps {
  /** Controlled active tab key. When provided, component is controlled. */
  activeKey?: string;
  /** Initial active tab key for uncontrolled mode. */
  defaultActiveKey?: string;
  /**
   * Visual appearance type for tabs.
   * - `default` - Standard tabs with selection indicator below (default)
   * - `chip` - Same as default without the accent highlight: the selected tab
   *   is marked by a neutral fill, like a selected `Item`, with no indicator
   * - `narrow` - Same as default but with collapsed vertical padding on labels
   * - `file` - File-style tabs with border bottom highlight on selection, delimiter between tabs
   * - `radio` - Radio button style for tab selection
   * @default 'default'
   */
  type?: TabType;
  /**
   * Where the tab bar sits relative to its panels.
   * `'top'` / `'bottom'` keep the bar horizontal; `'left'` / `'right'`
   * switch it to a vertical strip. The selection indicator, scroll behavior,
   * fades, and per-type visuals all adapt automatically.
   * @default 'top'
   */
  placement?: TabPlacement;
  /**
   * Tab size. Supports 'xsmall', 'small', 'medium', 'large'.
   * Radio type supports 'medium' (default, 32px) and 'large' (40px),
   * mapped to Item button sizes xsmall (24px) and medium (32px).
   * @default 'medium'
   */
  size?: TabSize;
  /** Accessible label for the tab list. Defaults to "Tabs", translated. */
  label?: string;
  /** Content rendered before the tab list. */
  prefix?: ReactNode;
  /** Content rendered after the tab list. */
  suffix?: ReactNode;
  /** Callback when active tab changes. */
  onChange?: (key: string) => void;
  /** Callback when tab delete button is clicked. Presence enables delete buttons. */
  onDelete?: (key: string) => void;
  /** Callback when a tab title is changed. Enables title editing on tabs with isEditable. */
  onTitleChange?: (key: string, newTitle: string) => void;
  /**
   * Whether to show tab actions only on hover. A device without hover always
   * shows them. Can be overridden per-tab.
   */
  autoHideActions?: boolean;
  /**
   * Whether tabs are editable by default.
   * Can be overridden per-tab via Tab's isEditable prop.
   * @default false
   */
  isEditable?: boolean;
  /**
   * Default menu items for all tabs.
   * Can be overridden per-tab via Tab's menu prop.
   * Set to `null` on individual Tab to disable menu for that tab.
   */
  menu?: ReactNode;
  /**
   * Default props for the menu trigger button.
   * Can be overridden per-tab via Tab's menuTriggerProps prop.
   * @default { icon: <MoreIcon /> }
   */
  menuTriggerProps?: Partial<CubeItemActionProps>;
  /**
   * Default props passed to the Menu component.
   * Can be overridden per-tab via Tab's menuProps prop.
   */
  menuProps?: Partial<CubeMenuProps<object>>;
  /**
   * Context menu / overflow behavior for tab `menu` items.
   * - `false` (default) — overflow trigger only; no right-click menu
   * - `true` — overflow trigger and right-click menu
   * - `'context-only'` — right-click menu only; no overflow trigger. Inline close
   *   (`onDelete`) shows even when `menu` is non-empty, like tabs without a menu.
   * Can be overridden per-tab via Tab's contextMenu prop.
   * @default false
   */
  contextMenu?: TabContextMenu;
  /**
   * Callback when a menu action is triggered on any tab.
   * Called with the action key and the tab key.
   * Tab-level onAction is called first, then this.
   */
  onAction?: (action: string, tabKey: string) => void;
  /** Custom tasty styles for the tab bar container. */
  styles?: Styles;
  /** QA selector attribute. */
  qa?: string;
  /** Tab components or Tabs.List with Tabs.Panel. */
  children?: ReactNode;
  /**
   * Functional content renderer for optimized lazy evaluation.
   * When provided, panel content is only evaluated for the active tab,
   * while inactive tabs use cached content.
   */
  renderPanel?: (key: string) => ReactNode;
  /**
   * Cache keys for individual panels. Enables caching for specified panels.
   */
  panelCacheKeys?: Record<string | number, CacheKeyValue>;
  /**
   * Enable drag-and-drop tab reordering.
   * When a tab picker is shown (`showTabPicker`), reordering is automatically
   * enabled in the picker dropdown as well.
   * @default false
   */
  isReorderable?: boolean;
  /**
   * Controlled order of tab keys.
   * When provided, tabs are displayed in this order.
   */
  keyOrder?: string[];
  /**
   * Callback when tabs are reordered via drag-and-drop.
   */
  onReorder?: (newOrder: string[]) => void;
  /**
   * Whether to show a tab picker dropdown in the suffix area.
   * - `true` - always show the tab picker
   * - `false` - never show the tab picker (default)
   * - `'auto'` - show only when tabs overflow (has horizontal scroll)
   * @default false
   */
  showTabPicker?: boolean | 'auto';
  /**
   * Whether to show scroll arrow buttons in the suffix area.
   * - `true` - always show scroll arrows
   * - `false` - never show scroll arrows (default)
   * - `'auto'` - show only when tabs overflow (has horizontal scroll)
   * @default false
   */
  showScrollArrows?: boolean | 'auto';
  /**
   * Position of the tab picker dropdown.
   * - `'prefix'` - render in the prefix slot (before tab list)
   * - `'suffix'` - render in the suffix slot (after tab list)
   * @default 'suffix'
   */
  tabPickerPosition?: TabsActionPosition;
  /**
   * Position of the scroll arrow buttons.
   * - `'prefix'` - render in the prefix slot (before tab list)
   * - `'suffix'` - render in the suffix slot (after tab list)
   * @default 'suffix'
   */
  scrollArrowsPosition?: TabsActionPosition;
  /**
   * Visually hide the custom horizontal scrollbar in the tab list
   * and skip its tracking logic. Does not affect tab picker, scroll arrows,
   * or fade indicators — only the tiny scrollbar visual.
   * @default false
   */
  hideTabListScroll?: boolean;
  /**
   * Padding at the ends of the strip, as one value (e.g. `"2x"`). A horizontal
   * strip pads the start and end of the tab list and, for the `default` and
   * `chip` types, the start of the prefix slot and the end of the suffix slot.
   * A vertical strip pads the tab list only.
   */
  tabListPadding?: string;
  /** Custom tasty styles for the tab bar (Bar sub-element). */
  barStyles?: Styles;
  /** Custom tasty styles for the TabList sub-element. */
  tabListStyles?: Styles;
  /** Custom tasty styles for the Prefix sub-element. */
  prefixStyles?: Styles;
  /** Custom tasty styles for the Suffix sub-element. */
  suffixStyles?: Styles;
}

export interface CubeTabProps extends TabStyleProps, PanelBehaviorProps {
  /**
   * Unique identifier for the tab.
   * Auto-injected from the React `key` prop (converted to string).
   */
  id?: string;
  /**
   * Content displayed in the tab button. Optional for icon-only tabs
   * (`icon` / `rightIcon`). When omitted, provide an `aria-label` (and
   * typically a `tooltip`) so the tab has an accessible name.
   */
  title?: ReactNode;
  /** Panel content rendered when tab is active. */
  children?: ReactNode;
  /** Disables the tab (cannot be selected). */
  isDisabled?: boolean;
  /** Actions to render in the tab. Rendered before menu trigger if tab has menu. */
  actions?: ReactNode;
  /** Whether the tab title can be edited. Overrides the Tabs-level isEditable default. */
  isEditable?: boolean;
  /** Callback when this tab's title is changed. Overrides parent's onTitleChange. */
  onTitleChange?: (newTitle: string) => void;
  /**
   * Menu items to display in a dropdown menu on the tab.
   * Pass Menu.Item elements directly - they will be wrapped in a Menu internally.
   * Overrides the Tabs-level menu default. Set to `null` to disable menu.
   */
  menu?: ReactNode | null;
  /**
   * Props to customize the menu trigger button.
   * Overrides the Tabs-level menuTriggerProps default.
   */
  menuTriggerProps?: Partial<CubeItemActionProps>;
  /**
   * Props passed to the Menu component.
   * Overrides the Tabs-level menuProps default.
   */
  menuProps?: Partial<CubeMenuProps<object>>;
  /**
   * Context menu / overflow behavior. Same values as Tabs `contextMenu`.
   * Uses the same menu items as `menu` prop.
   * @default false
   */
  contextMenu?: TabContextMenu;
  /**
   * Callback when a menu action is triggered.
   * Called with the action key from Menu.Item.
   */
  onAction?: (action: string) => void;
}

export interface CubeTabPanelProps extends PanelBehaviorProps, QAProps {
  /**
   * Panel identifier. Must match a Tab's id.
   * Auto-injected from the React `key` prop (converted to string).
   */
  id?: string;
  /** Panel content. */
  children?: ReactNode;
  /** Custom tasty styles for the panel container. */
  styles?: Styles;
}

export interface CubeTabListProps extends QAProps {
  /** Tab components. */
  children?: ReactNode;
}

// =============================================================================
// Internal Types
// =============================================================================

/**
 * Internal representation of a parsed Tab.
 * Uses `content` instead of `children` to distinguish panel content.
 */
export interface ParsedTab extends Omit<CubeTabProps, 'id' | 'children'> {
  /** Tab key (always a string internally for React Aria compatibility) */
  key: string;
  /** Panel content extracted from Tab's children prop */
  content: ReactNode;
}

/**
 * Internal representation of a parsed TabPanel.
 */
export interface ParsedPanel extends Omit<
  CubeTabPanelProps,
  'id' | 'children'
> {
  /** Panel key (always a string internally for React Aria compatibility) */
  key: string;
  /** Panel content extracted from TabPanel's children prop */
  content: ReactNode;
}
