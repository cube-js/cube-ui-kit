import { FocusableRef, PressEvent } from '@react-types/shared';
import { Styles, tasty } from '@tenphi/tasty';
import {
  forwardRef,
  HTMLAttributes,
  KeyboardEvent,
  ReactNode,
  useMemo,
  useRef,
  useState,
} from 'react';

import { CubeUseActionProps, useAction } from '../../hooks/use-action';
import { mergeRefs } from '../../hooks/use-combined-refs';
import { useEvent } from '../../hooks/use-event';
import { useDismissParentPopover } from '../../hooks/use-popover-sync';
import { useI18n } from '../../i18n/use-i18n';
import { MoreIcon } from '../../icons/MoreIcon';
import { mergeProps } from '../../utils/merge-props';
import { CubeItemProps, Item, ItemGridActionsProps } from '../Item/Item';
import { CubeItemActionProps, ItemAction } from '../ItemAction/ItemAction';
import {
  ItemActionsWrapper,
  ItemActionsWrapperProps,
} from '../ItemActionsWrapper/ItemActionsWrapper';
import { ItemBadge } from '../ItemBadge/ItemBadge';
import { isMenuKey, takeMenuKey } from '../Menu/context-menu-keys';
import { CONTEXT_MENU_TARGET_ATTRIBUTE } from '../Menu/context-menu-target';
import { CubeMenuProps, Menu } from '../Menu/Menu';
import { getMenuLabel } from '../Menu/menu-label';
import { CubeMenuTriggerProps, MenuTrigger } from '../Menu/MenuTrigger';
import { useContextMenu } from '../Menu/use-context-menu';
import { isMenuEmpty } from '../TableBase/row-menu';

export interface CubeItemButtonProps
  // The actions run is a sibling of the button: see `ItemGridActionsProps`.
  extends
    Omit<CubeItemProps, 'size' | 'hiddenActionsSpace' | ItemGridActionsProps>,
    // `contextMenu` is ours, not the obsolete DOM attribute of that name.
    Omit<CubeUseActionProps, keyof CubeItemProps | 'as' | 'contextMenu'> {
  /**
   * The row's trailing controls, rendered beside the button rather than inside
   * it. Pass `null` to keep an empty run — the row reserves no space for it, and
   * the button is not remounted when the actions arrive later.
   */
  actions?: ReactNode;
  /**
   * How auto-hidden actions get their space. Only applies when `autoHideActions` is true.
   * - `collapse`: hidden actions take no width; shown, they narrow the label.
   * - `preserve`: hidden actions keep their width; only their opacity changes.
   *
   * `Item`'s `suffix` mode is not offered: the run sits beside the button, at
   * the row's end, and cannot take the suffix's place inside it.
   * @default "collapse"
   */
  hiddenActionsSpace?: 'collapse' | 'preserve';
  size?: Omit<CubeItemProps['size'], 'inline'>;
  wrapperStyles?: Styles;
  /**
   * Extra props spread on the actions run's container, e.g. event handlers.
   * Only meaningful together with `actions` or `menu`.
   */
  actionsProps?: HTMLAttributes<HTMLDivElement>;
  /**
   * The row's menu items (`Menu.Item`, `Menu.Section`). `contextMenu` says how
   * they are reached: a `⋮` action after the other `actions`, a right-click,
   * touch long press or Shift+F10 on the row, or both. A menu with no items
   * shows nothing: give `menu` from the first render, even empty, when its
   * items arrive later, so the row keeps its button and the focus on it.
   */
  menu?: ReactNode;
  /** Props for the row's `Menu`, such as `onAction`. */
  menuProps?: Partial<CubeMenuProps<object>>;
  /**
   * Props for the `⋮` action, such as its `icon`, `aria-label` or `styles`.
   * Its `aria-label` names the menu too, opened either way.
   */
  menuTriggerProps?: Partial<CubeItemActionProps>;
  /**
   * How `menu` is reached, as on `Tabs`:
   * - `false`: the `⋮` action only.
   * - `true`: the `⋮` action, and a right-click, touch long press or Shift+F10
   *   on the row.
   * - `'context-only'`: the right-click, touch long press and Shift+F10 only.
   *
   * Set it from the start rather than later: the row's markup changes when it
   * first gets a context menu.
   * @default false
   */
  contextMenu?: boolean | 'context-only';
  /**
   * Where the menu opens from the `⋮` action and from the keyboard. Beside
   * the row by default, so it doesn't cover the rows under it. A right-click
   * opens it at the pointer, and a long press above the finger.
   * @default "right top"
   */
  menuPlacement?: CubeMenuTriggerProps['placement'];
}

const StyledItem = tasty(Item, {
  as: 'button',
  type: 'item',
  theme: 'default',
  styles: {
    recipe: 'reset button',
    placeContent: 'center stretch',
    // A raised outline or primary button, as `Button` is.
    shadow: {
      '': false,
      'type=outline | type=outline-2': '$button-shadow',
      'type=primary': '$button-primary-shadow',
    },
  },
});

interface ContextMenuActionsWrapperProps extends ItemActionsWrapperProps {
  /** The menu's props, its items as `children`. */
  menuProps: Partial<CubeMenuProps<object>>;
  placement: CubeMenuTriggerProps['placement'];
  /** Whether the row answers to a right-click, long press and Shift+F10 now. */
  isEnabled: boolean;
}

/**
 * The actions wrapper of a row with a context menu: the wrapper is the menu's
 * target, so a right-click, long press or menu key anywhere on the row opens
 * it. A separate component so that only such rows pay for the hook.
 */
function ContextMenuActionsWrapper(props: ContextMenuActionsWrapperProps) {
  const { menuProps, placement, isEnabled, children, ...wrapperProps } = props;
  // The row's placement is for a menu key's opening only: a right-click and a
  // long press open at the pointer, as on every other target.
  const contextMenu = useContextMenu<HTMLDivElement, CubeMenuProps<object>>(
    Menu,
    undefined,
    menuProps as CubeMenuProps<object>,
    { elementPlacement: placement },
  );

  return (
    <ItemActionsWrapper
      {...wrapperProps}
      ref={isEnabled ? contextMenu.targetRef : undefined}
    >
      {(state) => (
        <>
          {children(state)}
          {contextMenu.rendered}
        </>
      )}
    </ItemActionsWrapper>
  );
}

const ItemButton = forwardRef(function ItemButton(
  allProps: CubeItemButtonProps,
  ref: FocusableRef<HTMLElement>,
) {
  const {
    mods,
    to,
    htmlType,
    as,
    type = 'item',
    theme = 'default',
    onPress,
    // Extract react-aria press callbacks to prevent them from leaking to DOM via rest.
    // These are handled by useButton inside useAction.
    onPressStart: _onPressStart,
    onPressEnd: _onPressEnd,
    onPressChange: _onPressChange,
    onPressUp: _onPressUp,
    // Consumed by useAction (it reads `allProps`); kept off the DOM element.
    navigationOptions: _navigationOptions,
    label: _label,
    actions,
    actionsProps,
    size = 'medium',
    wrapperStyles,
    autoHideActions = false,
    hiddenActionsSpace,
    preserveActionsSpace = false,
    disableActionsFocus = false,
    isDisabled,
    isLoading = false,
    menu,
    menuProps,
    menuTriggerProps,
    contextMenu = false,
    menuPlacement = 'right top',
    ...rest
  } = allProps as CubeItemButtonProps & {
    as?: 'a' | 'button' | 'div' | 'span';
  };
  const { t } = useI18n();

  // Loading state makes the component disabled (same logic as Item)
  const finalIsDisabled =
    isDisabled === true || (isLoading && isDisabled !== false);

  // `preserveActionsSpace` is the deprecated spelling of `"preserve"`.
  const isActionsSpacePreserved =
    (hiddenActionsSpace ?? (preserveActionsSpace ? 'preserve' : 'collapse')) ===
    'preserve';

  // Default: pressing an ItemButton inside an open popover closes that
  // popover. Opt-outs: `data-popover-trigger` on self (applied by
  // FilterPicker / Picker / Select / MenuTrigger for their own triggers) and
  // `data-popover-keep` or `data-popover-keep-on-press` (presses only, see
  // Button) on self or any ancestor. Modals don't subscribe.
  const dismissParentPopover = useDismissParentPopover();
  const buttonElementRef = useRef<HTMLElement | null>(null);

  const wrappedOnPress = useEvent((e: PressEvent) => {
    onPress?.(e);
    const el = buttonElementRef.current;
    if (!el) return;
    if (el.hasAttribute('data-popover-trigger')) return;
    if (el.closest('[data-popover-keep], [data-popover-keep-on-press]')) {
      return;
    }
    dismissParentPopover(el);
  });

  const { actionProps } = useAction(
    {
      ...(allProps as any),
      htmlType,
      to,
      as,
      mods,
      isDisabled: finalIsDisabled,
      onPress: wrappedOnPress,
    },
    ref,
  );

  // Merge the useAction-supplied ref with our internal ref so the dismiss
  // wrapper can read the rendered DOM node at press time.
  const combinedRef = useMemo(
    () => mergeRefs(actionProps.ref as any, buttonElementRef),
    [actionProps.ref],
  );

  // ---- Menu ----------------------------------------------------------------

  const hasMenu = !isMenuEmpty(menu);
  const hasMenuAction = hasMenu && contextMenu !== 'context-only';
  const isContextMenuEnabled =
    hasMenu && contextMenu !== false && !finalIsDisabled;
  // Controlled, so Shift+F10 on the row can open the `⋮` menu. Closed when the
  // `⋮` goes away, so it doesn't open by itself when the `⋮` comes back.
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  if (isMenuOpen && !hasMenuAction) {
    setIsMenuOpen(false);
  }

  // Once a row has a context menu it keeps the wrapper that binds it, for the
  // same reason it keeps its actions wrapper (below): swapping it would
  // remount the button. State set during render, not a ref, so the compiler
  // can read it.
  const [hasHadContextMenu, setHasHadContextMenu] = useState(
    contextMenu !== false,
  );

  if (contextMenu !== false && !hasHadContextMenu) {
    setHasHadContextMenu(true);
  }

  const menuAction = hasMenuAction ? (
    <MenuTrigger
      isOpen={isMenuOpen}
      placement={menuPlacement}
      onOpenChange={setIsMenuOpen}
    >
      <ItemAction
        icon={<MoreIcon />}
        aria-label={t('itemButton.actions', 'Actions')}
        {...menuTriggerProps}
      />
      <Menu {...menuProps}>{menu}</Menu>
    </MenuTrigger>
  ) : null;

  const allActions = menuAction ? (
    <>
      {actions}
      {menuAction}
    </>
  ) : (
    actions
  );

  // Shift+F10 and the Menu key open the `⋮` menu when the row has one. Without
  // it the context menu's target takes the key and opens it beside the row.
  const onMenuKeyDown =
    hasMenuAction && !finalIsDisabled && !menuTriggerProps?.isDisabled
      ? (event: KeyboardEvent) => {
          if (!isMenuKey(event)) return;

          takeMenuKey(event);
          setIsMenuOpen(true);
        }
      : undefined;

  // Once a row has had actions it keeps the wrapper, even after they go away.
  // Adding or removing a DOM level around the button remounts it — losing focus,
  // any running transition, and the element every ref in the tree is holding —
  // and a row whose actions come and go with a permission or a loading flag
  // would do that on every flip. The empty run reserves nothing: it publishes
  // a width of 0, so the row keeps no space for it, and costs one entry in a
  // shared size observer.
  //
  // `null` is how a caller asks for the run up front — "there is a run here, it
  // just has nothing in it right now" — so a row that knows its actions are
  // coming never has to remount to receive them. Only `undefined` means the row
  // has no run at all. `menu` reserves it the same way, even before it has
  // items, and a context menu needs the wrapper too: it is the target.
  // State set during render, so React re-renders before it commits and the
  // first commit with actions already has the wrapper.
  const needsWrapper =
    allActions !== undefined || menu !== undefined || hasHadContextMenu;
  const [withWrapper, setWithWrapper] = useState(needsWrapper);

  if (needsWrapper && !withWrapper) {
    setWithWrapper(true);
  }

  // `isSelected` on a button is a toggle state, so it reads as `aria-pressed`,
  // as `Button` does. Skipped on a link (`to`), for a call site's own `role` (a
  // tab or option wants `aria-selected`), and on a trigger that reports
  // `aria-expanded`, which is its state instead. An explicit value still wins.
  //
  // Set after the spread: `useButton` always returns an `aria-pressed` key,
  // undefined when the caller passed none, which would overwrite it.
  const ariaPressed =
    allProps['aria-pressed'] ??
    (allProps.isSelected != null &&
    actionProps.as !== 'a' &&
    allProps.role == null &&
    allProps['aria-expanded'] == null
      ? allProps.isSelected
      : undefined);

  const renderButton = (
    showActions: boolean,
    skipActionsWidthTransition = false,
  ) => (
    <StyledItem
      // Two different questions. `insideWrapper` is "am I laid out for a
      // sibling run", which stays true so the DOM does not restructure;
      // `actions` is "is there anything in that run to reserve width for",
      // which must go back to false when the run empties — it drives the
      // two-square minimum width and the suffix's padding, and a row that
      // reserved space for nothing would sit wider than it needs to.
      insideWrapper={withWrapper}
      showActions={showActions}
      skipActionsWidthTransition={skipActionsWidthTransition}
      hiddenActionsSpace={isActionsSpacePreserved ? 'preserve' : undefined}
      actions={allActions ? true : undefined}
      {...(mergeProps(
        rest,
        actionProps,
        onMenuKeyDown ? { onKeyDown: onMenuKeyDown } : undefined,
      ) as any)}
      aria-pressed={ariaPressed}
      ref={combinedRef}
      data-popover-dismiss=""
      // A link row is the item its context menu belongs to: marked, it opens
      // the menu rather than keeping the browser's link menu
      // (`isNativeMenuTarget`).
      {...{
        [CONTEXT_MENU_TARGET_ATTRIBUTE]:
          isContextMenuEnabled && actionProps.as === 'a' ? '' : undefined,
      }}
      htmlType={actionProps.type}
      type={type}
      theme={theme}
      size={size}
      isLoading={isLoading}
      isDisabled={isDisabled}
    />
  );

  if (withWrapper) {
    const wrapperProps = {
      type,
      theme,
      size: size as CubeItemProps['size'],
      mods,
      styles: wrapperStyles,
      actions: allActions,
      actionsProps,
      autoHideActions,
      preserveActionsSpace: isActionsSpacePreserved,
      disableActionsFocus,
      isDisabled: finalIsDisabled,
      children: ({
        showActions,
        skipActionsWidthTransition,
      }: {
        showActions: boolean;
        skipActionsWidthTransition: boolean;
      }) => renderButton(showActions, skipActionsWidthTransition),
    };

    return hasHadContextMenu ? (
      <ContextMenuActionsWrapper
        {...wrapperProps}
        // Named like the `⋮`, which names the other menu: this one has no
        // trigger to take a name from.
        menuProps={{
          ...menuProps,
          'aria-label': getMenuLabel(
            menuProps,
            menuTriggerProps?.['aria-label'] ??
              t('itemButton.actions', 'Actions'),
          ),
          children: menu,
        }}
        placement={menuPlacement}
        isEnabled={isContextMenuEnabled}
      />
    ) : (
      <ItemActionsWrapper {...wrapperProps} />
    );
  }

  return renderButton(false);
});

const _ItemButton = Object.assign(ItemButton, {
  Action: ItemAction,
  Badge: ItemBadge,
});

export { _ItemButton as ItemButton };
export type {
  CubeItemButtonProps as ItemButtonProps,
  CubeItemActionProps as ItemActionProps,
};
