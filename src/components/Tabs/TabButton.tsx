import { useDescription } from '@react-aria/utils';
import {
  Children,
  cloneElement,
  isValidElement,
  ReactElement,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  useDraggableItem,
  useFocus,
  useFocusVisible,
  useHover,
  useTab,
} from 'react-aria';

import { useEvent } from '../../hooks/use-event';
import { useI18n } from '../../i18n/use-i18n';
import { CloseIcon } from '../../icons/CloseIcon';
import { MoreIcon } from '../../icons/MoreIcon';
import { omitComponentOwnedProps } from '../../utils/component-base-props';
import { mergeProps } from '../../utils/merge-props';
import { createMockDragState } from '../DraggableCollection/DraggableCollection';
import { CubeInlineInputRef, InlineInput } from '../InlineInput/InlineInput';
import { CubeItemActionProps, ItemAction } from '../ItemAction/ItemAction';
import { ItemActionsWrapper } from '../ItemActionsWrapper/ItemActionsWrapper';
import { isMenuKey, takeMenuKey } from '../Menu/context-menu-keys';
import { CubeMenuProps, Menu } from '../Menu/Menu';
import { MenuTrigger } from '../Menu/MenuTrigger';
import { useContextMenu } from '../Menu/use-context-menu';
import { getMenuLabel } from '../TableBase/row-menu';

import { useBoardDragActive } from './BoardDragActiveProvider';
import { POPOVER_PLACEMENT_BY_TABS_PLACEMENT } from './popover-placement';
import { followTabInStrip, scrollTabIntoStrip } from './scroll-tab-into-strip';
import { ChipTabElement, TabContainer, TabElement } from './styled';
import { TabDropIndicator } from './TabDropIndicator';
import { useTabsContext } from './TabsContext';
import { ParsedTab, RADIO_SIZE_MAP, TabPlacement } from './types';

import type { Key, Node } from '@react-types/shared';
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react';
import type { DraggableCollectionState } from 'react-stately';

// =============================================================================
// Event handlers that keep a press on an action from reaching the tab container
// =============================================================================

// The container's drag starts on a press (`pointerdown`). A release must reach
// the document: React Aria ends a touch press there, and without it a tap on
// an action (the menu trigger, the close button) ends as a miss.
const ACTIONS_EVENT_HANDLERS = {
  onClick: (e: MouseEvent) => e.stopPropagation(),
  onPointerDown: (e: PointerEvent) => e.stopPropagation(),
  onMouseDown: (e: MouseEvent) => e.stopPropagation(),
  onKeyDown: (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.stopPropagation();
    }
  },
};

// Inherit the tab button's pointer cursor — InlineInput's default `cursor: text`
// hover hint is misleading inside a clickable tab.
const INLINE_INPUT_STYLES = { cursor: 'inherit' } as const;

// How long a dragged board widget must hover a tab header before that tab
// spring-loads (opens). Long enough to avoid accidental switches while crossing
// tabs, short enough to feel responsive.
const SPRING_LOAD_DELAY = 500;

// =============================================================================
// Menu Processing Utilities
// =============================================================================

interface MenuItemLikeProps {
  children?: ReactNode;
  isDisabled?: boolean;
  theme?: string;
}

/**
 * Extracts the raw key from a React element, stripping the ".$" prefix
 * that React adds via Children.map/toArray.
 */
function getRawKey(element: ReactElement): string | null {
  if (element.key == null) return null;
  const keyStr = String(element.key);
  return keyStr.startsWith('.$') ? keyStr.slice(2) : keyStr;
}

/**
 * Process menu items for predefined action keys (rename, delete).
 * Auto-adds labels and disables items when requirements aren't met.
 */
function processMenuItems(
  children: ReactNode,
  effectiveIsEditable: boolean,
  isDeletable: boolean,
): ReactNode {
  // Use Children.forEach instead of Children.toArray to avoid React prepending
  // ".$" to element keys, which breaks selectedKeys matching in Menu.
  const result: ReactNode[] = [];

  Children.forEach(children, (child) => {
    if (!isValidElement(child)) {
      result.push(child);
      return;
    }

    const childKey = getRawKey(child);
    const childProps = child.props as MenuItemLikeProps;

    // Handle predefined action keys
    if (childKey === 'rename') {
      result.push(
        cloneElement(child as ReactElement<MenuItemLikeProps>, {
          children: childProps.children ?? 'Rename',
          isDisabled: childProps.isDisabled ?? !effectiveIsEditable,
        }),
      );
      return;
    }
    if (childKey === 'delete') {
      result.push(
        cloneElement(child as ReactElement<MenuItemLikeProps>, {
          children: childProps.children ?? 'Delete',
          theme: childProps.theme ?? 'danger',
          isDisabled: childProps.isDisabled ?? !isDeletable,
        }),
      );
      return;
    }

    // Recursively process Menu.Section children
    if (childProps.children && typeof childProps.children !== 'string') {
      result.push(
        cloneElement(child as ReactElement<MenuItemLikeProps>, {
          children: processMenuItems(
            childProps.children,
            effectiveIsEditable,
            isDeletable,
          ),
        }),
      );
      return;
    }

    result.push(child);
  });

  return result;
}

/**
 * Check if menu children is empty (null, undefined, or empty fragment)
 */
function isMenuEmpty(menu: ReactNode): boolean {
  if (menu === null || menu === undefined) return true;
  const children = Children.toArray(menu);
  return children.length === 0;
}

// =============================================================================
// TabButton Props
// =============================================================================

export interface TabButtonProps {
  /** React Aria collection item */
  item: Node<object>;
  /** Parsed tab data */
  tabData: ParsedTab;
  /** Whether this is the last tab (for drop indicator) */
  isLastTab?: boolean;
  /**
   * Whether a tabpanel renders for this tab. Without one, `aria-controls` is
   * dropped: it would name an id nothing on the page has.
   * @default true
   */
  hasPanel?: boolean;
}

/**
 * The names of a tab's `⋮` and of its context menu, which takes the `⋮`'s. A
 * visible label names the `⋮` by itself, and `ItemAction` names an icon-only
 * one after its tooltip, so the default replaces neither.
 */
function getMenuLabels(
  { 'aria-label': ariaLabel, children, tooltip }: Partial<CubeItemActionProps>,
  menuProps: Partial<CubeMenuProps<object>>,
  defaultLabel: string,
) {
  const tooltipTitle = typeof tooltip === 'object' ? tooltip?.title : tooltip;
  const label = [ariaLabel, children, tooltipTitle, defaultLabel].find(
    (name) => name && typeof name === 'string',
  ) as string;

  return {
    triggerLabel: children ? ariaLabel : label,
    contextMenuLabel: getMenuLabel(menuProps, label),
  };
}

/** The same tooltip, kept mounted but unable to open. */
function disableTooltip(tooltip: ParsedTab['tooltip']): ParsedTab['tooltip'] {
  if (typeof tooltip === 'string') return { title: tooltip, isDisabled: true };
  if (tooltip && typeof tooltip === 'object') {
    return { ...tooltip, isDisabled: true };
  }

  return tooltip;
}

/**
 * What describes a tab: its own description, then the keys that move it, while
 * it can move.
 */
function useTabDescription(
  ownDescribedBy: string | undefined,
  canDrag: boolean,
  tabCount: number,
  placement: TabPlacement,
) {
  const { t } = useI18n();
  const hint =
    placement === 'left' || placement === 'right'
      ? t(
          'tabs.moveHintVertical',
          'Press Alt + Up Arrow or Down Arrow to move this tab.',
        )
      : t(
          'tabs.moveHintHorizontal',
          'Press Alt + Left Arrow or Right Arrow to move this tab.',
        );

  const { 'aria-describedby': hintId } = useDescription(
    canDrag && tabCount > 1 ? hint : undefined,
  );

  return [ownDescribedBy, hintId].filter(Boolean).join(' ') || undefined;
}

// =============================================================================
// TabButton Component
// =============================================================================

/**
 * Individual tab button component.
 *
 * Uses TabsContext to access shared props, dramatically reducing prop drilling.
 * Handles:
 * - Tab selection and keyboard navigation
 * - Inline title editing
 * - Menu and context menu
 * - Drag-and-drop reordering
 * - Focus and hover states
 */
export function TabButton({
  item,
  tabData,
  isLastTab,
  hasPanel = true,
}: TabButtonProps) {
  const { t } = useI18n();
  const editTabTitleLabel = t('tabs.editTabTitle', 'Edit tab title');

  // Get shared context
  const {
    state,
    listState,
    type,
    size,
    placement,
    autoHideActions: parentAutoHideActions,
    isEditable: parentIsEditable,
    menu: parentMenu,
    menuLabel: defaultMenuLabel,
    menuTriggerProps: parentMenuTriggerProps,
    menuProps: parentMenuProps,
    contextMenu: parentContextMenu,
    onAction: parentOnAction,
    onDelete,
    dragState,
    dropState,
    editingKey,
    startEditing,
    submitEditing,
    cancelEditing,
  } = useTabsContext();

  const ref = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inlineInputRef = useRef<CubeInlineInputRef>(null);
  const { tabProps: ariaTabProps } = useTab({ key: item.key }, listState, ref);
  // React Aria points the selected tab at `<id>-tabpanel-<key>` whether or not
  // a panel renders. Navigation-only tabs have none, so the link would dangle.
  const { 'aria-controls': _ariaControls, ...tabPropsWithoutControls } =
    ariaTabProps;
  const tabProps = hasPanel ? ariaTabProps : tabPropsWithoutControls;

  // Drag-and-drop support - only enable when both states are provided
  const isDraggable = !!dragState && !!dropState;

  // useDraggableItem must be called unconditionally (Rules of Hooks)
  // When dragState is undefined, we pass a minimal mock state to satisfy the hook
  const mockDragState = useMemo(
    () => createMockDragState(state.collection, state.selectionManager),
    [state.collection, state.selectionManager],
  );

  const dragResult = useDraggableItem(
    { key: item.key },
    dragState ?? mockDragState,
  );
  // React Aria describes the tab's container, which never has focus, by a key
  // that starts no drag there. The tab itself is described below instead.
  const { 'aria-describedby': _dragDescription, ...dragProps } =
    dragResult.dragProps;
  const effectiveDragProps: typeof dragProps = isDraggable ? dragProps : {};
  const isDragging = isDraggable && dragState.isDragging(item.key);

  // Controlled state for menu trigger (enables keyboard opening with Shift+F10)
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Hover, focus, and focus-visible state handling
  const { hoverProps, isHovered } = useHover({});
  const [isFocused, setIsFocused] = useState(false);
  const { focusProps } = useFocus({ onFocusChange: setIsFocused });
  const { isFocusVisible } = useFocusVisible();

  // Suppress focus-visible when restoring focus after editing
  const [suppressFocusVisible, setSuppressFocusVisible] = useState(false);
  const effectiveFocusVisible = isFocusVisible && !suppressFocusVisible;

  const isActive = state.selectedKey === item.key;
  const isDisabled = state.disabledKeys.has(item.key);
  const isDeletable = !!onDelete;
  const describedBy = useTabDescription(
    tabData['aria-describedby'],
    !!effectiveDragProps.draggable,
    state.collection.size,
    placement,
  );
  const isEditing = editingKey === item.key;

  // Spring-load: when a `BoardDragActiveProvider` reports a widget drag,
  // hovering an inactive tab header for a moment opens it, so the user
  // can drop the widget into (or move it between) tabs. This relies on the
  // board's drag not capturing the pointer and its dragged widget being
  // `pointer-events: none` (see `BoardDragActiveProvider`), so the tab header
  // still receives native pointer enter/leave during the drag. `false` outside
  // a provider, so nothing changes.
  const isBoardDragActive = useBoardDragActive();
  const [isDropPending, setIsDropPending] = useState(false);
  const springLoadTimerRef = useRef<number | null>(null);

  const clearSpringLoad = useEvent(() => {
    if (springLoadTimerRef.current != null) {
      clearTimeout(springLoadTimerRef.current);
      springLoadTimerRef.current = null;
    }
    setIsDropPending(false);
  });

  const handleSpringLoadEnter = useEvent(() => {
    if (!isBoardDragActive || isActive || isDisabled) return;
    if (springLoadTimerRef.current != null) return;
    setIsDropPending(true);
    springLoadTimerRef.current = window.setTimeout(() => {
      springLoadTimerRef.current = null;
      setIsDropPending(false);
      state.setSelectedKey(item.key);
    }, SPRING_LOAD_DELAY);
  });

  // Cancel any pending spring-load when the drag ends (or the tab unmounts), so
  // a stale timer can never switch tabs after the drop.
  useEffect(() => {
    if (!isBoardDragActive) clearSpringLoad();
    return clearSpringLoad;
  }, [isBoardDragActive, clearSpringLoad]);

  // Compute effective values - Tab-level overrides Tabs-level.
  // Icon-only tabs (no `title`) have nothing to rename, so editing is disabled.
  const effectiveIsEditable =
    (tabData.isEditable ?? parentIsEditable ?? false) && tabData.title != null;
  const effectiveMenu =
    tabData.menu === null ? null : (tabData.menu ?? parentMenu);
  const effectiveMenuTriggerProps: Partial<CubeItemActionProps> = {
    ...parentMenuTriggerProps,
    ...tabData.menuTriggerProps,
  };
  const effectiveMenuProps: Partial<CubeMenuProps<object>> = {
    ...parentMenuProps,
    ...tabData.menuProps,
  };
  // Right after the two objects: with a hook in between, React Compiler stops
  // keeping them, and every `⋮` renders with its tab.
  const { triggerLabel, contextMenuLabel } = getMenuLabels(
    effectiveMenuTriggerProps,
    effectiveMenuProps,
    defaultMenuLabel,
  );
  const effectiveContextMenu =
    tabData.contextMenu ?? parentContextMenu ?? false;
  const effectiveType = type ?? 'default';

  const contextMenuEnabled =
    effectiveContextMenu === true || effectiveContextMenu === 'context-only';
  const contextMenuOnly = effectiveContextMenu === 'context-only';

  // Inline close when no menu, or context-only (no overflow trigger)
  const showDeleteButton =
    isDeletable && (isMenuEmpty(effectiveMenu) || contextMenuOnly);

  // Process menu items for auto-labels and disabled states
  const processedMenu =
    effectiveMenu && !isMenuEmpty(effectiveMenu)
      ? processMenuItems(effectiveMenu, effectiveIsEditable, isDeletable)
      : null;

  const itemKeyStr = String(item.key);

  const handleDelete = useEvent(() => {
    onDelete?.(itemKeyStr);
  });

  const titleString =
    typeof tabData.title === 'string' ? tabData.title : itemKeyStr;

  const handleStartEditing = useEvent(() => {
    if (!effectiveIsEditable || isDisabled) return;
    startEditing(itemKeyStr, titleString);
  });

  // Return focus to the tab button, without a focus ring, when the edit ended
  // inside the tab (Enter or Escape in the input). An edit that ended because
  // focus moved away (Tab, a click or a tap elsewhere) leaves focus where the
  // user put it: by now the input has blurred, so focus is not in the tab.
  const restoreFocusAfterEditing = () => {
    const button = ref.current;
    const active = button?.ownerDocument.activeElement;

    if (!button?.parentElement?.contains(active ?? null)) return;

    setSuppressFocusVisible(true);
    button.focus();
  };

  const handleSubmitEditing = useEvent((newTitle: string) => {
    submitEditing(itemKeyStr, newTitle, tabData.onTitleChange);
    restoreFocusAfterEditing();
  });

  const handleCancelEditing = useEvent(() => {
    cancelEditing();
    restoreFocusAfterEditing();
  });

  const handleEditingChange = useEvent((editing: boolean) => {
    if (editing && !isEditing) {
      handleStartEditing();
    }
  });

  // Handle menu actions - predefined actions first, then callbacks
  const handleMenuAction = useEvent((action: Key) => {
    // Strip the ".$" prefix that React adds via Children.toArray/map
    const actionStr = String(action);
    const normalizedAction = actionStr.startsWith('.$')
      ? actionStr.slice(2)
      : actionStr;

    // Handle predefined actions first (only if requirements are met)
    // The rename input claims focus through its own `<FocusScope autoFocus>`,
    // inside the press, as iOS needs to open the keyboard. The closing Menu
    // no longer takes focus back to its trigger once an action has moved it
    // (see `MenuTrigger`), and the tab list leaves focus in the input (see
    // `Tabs`), so no refocus pass is needed.
    if (normalizedAction === 'rename' && effectiveIsEditable) {
      inlineInputRef.current?.startEditing();
    }
    if (normalizedAction === 'delete' && isDeletable) {
      onDelete?.(itemKeyStr);
    }
    // Call Tab-level onAction first (with normalized action)
    tabData.onAction?.(normalizedAction);
    // Then call Tabs-level onAction with tab key (with normalized action)
    parentOnAction?.(normalizedAction, itemKeyStr);
  });

  const menuElement = processedMenu ? (
    <Menu {...effectiveMenuProps} onAction={handleMenuAction}>
      {processedMenu}
    </Menu>
  ) : null;

  // Menus follow the same axis-aware popover rule as TabPicker so they always
  // open toward the panel area instead of past the bar's outer edge.
  const menuPopoverPlacement = POPOVER_PLACEMENT_BY_TABS_PLACEMENT[placement];

  const contextMenu = useContextMenu<HTMLDivElement, CubeMenuProps<object>>(
    Menu,
    { placement: menuPopoverPlacement },
    {
      ...effectiveMenuProps,
      'aria-label': contextMenuLabel,
      onAction: handleMenuAction,
      children: processedMenu,
    },
  );

  // Keyboard handler for accessibility shortcuts (WAI-ARIA Tabs Pattern)
  const handleKeyDown = useEvent((e: KeyboardEvent) => {
    // Reset focus-visible suppression on any keyboard interaction
    if (suppressFocusVisible) {
      setSuppressFocusVisible(false);
    }

    // F2 to start editing (standard rename shortcut)
    if (e.key === 'F2' && effectiveIsEditable && !isDisabled) {
      e.preventDefault();
      e.stopPropagation();
      inlineInputRef.current?.startEditing();
    }

    // Shift+F10 and the Menu key open the menu (the context-menu shortcuts),
    // except while the title is edited: they belong to its text field then.
    if (isMenuKey(e) && processedMenu && !isEditing) {
      takeMenuKey(e);
      e.stopPropagation();
      if (contextMenuOnly) {
        contextMenu.open();
      } else {
        setIsMenuOpen(true);
      }
    }

    // Delete key for direct tab deletion (ARIA Tabs pattern optional feature)
    // Skip when editing to allow normal text editing operations
    if (
      (e.key === 'Delete' || e.key === 'Backspace') &&
      isDeletable &&
      !isEditing
    ) {
      e.preventDefault();
      onDelete?.(itemKeyStr);
    }
  });

  const mods = {
    type: effectiveType,
    segmented: effectiveType === 'radio',
    placement,
    active: isActive,
    deletable: isDeletable,
    disabled: isDisabled,
    editing: isEditing,
    hovered: isHovered,
    focused: isFocused,
    'focus-visible': effectiveFocusVisible,
    draggable: isDraggable,
    dragging: isDragging,
    'drop-pending': isDropPending,
    ...tabData.mods,
  };

  const keepActiveTabInStrip = useEvent(() => {
    if (ref.current) scrollTabIntoStrip(ref.current, placement);
  });

  // Scroll the strip to the active tab, and keep it there while it settles. The
  // mount commit lays a tab out before its actions run is measured, so it grows
  // by the run's width a frame later: a tab scrolled into view at its first
  // size can end up past the strip's edge. So the strip follows the active tab
  // until the user takes over, and again whenever a tab becomes active.
  useEffect(() => {
    const tab = ref.current;

    if (!tab || !isActive) return;

    keepActiveTabInStrip();

    return followTabInStrip(tab, keepActiveTabInStrip);
  }, [isActive, keepActiveTabInStrip]);

  // Overflow trigger (hidden in context-only mode)
  const menuAction =
    menuElement && !contextMenuOnly ? (
      <MenuTrigger
        isOpen={isMenuOpen}
        placement={menuPopoverPlacement}
        onOpenChange={setIsMenuOpen}
      >
        <ItemAction
          tabIndex={-1}
          icon={<MoreIcon />}
          {...effectiveMenuTriggerProps}
          aria-label={triggerLabel}
        />
        {menuElement}
      </MenuTrigger>
    ) : null;

  // Build delete button (only shown when no menu)
  const deleteAction = showDeleteButton ? (
    <ItemAction
      tabIndex={-1}
      icon={<CloseIcon />}
      tooltip={t('tabs.close', 'Close')}
      onPress={handleDelete}
    />
  ) : null;

  // Order: custom actions → menu trigger → delete button
  const actions =
    tabData.actions || menuAction || deleteAction ? (
      <>
        {tabData.actions}
        {menuAction}
        {deleteAction}
      </>
    ) : undefined;

  // Determine effective size
  const effectiveSize = tabData.size ?? size ?? 'medium';
  const itemSize =
    effectiveType === 'radio'
      ? RADIO_SIZE_MAP[effectiveSize === 'large' ? 'large' : 'medium']
      : effectiveSize;

  // A chip tab takes the `item` theme's colors; every other tab paints its own
  // over `clear` (see `styled.ts`).
  const isChipType = effectiveType === 'chip';
  const itemType = isChipType ? 'item' : 'clear';
  const TabItemElement = isChipType ? ChipTabElement : TabElement;

  // Determine shape - file type uses sharp edges
  const isFileType = effectiveType === 'file';
  const itemShape = isFileType ? 'sharp' : undefined;

  // Determine autoHideActions - tab-level overrides parent-level
  const effectiveAutoHideActions =
    tabData.autoHideActions ?? parentAutoHideActions;

  // Extract tab-specific props and pass through the rest (style props) to the Item
  const {
    title: _title,
    content: _content,
    key: _key,
    isDisabled: _isDisabled,
    prerender: _prerender,
    keepMounted: _keepMounted,
    size: _size,
    actions: _actions,
    autoHideActions: _autoHideActions,
    isEditable: _isEditable,
    onTitleChange: _onTitleChange,
    menu: _menu,
    menuTriggerProps: _menuTriggerProps,
    menuProps: _menuProps,
    contextMenu: _contextMenu,
    onAction: _onAction,
    tooltip: tabTooltip,
    qa,
    qaVal,
    styles,
    ...itemStyleProps
  } = tabData;

  // Render title with editing support if editable
  // Override InlineInput's default `cursor: text` hover hint — in Tabs the
  // title sits inside a clickable tab, so a text caret cursor is misleading.
  //
  // When the title is a plain string we let InlineInput render it directly,
  // which lets the optimistic display kick in (avoids flicker if the parent's
  // `onTitleChange` updates the source asynchronously, e.g. inside a RAF).
  // For ReactNode titles (icons, badges, ...), preserve the original node.
  //
  // For editable tabs with a string title, route the tab's `tooltip` prop
  // through InlineInput so it owns the truncation + tooltip behaviour (and we
  // pass `tooltip={false}` to `TabElement` below to avoid double tooltips).
  // InlineInput shows no tooltip over a custom display, so a ReactNode title
  // keeps its tooltip on `TabElement`. It is disabled rather than dropped while
  // the title is edited: dropping it would unwrap the tab, remounting it just
  // as editing starts.
  const renderTitleDisplay =
    typeof tabData.title === 'string' ? undefined : () => tabData.title;
  const tabElementTooltip = !effectiveIsEditable
    ? tabTooltip
    : !renderTitleDisplay
      ? false
      : isEditing
        ? disableTooltip(tabTooltip)
        : tabTooltip;
  const titleContent = effectiveIsEditable ? (
    <InlineInput
      ref={inlineInputRef}
      value={titleString}
      isEditing={isEditing}
      isDisabled={isDisabled}
      keyboardActivation={false}
      aria-label={editTabTitleLabel}
      styles={INLINE_INPUT_STYLES}
      renderDisplay={renderTitleDisplay}
      tooltip={tabTooltip ?? true}
      onEditingChange={handleEditingChange}
      onSubmit={handleSubmitEditing}
      onCancel={handleCancelEditing}
    />
  ) : (
    tabData.title
  );

  // Use the hook's targetRef when context menu is enabled
  const effectiveContainerRef =
    contextMenuEnabled && processedMenu ? contextMenu.targetRef : containerRef;

  // ARIA: indicate popup menu presence
  const ariaProps = processedMenu ? { 'aria-haspopup': 'menu' as const } : {};

  // Mods for TabContainer
  const containerMods = {
    ...mods,
    'auto-hide-actions': effectiveAutoHideActions,
  };

  return (
    <TabContainer
      ref={effectiveContainerRef}
      data-size={itemSize}
      mods={containerMods}
      {...effectiveDragProps}
    >
      {/* Drop indicator before this tab */}
      {isDraggable && dropState && (
        <TabDropIndicator
          target={{ type: 'item', key: item.key, dropPosition: 'before' }}
          dropState={dropState}
          position="before"
        />
      )}
      <ItemActionsWrapper
        preserveActionsSpace
        // The active tab keeps its actions on show. Everywhere else the wrapper
        // reveals them on hover or focus, which is the same set of triggers the
        // hand-rolled run used, minus the `active` case it had to spell out in
        // CSS because it had no way to ask for it.
        autoHideActions={effectiveAutoHideActions && !isActive}
        type={itemType}
        theme="default"
        size={itemSize}
        isDisabled={isDisabled}
        mods={mods}
        actions={actions}
        // The container carries the drag handlers, so a press on an action would
        // start a drag if it were allowed to reach it.
        actionsProps={ACTIONS_EVENT_HANDLERS}
      >
        {({ showActions, skipActionsWidthTransition }) => (
          <TabItemElement
            insideWrapper
            hiddenActionsSpace="preserve"
            showActions={showActions}
            skipActionsWidthTransition={skipActionsWidthTransition}
            autoHideActions={effectiveAutoHideActions}
            as="button"
            // A tab switches panels; inside a form it must not submit it.
            htmlType="button"
            {...mergeProps(tabProps, hoverProps, focusProps, {
              onKeyDown: handleKeyDown,
              onPointerEnter: handleSpringLoadEnter,
              onPointerLeave: clearSpringLoad,
            })}
            {...ariaProps}
            {...omitComponentOwnedProps(itemStyleProps)}
            aria-describedby={describedBy}
            ref={ref}
            qa={qa ?? `Tab-${String(item.key)}`}
            qaVal={qaVal}
            styles={styles}
            mods={mods}
            isSelected={isActive}
            isDisabled={isDisabled}
            // The arrow keys reach a disabled tab, so it keeps its focus.
            keepFocusWhenDisabled
            size={itemSize}
            type={itemType}
            shape={itemShape}
            actions={actions ? true : undefined}
            tooltip={tabElementTooltip}
          >
            {titleContent}
          </TabItemElement>
        )}
      </ItemActionsWrapper>
      {contextMenuEnabled && processedMenu && contextMenu.rendered}
      {/* Drop indicator after the last tab */}
      {isDraggable && dropState && isLastTab && (
        <TabDropIndicator
          target={{ type: 'item', key: item.key, dropPosition: 'after' }}
          dropState={dropState}
          position="after"
        />
      )}
    </TabContainer>
  );
}
