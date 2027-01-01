import { Children, memo, useMemo, useRef, useState } from 'react';
import { useHover, useTreeItem } from 'react-aria';

import { mergeRefs } from '../../hooks/use-combined-refs';
import { useEvent } from '../../hooks/use-event';
import { DirectionIcon } from '../../icons/DirectionIcon';
import { LoadingIcon } from '../../icons/LoadingIcon';
import { MoreIcon } from '../../icons/MoreIcon';
import { mergeProps } from '../../utils/merge-props';
import { allowOverlayKeysToPropagate } from '../../utils/overlay-key-propagation';
import { Checkbox } from '../Checkbox/Checkbox';
import { CubeItemActionProps, ItemAction } from '../ItemAction/ItemAction';
import { isMenuKey, takeMenuKey } from '../Menu/context-menu-keys';
import { CubeMenuProps, Menu } from '../Menu/Menu';
import { MenuTrigger } from '../Menu/MenuTrigger';
import { useContextMenu } from '../Menu/use-context-menu';
import { getMenuLabel } from '../TableBase/row-menu';

import {
  TreeNodeCheckboxWrapper,
  TreeNodeRow,
  TreeNodeToggle,
  TreeNodeTogglePlaceholder,
  TreeRowItem,
} from './styled';
import { getTreeNodeText } from './tree-index';

import type { Key, Node } from '@react-types/shared';
import type { Styles } from '@tenphi/tasty';
import type { KeyboardEvent, MouseEvent, ReactNode, Ref } from 'react';
import type { TreeState } from 'react-stately';
import type { MenuActionDetails } from '../Menu/menu-action';
import type {
  CubeTreeNodeData,
  TreeContextMenu,
  TreeItemProps,
  TreeNodeState,
} from './types';

/** Check whether a `menu` ReactNode actually contains anything. */
function isMenuEmpty(menu: ReactNode): boolean {
  if (menu === null || menu === undefined || menu === false) return true;
  return Children.toArray(menu).length === 0;
}

export interface TreeNodeProps {
  node: Node<CubeTreeNodeData>;
  /** The original `CubeTreeNodeData` for this row, looked up by key. */
  data: CubeTreeNodeData;
  state: TreeState<CubeTreeNodeData>;

  /** Whether the tree as a whole renders checkboxes. */
  isCheckable: boolean;
  /**
   * Whether any row of the tree can expand. Only then does a leaf keep an
   * empty slot where a chevron sits, to line up with the rows that have one.
   */
  hasToggles: boolean;
  /** Whether this row is currently expanded. */
  isExpanded: boolean;
  /** Whether the row is in an indeterminate (half-checked) state. */
  isIndeterminate: boolean;
  /** Whether the row is fully checked. */
  isChecked: boolean;
  /** Whether `loadData` is currently fetching this row's children. */
  isLoading: boolean;
  /**
   * Whether an outside control points at this row (`_activeKey`). When set,
   * it replaces DOM focus as the source of the `focused` look.
   */
  isActive?: boolean;
  /**
   * Whether this row is the value an outside control holds (`_selectedKey`).
   * When set, it replaces the tree's own selection and adds `aria-selected`
   * to a leaf.
   */
  isOutsideSelected?: boolean;

  /** Toggle this row's checkbox (cascades). */
  onToggleChecked: (key: string) => void;

  /** Row size passed to the underlying Item. */
  size?: string;

  /** Per-node Item customization (static object or callback). */
  itemProps?:
    | TreeItemProps
    | ((data: CubeTreeNodeData, state: TreeNodeState) => TreeItemProps);

  /** Styles applied to the visible row (`TreeRowItem`). */
  rowStyles?: Styles;

  /** The row's offset from the list's top, in pixels, from the virtualizer. */
  virtualOffset?: number;
  /** Ref callback from `@tanstack/react-virtual` to measure row height. */
  virtualRef?: (element: HTMLElement | null) => void;
  /** Virtual index for `data-index` attribute. */
  virtualIndex?: number;

  /** Tree-wide menu default (resolved against `data.menu`). */
  menu?:
    | ReactNode
    | ((data: CubeTreeNodeData, state: TreeNodeState) => ReactNode | null);
  /** Tree-wide `contextMenu` default. */
  contextMenu?: TreeContextMenu;
  /** Tree-wide `onAction` callback. */
  onAction?: (action: string, key: Key) => void;
  /** The name of the `⋮`, and of the context menu unless `menuProps` names it. */
  menuLabel: string;
  /** Forwarded to every per-row `MenuTrigger`. */
  menuTriggerProps?: Partial<CubeItemActionProps>;
  /** Forwarded to every per-row `Menu`. */
  menuProps?: Partial<CubeMenuProps<object>>;
}

function TreeNodeInner(props: TreeNodeProps) {
  const {
    node,
    data,
    state,
    isCheckable,
    hasToggles,
    isExpanded,
    isIndeterminate,
    isChecked,
    isLoading,
    isActive,
    isOutsideSelected,
    onToggleChecked,
    size,
    itemProps,
    rowStyles,
    virtualOffset,
    virtualRef,
    virtualIndex,
    menu: treeMenu,
    contextMenu: treeContextMenu,
    onAction: treeOnAction,
    menuLabel,
    menuTriggerProps,
    menuProps,
  } = props;

  const rowRef = useRef<HTMLDivElement>(null);

  // For lazy rows with no children yet, still render a toggle unless
  // explicitly marked as leaf.
  const isLeaf =
    data.isLeaf === true || (data.isLeaf !== false && !node.hasChildNodes);

  // React Aria counts a row as a parent only with more than one child (it
  // expects the row's content first). `hasChildItems` makes single-child and
  // lazy rows expandable: `aria-expanded` and arrow-key expansion.
  const { rowProps, gridCellProps, expandButtonProps, isPressed } = useTreeItem(
    { node, hasChildItems: !isLeaf },
    state,
    rowRef,
  );

  const isDisabled = state.disabledKeys.has(node.key);
  const isSelected =
    isOutsideSelected ?? state.selectionManager.isSelected(node.key);

  // `useTreeItem` doesn't track hover; we need it for the `hovered` mod.
  const { hoverProps, isHovered } = useHover({ isDisabled });
  // React Aria's treegrid uses roving tabindex, so no `data-focused`
  // attribute lands on the row — mirror it as a mod manually.
  const isFocused =
    isActive ??
    (state.selectionManager.isFocused &&
      state.selectionManager.focusedKey === node.key);
  const isRowCheckable = isCheckable && data.isCheckable !== false;

  const nodeState: TreeNodeState = {
    isExpanded,
    isSelected,
    isChecked,
    isIndeterminate,
    isLeaf,
  };

  // ---- Menu resolution (per-node override > tree-level) --------------------

  const effectiveMenuChildren: ReactNode =
    data.menu === null
      ? null
      : data.menu !== undefined
        ? data.menu
        : typeof treeMenu === 'function'
          ? treeMenu(data, nodeState)
          : (treeMenu ?? null);
  const hasMenu = !isMenuEmpty(effectiveMenuChildren);

  const effectiveContextMenu: TreeContextMenu =
    data.contextMenu ?? treeContextMenu ?? false;
  // The menu is exposed only when the consumer opts in via
  // `contextMenu`. When `contextMenu` is `false` (default) we render
  // nothing, even if `menu` is provided — this matches the plan and
  // keeps default rows visually clean.
  const menuExposed =
    hasMenu &&
    (effectiveContextMenu === true || effectiveContextMenu === 'context-only');
  const contextMenuOnly = effectiveContextMenu === 'context-only';
  // A disabled row is inert, as an ItemTable row is: no right-click or long
  // press menu (the browser's own shows instead) and no Shift+F10. Its `⋮`
  // trigger stays, disabled, so the row keeps its layout, and a menu open when
  // the row becomes disabled stays until it is dismissed.
  const canOpenMenu = menuExposed && !isDisabled;

  // Controlled state for menu trigger (enables keyboard opening with Shift+F10)
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleMenuAction = useEvent(
    (action: Key, details: MenuActionDetails) => {
      // Strip the ".$" prefix that React adds via Children.toArray/map.
      const actionStr = String(action);
      const normalizedAction = actionStr.startsWith('.$')
        ? actionStr.slice(2)
        : actionStr;
      data.onAction?.(normalizedAction);
      treeOnAction?.(normalizedAction, node.key);
      // Forward to the consumer-supplied `menuProps.onAction` so users
      // who pass extra `Menu` props through `menuProps` still receive
      // the action stream alongside the tree-level callback.
      menuProps?.onAction?.(normalizedAction, details);
    },
  );

  // No placement: the hook's default opens a long press's menu clear of the
  // finger, and a right-click's at the pointer (`Tree.touch.browser.test.tsx`).
  const rowContextMenu = useContextMenu<HTMLDivElement, CubeMenuProps<object>>(
    Menu,
    undefined,
    {
      ...menuProps,
      'aria-label': getMenuLabel(menuProps, menuLabel),
      onAction: handleMenuAction,
      children: effectiveMenuChildren,
    },
  );

  // ---- Checkbox ------------------------------------------------------------

  const handleCheckboxChange = useEvent(() => {
    onToggleChecked(String(node.key));
  });

  const handleWrapperClick = useEvent((e: MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    if (isDisabled || data.isCheckboxDisabled) return;
    // The inner <Checkbox> label toggles on direct click; skip to avoid a double toggle.
    if ((e.target as HTMLElement).closest('[data-qa="CheckboxWrapper"]'))
      return;
    onToggleChecked(String(node.key));
  });

  // ---- Keyboard ------------------------------------------------------------

  // Composed keydown handler. Runs BEFORE `rowProps.onKeyDown` from
  // `useTreeItem` so we can short-circuit the default react-aria
  // behavior for our own shortcuts (Shift+F10 menu open, Space
  // checkbox toggle). Returns `true` when the event was handled and
  // react-aria's keydown must NOT run; returns `false` to chain to
  // react-aria's handler.
  const handleKeyDown = useEvent((e: KeyboardEvent) => {
    // Space toggles the checkbox first when checkable. We DON'T claim
    // the event (return `false`) so react-aria's onKeyDown still runs
    // afterwards and the focused row also selects — matching the
    // pre-refactor behavior when handlers were chained via
    // `mergeProps`. `preventDefault` is kept to suppress page scroll.
    if (
      e.key === ' ' &&
      isRowCheckable &&
      !isDisabled &&
      !data.isCheckboxDisabled
    ) {
      e.preventDefault();
      onToggleChecked(String(node.key));
      return false;
    }

    // Shift+F10 and the Menu key open the row menu (the context-menu shortcuts).
    if (isMenuKey(e) && canOpenMenu) {
      takeMenuKey(e);
      e.stopPropagation();
      if (contextMenuOnly) {
        rowContextMenu.open();
      } else {
        setIsMenuOpen(true);
      }
      return true;
    }

    return false;
  });

  // Wrapper that delegates to react-aria's default keydown only when
  // our handler did not claim the event. Replaces (rather than
  // chains with) `rowProps.onKeyDown` so the order of handlers is
  // strictly: our shortcuts → react-aria default.
  const composedKeyDown = useEvent((e: KeyboardEvent<HTMLDivElement>) => {
    if (handleKeyDown(e)) return;
    rowProps.onKeyDown?.(e);
  });

  // ---- Mods ----------------------------------------------------------------

  const sharedMods = useMemo(
    () => ({
      checked: isChecked,
      indeterminate: isIndeterminate,
      expanded: isExpanded,
      loading: isLoading,
      leaf: isLeaf,
      'has-checkbox': isRowCheckable,
      'has-menu': menuExposed,
    }),
    [
      isChecked,
      isIndeterminate,
      isExpanded,
      isLoading,
      isLeaf,
      isRowCheckable,
      menuExposed,
    ],
  );

  const rowMods = useMemo(
    () => ({ ...sharedMods, disabled: isDisabled }),
    [sharedMods, isDisabled],
  );

  const itemMods = useMemo(
    () => ({
      ...sharedMods,
      focused: isFocused,
      hovered: isHovered,
      pressed: isPressed,
    }),
    [sharedMods, isFocused, isHovered, isPressed],
  );

  const rowTokens = useMemo(
    () => ({
      '$tree-level': node.level ?? 0,
      '$tree-row-offset':
        virtualOffset == null ? undefined : `${virtualOffset}px`,
    }),
    [node.level, virtualOffset],
  );

  // ---- Compose row props ---------------------------------------------------

  // Merge react-aria + hover props but EXCLUDE `onKeyDown` from the
  // chain — `composedKeyDown` already wraps `rowProps.onKeyDown` and
  // must run first so our Shift+F10 / Space-checkbox shortcuts can
  // short-circuit the default react-aria behavior.
  const finalRowProps = {
    // No `aria-checked` here: a `row` doesn't take it (axe aria-allowed-attr).
    // The row's checkbox carries checked and mixed; the row has `checked` and
    // `indeterminate` mods.
    ...mergeProps(rowProps, hoverProps),
    // The tree keeps a disabled row focusable (`disabledBehavior:
    // 'selection'`), so React Aria no longer marks it disabled. `Tree` keeps
    // it from toggling.
    'aria-disabled': isDisabled || undefined,
    onKeyDown: composedKeyDown,
    // Under an outside control (`isActive` set) no row is a tab stop, not
    // even one a click focused.
    ...(isActive === undefined ? null : { tabIndex: -1 }),
    // A value held outside the tree, which runs with no selection of its own
    // and so sets no `aria-selected`: every leaf says whether it is the one.
    // A parent can't be picked, and `false` would say it could.
    ...(isOutsideSelected === undefined || !isLeaf
      ? null
      : { 'aria-selected': isOutsideSelected }),
  };

  // ---- Toggle (chevron) and checkbox slots --------------------------------

  // Leaf rows get a placeholder so sibling indents align. A tree with no
  // chevron at all needs none: its checkbox takes the icon slot instead, as a
  // checkable ListBox's does, so its rows start where a list's do.
  const toggleNode = isLeaf ? (
    hasToggles ? (
      <TreeNodeTogglePlaceholder aria-hidden data-element="Toggle" />
    ) : null
  ) : (
    <TreeNodeToggle {...expandButtonProps} tabIndex={-1} data-element="Toggle">
      {isLoading ? (
        <LoadingIcon />
      ) : (
        <DirectionIcon to={isExpanded ? 'bottom' : 'right'} />
      )}
    </TreeNodeToggle>
  );

  const checkboxNode = isRowCheckable ? (
    <TreeNodeCheckboxWrapper
      data-element="Checkbox"
      role="presentation"
      onClick={handleWrapperClick}
      // Hold the checkbox's keys here, but let Escape and Tab reach the tree and
      // a surrounding overlay.
      onKeyDown={allowOverlayKeysToPropagate}
    >
      <Checkbox
        isBare
        isSelected={isChecked}
        isIndeterminate={isIndeterminate}
        isDisabled={isDisabled || data.isCheckboxDisabled}
        // The tree has no read-only state, so a read-only form around it would
        // lock the checkbox alone, and not the row's press and Space.
        isReadOnly={false}
        aria-label={getTreeNodeText(data)}
        // Under an outside control the tree has no tab stops at all, so Tab
        // moves on from that control instead of into a row.
        excludeFromTabOrder={isActive !== undefined}
        onChange={handleCheckboxChange}
      />
    </TreeNodeCheckboxWrapper>
  ) : null;

  // ---- Resolve user-supplied per-node Item props --------------------------

  const resolvedItemProps =
    typeof itemProps === 'function' ? itemProps(data, nodeState) : itemProps;
  const {
    prefix: userPrefix,
    actions: userActions,
    ...restUserProps
  } = resolvedItemProps ?? {};

  const prefixCheckbox = toggleNode ? checkboxNode : null;
  const composedPrefix =
    prefixCheckbox || userPrefix ? (
      <>
        {prefixCheckbox}
        {userPrefix}
      </>
    ) : null;

  // ---- Built-in overflow `⋮` action ---------------------------------------

  const menuAction =
    menuExposed && !contextMenuOnly ? (
      <MenuTrigger isOpen={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <ItemAction
          tabIndex={-1}
          icon={<MoreIcon />}
          {...menuTriggerProps}
          aria-label={menuLabel}
          // A disabled row's trigger stays disabled, whatever the props say.
          isDisabled={isDisabled || menuTriggerProps?.isDisabled}
        />
        <Menu {...menuProps} onAction={handleMenuAction}>
          {effectiveMenuChildren}
        </Menu>
      </MenuTrigger>
    ) : null;

  // Compose with user-supplied actions (user actions render first).
  const composedActions =
    userActions || menuAction ? (
      <>
        {userActions}
        {menuAction}
      </>
    ) : undefined;

  // ---- Refs / context-menu wiring -----------------------------------------

  // When the context menu is enabled for this row, attach the hook's
  // `targetRef` to the row so right-clicks land on the correct anchor.
  const refs = useMemo(() => {
    const list: Ref<HTMLDivElement>[] = [rowRef];
    if (virtualRef) list.push(virtualRef);
    if (canOpenMenu) list.push(rowContextMenu.targetRef);
    return mergeRefs(...list);
  }, [virtualRef, canOpenMenu, rowContextMenu.targetRef]);

  return (
    <TreeNodeRow
      {...finalRowProps}
      ref={refs}
      mods={rowMods}
      tokens={rowTokens}
      data-element="Row"
      data-qa-key={String(node.key)}
      data-index={virtualIndex}
    >
      <TreeRowItem
        {...gridCellProps}
        {...restUserProps}
        size={size}
        isSelected={isSelected}
        isDisabled={isDisabled}
        mods={itemMods}
        icon={toggleNode ?? checkboxNode}
        prefix={composedPrefix}
        actions={composedActions}
        styles={rowStyles}
      >
        {data.title}
      </TreeRowItem>
      {menuExposed && rowContextMenu.rendered}
    </TreeNodeRow>
  );
}

export const TreeNode = memo(TreeNodeInner);
