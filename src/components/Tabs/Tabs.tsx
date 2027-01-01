import { mergeStyles, OUTER_STYLES } from '@tenphi/tasty';
import {
  Children,
  ForwardedRef,
  forwardRef,
  ForwardRefExoticComponent,
  isValidElement,
  ReactElement,
  ReactNode,
  RefAttributes,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AriaTabListProps, useTabList } from 'react-aria';
import {
  Item as CollectionItem,
  DraggableCollectionState,
  DroppableCollectionState,
  useTabListState,
} from 'react-stately';

import { useEvent } from '../../hooks/use-event';
import { useMergeStyles } from '../../hooks/use-merge-styles';
import { useWarn } from '../../hooks/use-warn';
import { useI18n } from '../../i18n/use-i18n';
import { DirectionIcon } from '../../icons/DirectionIcon';
import { mergeProps } from '../../utils/merge-props';
import { pickBaseCustomizationProps } from '../../utils/pick-base-customization-props';
import { extractStyles } from '../../utils/styles';
import { ItemAction } from '../ItemAction/ItemAction';
import { useTinyScrollbar } from '../Layout/use-tiny-scrollbar';

import { useBoardDragActive } from './BoardDragActiveProvider';
import { DraggableTabList } from './DraggableTabList';
import { getTabText } from './get-tab-text';
import { TabIndicatorElement, TabsElement } from './styled';
import { TabButton } from './TabButton';
import { CachedPanelRenderer, TabPanelRenderer } from './TabPanel';
import { TabPicker } from './TabPicker';
import { TabsAction } from './TabsAction';
import { TabsContextValue, TabsProvider } from './TabsContext';
import { useTabEditing } from './use-tab-editing';
import { useTabIndicator } from './use-tab-indicator';
import { useWheelScrollStrip } from './use-wheel-scroll-strip';

import type { FocusableElement, Key } from '@react-types/shared';
import type { FocusEvent } from 'react';
import type {
  CubeTabListProps,
  CubeTabPanelProps,
  CubeTabProps,
  CubeTabsProps,
  ParsedPanel,
  ParsedTab,
} from './types';

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Generic helper to check if a child is a specific component by displayName.
 */
function isComponentElement<T>(
  child: ReactNode,
  displayName: string,
): child is ReactElement<T> {
  return (
    isValidElement(child) &&
    typeof child.type === 'function' &&
    (child.type as any).displayName === displayName
  );
}

/** The tab list's navigation sees no disabled keys: it stops on every tab. */
const NO_DISABLED_KEYS: Set<Key> = new Set();

/** Checks if a child is a Tab component. */
const isTabElement = (child: ReactNode): child is ReactElement<CubeTabProps> =>
  isComponentElement<CubeTabProps>(child, 'CubeTab');

/** Checks if a child is a TabPanel component. */
const isTabPanelElement = (
  child: ReactNode,
): child is ReactElement<CubeTabPanelProps> =>
  isComponentElement<CubeTabPanelProps>(child, 'CubeTabPanel');

/** Checks if a child is a TabList component. */
const isTabListElement = (
  child: ReactNode,
): child is ReactElement<CubeTabListProps> =>
  isComponentElement<CubeTabListProps>(child, 'CubeTabList');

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
 * Whether a tabpanel renders for this tab when it is selected. `renderPanel`
 * renders one for every tab; otherwise only a tab with content (its own
 * children or a `Tabs.Panel`) gets one, matching the static panel renderer.
 */
function tabHasPanel(
  tab: ParsedTab,
  explicitPanels: Map<string, ParsedPanel>,
  hasRenderPanel: boolean,
): boolean {
  if (hasRenderPanel) return true;

  return (explicitPanels.get(tab.key)?.content ?? tab.content) != null;
}

// =============================================================================
// Tab Component (configuration only - not rendered directly)
// =============================================================================

function Tab(_props: CubeTabProps): ReactElement | null {
  return null;
}

Tab.displayName = 'CubeTab';

/**
 * Action for a tab's own `actions` slot, where it renders left of the built-in
 * menu trigger and delete button — which are `ItemAction`s themselves.
 *
 * Not to be confused with `Tabs.Action`, which is an `ItemButton` sized for the
 * tab bar's `prefix` / `suffix` slots rather than for a tab.
 */
Tab.Action = ItemAction;

// =============================================================================
// TabPanel Component (configuration only - not rendered directly)
// =============================================================================

function TabPanel(_props: CubeTabPanelProps): ReactElement | null {
  return null;
}

TabPanel.displayName = 'CubeTabPanel';

// =============================================================================
// TabList Component (configuration only - not rendered directly)
// =============================================================================

function TabList(_props: CubeTabListProps): ReactElement | null {
  return null;
}

TabList.displayName = 'CubeTabList';

// =============================================================================
// Main Tabs Component
// =============================================================================

function TabsRoot(props: CubeTabsProps, ref: ForwardedRef<HTMLDivElement>) {
  const { t } = useI18n();
  const {
    label = t('tabs.label', 'Tabs'),
    defaultActiveKey,
    activeKey,
    size,
    type = 'default',
    placement = 'top',
    onChange,
    onDelete,
    onTitleChange,
    autoHideActions,
    isEditable: parentIsEditable,
    menu: parentMenu,
    menuTriggerProps: parentMenuTriggerProps,
    menuProps: parentMenuProps,
    contextMenu: parentContextMenu,
    onAction: parentOnAction,
    children,
    prefix,
    suffix,
    prerender = false,
    keepMounted = false,
    qa = 'Tabs',
    renderPanel,
    panelCacheKeys,
    isReorderable = false,
    keyOrder,
    onReorder,
    showTabPicker = false,
    showScrollArrows = false,
    tabPickerPosition = 'suffix',
    scrollArrowsPosition = 'suffix',
    hideTabListScroll = false,
    tabListPadding,
    barStyles,
    tabListStyles,
    prefixStyles,
    suffixStyles,
    tokens,
    ...otherProps
  } = props;

  // Derive orientation from placement
  const orientation: 'horizontal' | 'vertical' =
    placement === 'left' || placement === 'right' ? 'vertical' : 'horizontal';

  // `narrow` only makes sense for a horizontal strip — its whole point is
  // collapsed horizontal padding for a denser row of tabs. Force `default`
  // when the strip is vertical.
  const effectiveType =
    orientation === 'vertical' && type === 'narrow' ? 'default' : type;

  // Extract outer styles (these go on the new outer wrapper)
  const baseStyles = extractStyles(otherProps, OUTER_STYLES);

  // `tabListPadding` sets the token on the Bar, so the TabList and the slots
  // beside it all read it (memoized)
  const mergedBarStyles = useMemo(
    () =>
      mergeStyles(
        // oxlint-disable-next-line tasty/no-runtime-styles-mutation -- forwards the consumer's `tabListPadding` to the Bar
        tabListPadding ? { '$tablist-padding': tabListPadding } : undefined,
        barStyles,
      ),
    [tabListPadding, barStyles],
  );

  // Merge all sub-element styles into baseStyles. The outer `TabsElement`
  // exposes `Bar`, `Prefix`, `Suffix`, `TabList`, `ScrollWrapper`, `Scroll`,
  // and `Scrollbar` sub-elements (defined in styled.ts).
  const combinedStyles = useMergeStyles(baseStyles, {
    Bar: mergedBarStyles,
    TabList: tabListStyles,
    Prefix: prefixStyles,
    Suffix: suffixStyles,
  });

  // DOM element refs
  const listRef = useRef<HTMLDivElement>(null);
  // The indicator watches the list element itself, which turning reordering on
  // or off replaces with a new one, so the element is kept in state too.
  const [listElement, setListElement] = useState<HTMLDivElement | null>(null);
  const handleListRef = useCallback((element: HTMLDivElement | null) => {
    listRef.current = element;
    setListElement(element);
  }, []);
  const scrollRef = useRef<HTMLDivElement>(null);

  useWheelScrollStrip(scrollRef, orientation === 'horizontal');

  // Track visited tabs for keepMounted functionality
  const visitedKeysRef = useRef<Set<string>>(new Set());

  // While a board widget is being dragged (a `BoardDragActiveProvider` above
  // reports it), force panels to stay mounted so a tab a widget is dragged out
  // of - and its board owning the in-flight drag gesture - is not unmounted
  // when the user spring-loads a different tab by hovering it. Always `false`
  // outside a provider.
  const isBoardDragActive = useBoardDragActive();
  const effectiveKeepMounted = keepMounted || isBoardDragActive;

  // =========================================================================
  // Tab Title Editing Hook
  // =========================================================================
  const onTitleChangeRaf = useEvent((key: string, newTitle: string) => {
    requestAnimationFrame(() => {
      onTitleChange?.(key, newTitle);
    });
  });

  const { editingKey, startEditing, cancelEditing, submitEditing } =
    useTabEditing({
      onChange,
      onTitleChange: onTitleChange ? onTitleChangeRaf : undefined,
    });

  // =========================================================================
  // Parse children to extract tabs and explicit panels
  // =========================================================================
  const { parsedTabs, explicitPanels, hasAnyContent, listQa } = useMemo(() => {
    const childArray = Children.toArray(children);
    const tabs: ParsedTab[] = [];
    const panels = new Map<string, ParsedPanel>();
    let hasExplicitList = false;
    let tabChildren: ReactNode[] = [];
    let tabListQa: Pick<CubeTabListProps, 'qa' | 'qaVal'> = {};

    // Check for explicit Tabs.List / Tabs.Panel structure
    for (const child of childArray) {
      if (isTabListElement(child)) {
        hasExplicitList = true;
        tabChildren = Children.toArray(child.props.children);
        tabListQa = { qa: child.props.qa, qaVal: child.props.qaVal };
      } else if (isTabPanelElement(child)) {
        const key = getRawKey(child as ReactElement);

        if (key != null) {
          panels.set(key, {
            key,
            content: child.props.children,
            prerender: child.props.prerender,
            keepMounted: child.props.keepMounted,
            styles: child.props.styles,
            qa: child.props.qa,
            qaVal: child.props.qaVal,
          });
        }
      }
    }

    // If no explicit list, use direct Tab children
    if (!hasExplicitList) {
      tabChildren = childArray;
    }

    // Parse Tab elements
    let hasContent = panels.size > 0;

    for (const child of tabChildren) {
      if (isTabElement(child)) {
        const key = getRawKey(child) ?? child.props.id;

        if (key != null) {
          const { id: _id, children: tabContent, ...tabProps } = child.props;

          tabs.push({
            ...tabProps,
            key,
            content: tabContent,
          });

          if (tabContent != null) {
            hasContent = true;
          }
        }
      }
    }

    return {
      parsedTabs: tabs,
      explicitPanels: panels,
      hasAnyContent: hasContent,
      listQa: tabListQa,
    };
  }, [children]);

  // Clean up visitedKeys when tabs are removed
  const currentTabKeysSet = useMemo(
    () => new Set(parsedTabs.map((t) => t.key)),
    [parsedTabs],
  );

  useEffect(() => {
    for (const key of visitedKeysRef.current) {
      if (!currentTabKeysSet.has(key)) {
        visitedKeysRef.current.delete(key);
      }
    }
  }, [currentTabKeysSet]);

  // =========================================================================
  // Order tabs according to keyOrder
  // =========================================================================
  const orderedParsedTabs = useMemo(() => {
    if (!keyOrder || keyOrder.length === 0) {
      return parsedTabs;
    }

    const tabMap = new Map<string, ParsedTab>();
    for (const tab of parsedTabs) {
      tabMap.set(tab.key, tab);
    }

    const ordered: ParsedTab[] = [];
    for (const key of keyOrder) {
      const tab = tabMap.get(String(key));
      if (tab) {
        ordered.push(tab);
        tabMap.delete(String(key));
      }
    }

    // Append any tabs not in keyOrder
    for (const tab of parsedTabs) {
      if (tabMap.has(tab.key)) {
        ordered.push(tab);
      }
    }

    return ordered;
  }, [parsedTabs, keyOrder]);

  // Create collection items for React Stately
  const collectionItems = useMemo(() => {
    return orderedParsedTabs.map((tab) => (
      <CollectionItem key={tab.key} textValue={getTabText(tab)}>
        {tab.title}
      </CollectionItem>
    ));
  }, [orderedParsedTabs]);

  // Determine disabled keys
  const disabledKeys = useMemo(() => {
    return new Set(
      parsedTabs.filter((tab) => tab.isDisabled).map((tab) => tab.key),
    );
  }, [parsedTabs]);

  // Handle selection change (converts React Aria's Key to string for our API)
  const handleSelectionChange = useEvent((key: Key) => {
    const keyStr = String(key);
    visitedKeysRef.current.add(keyStr);
    onChange?.(keyStr);
  });

  // Convert keys to strings for React Aria compatibility
  const selectedKey = activeKey != null ? String(activeKey) : undefined;
  const defaultSelectedKey =
    defaultActiveKey != null ? String(defaultActiveKey) : undefined;

  // Create aria props for useTabListState
  const ariaProps: AriaTabListProps<object> = useMemo(
    () => ({
      selectedKey,
      defaultSelectedKey,
      onSelectionChange: handleSelectionChange,
      disabledKeys,
      children: collectionItems,
      'aria-label': label,
      orientation,
    }),
    [
      selectedKey,
      defaultSelectedKey,
      handleSelectionChange,
      disabledKeys,
      collectionItems,
      label,
      orientation,
    ],
  );

  // Create state using useTabListState. A disabled tab stays focusable, as
  // WAI-ARIA tabs do; `TabButton` keeps it disabled and never activates it.
  const state = useTabListState({
    ...ariaProps,
    disabledBehavior: 'selection',
  } as AriaTabListProps<object>);

  // Track initial selected key for visited tabs
  useEffect(() => {
    if (state.selectedKey != null) {
      visitedKeysRef.current.add(String(state.selectedKey));
    }
  }, [state.selectedKey]);

  // Get tablist props from react-aria
  // React Aria's keyboard delegate skips the state's disabled keys, so the tab
  // list navigates a view of the state that has none. Activating a disabled
  // tab, as the arrow keys and a click do, would clear the selection, so the
  // view's selection manager leaves it as it is there. React Aria names tabs
  // and panels after the state object `useTabList` gets, so they take this
  // view too, and its identity follows `state`'s. `TabButton` reads disabled
  // keys from the real state.
  const listState = useMemo(() => {
    const selectionManager = Object.create(state.selectionManager);
    selectionManager.replaceSelection = (key: Key) => {
      if (!state.disabledKeys.has(key)) {
        state.selectionManager.replaceSelection(key);
      }
    };

    return { ...state, disabledKeys: NO_DISABLED_KEYS, selectionManager };
  }, [state]);
  const { tabListProps } = useTabList(ariaProps, listState, listRef);

  // React Aria's tab list moves focus to its focused tab when focus enters the
  // list from outside. A rename from a tab's menu or context menu focuses the
  // title's input while the list counts itself unfocused (the menu held
  // focus), so the list read that as focus entering it and moved it on to the
  // tab button in the same tap. iOS then closed the keyboard, and the input's
  // re-focus a frame later, outside the tap, could not open it again. So while
  // a tab is renamed, the list passes over focus in its input; the tab takes
  // focus back when editing ends, and the list counts that one. A field a
  // consumer puts in a tab's actions still counts as focus entering the list.
  const { onFocus: onTabListFocus, ...tabListDomProps } = tabListProps;
  const handleTabListFocus = (e: FocusEvent<FocusableElement>) => {
    if (editingKey != null && (e.target as Element).tagName === 'INPUT') {
      return;
    }

    onTabListFocus?.(e);
  };

  // Handle selection from TabPicker (needs to update internal state in uncontrolled mode)
  const handleTabPickerSelect = useEvent((key: string) => {
    if (disabledKeys.has(key)) return;
    // Update internal state (for uncontrolled mode)
    state.setSelectedKey(key);
    // Also call the external onChange handler
    handleSelectionChange(key);
  });

  // =========================================================================
  // Tab Indicator (for default type)
  // =========================================================================
  // Create order token that changes when tab order changes (for indicator recalculation)
  const orderToken = useMemo(
    () => orderedParsedTabs.map((t) => t.key).join(','),
    [orderedParsedTabs],
  );

  const indicatorStyle = useTabIndicator(
    listElement,
    state.selectedKey,
    effectiveType === 'default' || effectiveType === 'narrow',
    orientation,
    orderToken,
  );

  // =========================================================================
  // Tiny Scrollbar (not for radio type)
  // =========================================================================
  const isTinyScrollbar = effectiveType !== 'radio';
  const {
    handleHTokens,
    handleVTokens,
    hasOverflowX,
    hasOverflowY,
    isScrolling,
    isAtStartX,
    isAtEndX,
    isAtStartY,
    isAtEndY,
  } = useTinyScrollbar(scrollRef, isTinyScrollbar);
  const showTinyScrollbar = isTinyScrollbar && !hideTabListScroll;

  // Active-axis aggregates (used everywhere downstream so we don't sprinkle
  // orientation checks around).
  const hasOverflow = orientation === 'vertical' ? hasOverflowY : hasOverflowX;
  const isAtStart = orientation === 'vertical' ? isAtStartY : isAtStartX;
  const isAtEnd = orientation === 'vertical' ? isAtEndY : isAtEndX;

  const hasPanels = hasAnyContent || !!renderPanel;

  // =========================================================================
  // Tab Picker visibility
  // =========================================================================
  useWarn(showTabPicker && effectiveType === 'radio', {
    key: ['tabs-tabpicker-radio-unsupported'],
    args: [
      'Tabs:',
      '`showTabPicker` is not supported when `type="radio"`. The TabPicker will not be rendered.',
    ],
  });

  const shouldShowTabPicker =
    effectiveType !== 'radio' &&
    (showTabPicker === true || (showTabPicker === 'auto' && hasOverflow));

  // =========================================================================
  // Scroll Arrows visibility and handlers
  // =========================================================================
  useWarn(showScrollArrows && effectiveType === 'radio', {
    key: ['tabs-scrollarrows-radio-unsupported'],
    args: [
      'Tabs:',
      '`showScrollArrows` is not supported when `type="radio"`. The scroll arrows will not be rendered.',
    ],
  });

  const shouldShowScrollArrows =
    effectiveType !== 'radio' &&
    (showScrollArrows === true || (showScrollArrows === 'auto' && hasOverflow));

  const handleScrollStart = useEvent(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (orientation === 'vertical') {
      el.scrollTo({
        top: el.scrollTop - el.clientHeight,
        behavior: 'smooth',
      });
    } else {
      el.scrollTo({
        left: el.scrollLeft - el.clientWidth,
        behavior: 'smooth',
      });
    }
  });

  const handleScrollEnd = useEvent(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (orientation === 'vertical') {
      el.scrollTo({
        top: el.scrollTop + el.clientHeight,
        behavior: 'smooth',
      });
    } else {
      el.scrollTo({
        left: el.scrollLeft + el.clientWidth,
        behavior: 'smooth',
      });
    }
  });

  // =========================================================================
  // Base Context Value (without drag/drop states)
  // =========================================================================
  const menuLabel = t('tabs.actions', 'Actions');
  const baseContextValue = useMemo(
    () => ({
      state,
      listState,
      type: effectiveType,
      size,
      placement,
      autoHideActions,
      isEditable: parentIsEditable,
      menu: parentMenu,
      menuLabel,
      menuTriggerProps: parentMenuTriggerProps,
      menuProps: parentMenuProps,
      contextMenu: parentContextMenu,
      onDelete,
      onAction: parentOnAction,
      editingKey,
      startEditing,
      submitEditing,
      cancelEditing,
    }),
    [
      state,
      listState,
      effectiveType,
      size,
      placement,
      autoHideActions,
      parentIsEditable,
      parentMenu,
      menuLabel,
      parentMenuTriggerProps,
      parentMenuProps,
      parentContextMenu,
      onDelete,
      parentOnAction,
      editingKey,
      startEditing,
      submitEditing,
      cancelEditing,
    ],
  );

  // Helper to create full context value with optional drag/drop states
  const createContextValue = (
    dragState?: DraggableCollectionState,
    dropState?: DroppableCollectionState,
  ): TabsContextValue => ({
    ...baseContextValue,
    dragState,
    dropState,
  });

  // =========================================================================
  // Tab List Content Renderer
  // =========================================================================
  const renderTabListContent = (
    contextValue: TabsContextValue,
    collectionProps: Record<string, unknown> = {},
  ) => (
    <div
      {...mergeProps(
        tabListDomProps,
        { onFocus: handleTabListFocus },
        collectionProps,
      )}
      ref={handleListRef}
      data-element="TabList"
      data-qa={listQa.qa}
      data-qaval={listQa.qaVal}
    >
      <TabsProvider value={contextValue}>
        {orderedParsedTabs.map((tab, index) => {
          const item = state.collection.getItem(tab.key);
          if (!item) return null;

          return (
            <TabButton
              key={item.key}
              item={item}
              tabData={tab}
              isLastTab={index === orderedParsedTabs.length - 1}
              hasPanel={tabHasPanel(tab, explicitPanels, !!renderPanel)}
            />
          );
        })}
      </TabsProvider>
      {indicatorStyle && (
        <TabIndicatorElement
          mods={{ placement }}
          tokens={{
            '$indicator-start': `${indicatorStyle.start}px`,
            '$indicator-size': `${indicatorStyle.size}px`,
          }}
        />
      )}
    </div>
  );

  // =========================================================================
  // Mods for styling
  // =========================================================================
  const mods = useMemo(
    () => ({
      type: effectiveType,
      // The radio type is the segmented control (`segmented-styles.ts`).
      segmented: effectiveType === 'radio',
      size,
      placement,
      deletable: !!onDelete,
      scrolling: showTinyScrollbar && isScrolling,
      'fade-start': !isAtStart,
      'fade-end': !isAtEnd,
      'has-panels': hasPanels,
    }),
    [
      effectiveType,
      size,
      placement,
      onDelete,
      showTinyScrollbar,
      isScrolling,
      isAtStart,
      isAtEnd,
      hasPanels,
    ],
  );

  // =========================================================================
  // Action Elements (TabPicker and Scroll Arrows)
  // =========================================================================
  const scrollStartLabel =
    orientation === 'vertical'
      ? t('tabs.scrollUp', 'Scroll tabs up')
      : t('tabs.scrollLeft', 'Scroll tabs left');
  const scrollEndLabel =
    orientation === 'vertical'
      ? t('tabs.scrollDown', 'Scroll tabs down')
      : t('tabs.scrollRight', 'Scroll tabs right');

  const scrollArrowsElement = shouldShowScrollArrows ? (
    <>
      <TabsAction
        icon={
          <DirectionIcon to={orientation === 'vertical' ? 'top' : 'left'} />
        }
        aria-label={scrollStartLabel}
        // Off while disabled, so the arrow keeps native `disabled` and
        // stays out of the Tab order.
        tooltip={{ title: scrollStartLabel, isDisabled: isAtStart }}
        isDisabled={isAtStart}
        onPress={handleScrollStart}
      />
      <TabsAction
        icon={
          <DirectionIcon to={orientation === 'vertical' ? 'bottom' : 'right'} />
        }
        aria-label={scrollEndLabel}
        // Off while disabled, so the arrow keeps native `disabled` and
        // stays out of the Tab order.
        tooltip={{ title: scrollEndLabel, isDisabled: isAtEnd }}
        isDisabled={isAtEnd}
        onPress={handleScrollEnd}
      />
    </>
  ) : null;

  const tabPickerElement = shouldShowTabPicker ? (
    <TabPicker
      tabs={orderedParsedTabs}
      selectedKey={state.selectedKey == null ? null : String(state.selectedKey)}
      size={size}
      type={effectiveType}
      placement={placement}
      isReorderable={isReorderable}
      onSelect={handleTabPickerSelect}
      onDelete={onDelete}
      onReorder={onReorder}
    />
  ) : null;

  // Determine which actions go in prefix/suffix
  // In prefix: TabPicker first (left), then scroll arrows (right)
  // In suffix: scroll arrows first (left), then TabPicker (right)
  const prefixHasActions =
    (shouldShowTabPicker && tabPickerPosition === 'prefix') ||
    (shouldShowScrollArrows && scrollArrowsPosition === 'prefix');

  const suffixHasActions =
    (shouldShowTabPicker && tabPickerPosition === 'suffix') ||
    (shouldShowScrollArrows && scrollArrowsPosition === 'suffix');

  // Apply the active-axis scrollbar handle vars to the outer wrapper so the
  // `Scrollbar` sub-element can read them via CSS variables.
  const handleTokens = showTinyScrollbar
    ? orientation === 'vertical'
      ? handleVTokens
      : handleHTokens
    : undefined;

  // Wrap with TabsProvider so prefix/suffix can access context (size, type, placement).
  // The inner TabsProvider in renderTabListContent will override for tab buttons.
  return (
    <TabsProvider value={baseContextValue}>
      <TabsElement
        {...pickBaseCustomizationProps(props)}
        ref={ref}
        qa={qa}
        mods={{ ...mods, ...otherProps.mods }}
        styles={combinedStyles}
        // The measured scrollbar handle wins over a caller's token of the same name.
        tokens={{ ...tokens, ...handleTokens }}
        data-size={size}
      >
        <div data-element="Bar">
          {prefix || prefixHasActions ? (
            <div data-element="Prefix">
              {tabPickerPosition === 'prefix' && tabPickerElement}
              {scrollArrowsPosition === 'prefix' && scrollArrowsElement}
              {prefix}
            </div>
          ) : null}
          <div data-element="ScrollWrapper">
            <div ref={scrollRef} data-element="Scroll">
              {isReorderable ? (
                <DraggableTabList
                  state={state}
                  listRef={listRef}
                  orderedKeys={orderedParsedTabs.map((t) => t.key)}
                  orientation={orientation}
                  onReorder={onReorder}
                >
                  {(dragState, dropState, collectionProps) =>
                    renderTabListContent(
                      createContextValue(dragState, dropState),
                      collectionProps,
                    )
                  }
                </DraggableTabList>
              ) : (
                renderTabListContent(createContextValue())
              )}
            </div>
            {showTinyScrollbar && hasOverflow && (
              <div data-element="Scrollbar" />
            )}
          </div>
          {suffix || suffixHasActions ? (
            <div data-element="Suffix">
              {scrollArrowsPosition === 'suffix' && scrollArrowsElement}
              {tabPickerPosition === 'suffix' && tabPickerElement}
              {suffix}
            </div>
          ) : null}
        </div>

        {/* Functional panel rendering with content caching */}
        {renderPanel && (
          <CachedPanelRenderer
            parsedTabs={parsedTabs}
            explicitPanels={explicitPanels}
            state={listState}
            renderPanel={renderPanel}
            panelCacheKeys={panelCacheKeys}
            prerender={prerender}
            keepMounted={effectiveKeepMounted}
            visitedKeys={visitedKeysRef.current}
          />
        )}

        {/* Static panel rendering (traditional children-based approach) */}
        {!renderPanel &&
          hasAnyContent &&
          parsedTabs.map((tab) => {
            const explicitPanel = explicitPanels.get(tab.key);
            const content = explicitPanel?.content ?? tab.content;

            if (content == null) return null;

            return (
              <TabPanelRenderer
                key={tab.key}
                tabKey={tab.key}
                state={listState}
                content={content}
                prerender={prerender}
                keepMounted={effectiveKeepMounted}
                tabPrerender={explicitPanel?.prerender ?? tab.prerender}
                tabKeepMounted={explicitPanel?.keepMounted ?? tab.keepMounted}
                visitedKeys={visitedKeysRef.current}
                panelStyles={explicitPanel?.styles}
                qa={explicitPanel?.qa}
                qaVal={explicitPanel?.qaVal}
              />
            );
          })}
      </TabsElement>
    </TabsProvider>
  );
}

// =============================================================================
// Exports
// =============================================================================

const _Tabs = forwardRef(TabsRoot);
_Tabs.displayName = 'CubeTabs';

export interface TabsComponent extends ForwardRefExoticComponent<
  CubeTabsProps & RefAttributes<HTMLDivElement>
> {
  Tab: typeof Tab;
  List: typeof TabList;
  Panel: typeof TabPanel;
  Action: typeof TabsAction;
}

/**
 * Tabs component for organizing content into multiple panels.
 * Built with React Aria for full accessibility support.
 *
 * **Note:** Tab keys are internally converted to strings for React Aria compatibility.
 *
 * @example
 * // Simple usage
 * <Tabs defaultActiveKey="tab1">
 *   <Tab key="tab1" title="Tab 1">Content 1</Tab>
 *   <Tab key="tab2" title="Tab 2">Content 2</Tab>
 * </Tabs>
 *
 * @example
 * // Tabs-only (no panels)
 * <Tabs activeKey={activeTab} onChange={setActiveTab}>
 *   <Tab key="overview" title="Overview" />
 *   <Tab key="settings" title="Settings" />
 * </Tabs>
 *
 * @example
 * // Explicit panels
 * <Tabs defaultActiveKey="tab1">
 *   <Tabs.List>
 *     <Tab key="tab1" title="Tab 1" />
 *     <Tab key="tab2" title="Tab 2" />
 *   </Tabs.List>
 *   <Tabs.Panel key="tab1">Content 1</Tabs.Panel>
 *   <Tabs.Panel key="tab2">Content 2</Tabs.Panel>
 * </Tabs>
 */
export const Tabs: TabsComponent = Object.assign(_Tabs, {
  Tab,
  List: TabList,
  Panel: TabPanel,
  Action: TabsAction,
});

export { Tab, TabList, TabPanel, TabsAction };
