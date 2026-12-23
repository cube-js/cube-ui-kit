import { ClearPressResponder } from '@react-aria/interactions';
import { FocusableElement, Key, Node } from '@react-types/shared';
import { Styles } from '@tenphi/tasty';
import {
  AnchorHTMLAttributes,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  useContext,
  useRef,
} from 'react';
import { FocusRing, useMenuItem } from 'react-aria';
import { TreeState } from 'react-stately';

import { RightIcon } from '../../icons/RightIcon';
import { isItemDisabled } from '../../utils/disabled-behavior';
import { getDisabledElementProps } from '../../utils/disabled-props';
import { mergeProps } from '../../utils/merge-props';
import {
  COLLECTION_ITEM_CLICK,
  filterCollectionItemProps,
} from '../CollectionItem/CollectionItem';
import {
  followItemLink,
  hasLinkModifier,
  opensElsewhere,
  resolveItemLink,
  useItemLink,
  useModifiedLinkPress,
} from '../Item/item-link';
import { ItemWithNativeLinks } from '../Item/ItemWithNativeLinks';

import { recordMenuActivation } from './menu-action';
import { CURRENT_DOCUMENT_LINK } from './MenuCollectionItem';
import { useMenuContext } from './MenuContext';
import { SubmenuTriggerContext } from './SubmenuTriggerContext';

export type MenuSelectionType = 'checkbox' | 'radio' | 'checkmark';

export interface MenuItemProps<T> {
  item: Node<T>;
  /**
   * The item element's id. A menu whose focus stays elsewhere — `CommandMenu`
   * keeps it in its search input — points `aria-activedescendant` at it.
   */
  id?: string;
  state: TreeState<T>;
  styles?: Styles;
  isVirtualized?: boolean;
  isDisabled?: boolean;
  onAction?: (key: Key) => void;
  size?: 'small' | 'medium' | (string & {});
}

// A menu item's enter handler starts React Aria's hover, which focuses the
// item, and resumes a press that comes back onto it. This lets through an
// enter with a button held, as a press dragged back onto its item has. A
// drag that began elsewhere passes too, and focuses the item it crosses as a
// press on it would. Leaving moves no focus.
function onlyWithButtonHeld<E extends { buttons: number }>(
  handler: ((event: E) => void) | undefined,
) {
  return (
    handler &&
    ((event: E) => {
      if (event.buttons !== 0) handler(event);
    })
  );
}

// The primary control owns accessibility; the list row keeps styling and presses.
function splitMenuItemProps(props: Record<string, any>, semanticId = false) {
  const rowProps: Record<string, any> = {};
  const semanticProps: Record<string, any> = {};
  for (const [key, value] of Object.entries(props)) {
    if (
      (key.startsWith('aria-') && key !== 'aria-hidden') ||
      (semanticId && key === 'id') ||
      [
        'role',
        'tabIndex',
        'onFocus',
        'onBlur',
        'data-key',
        'data-collection',
      ].includes(key)
    )
      semanticProps[key] = value;
    else rowProps[key] = value;
  }
  return { rowProps, semanticProps };
}

function primaryMenuItemProps(
  ariaProps: Record<string, any>,
  consumerProps: Record<string, any>,
  isLink: boolean,
  id: string | undefined,
  type: string | undefined,
) {
  const props = mergeProps(ariaProps, consumerProps);
  // Destinations cannot change the menu's checked selection.
  if (isLink) {
    props.role = 'menuitem';
    props['aria-checked'] = undefined;
  }
  if (!('aria-labelledby' in consumerProps)) {
    props['aria-labelledby'] =
      consumerProps['aria-label'] != null
        ? undefined
        : id && type !== 'header' && type !== 'card'
          ? id
          : ariaProps['aria-labelledby'];
  }
  props['aria-hidden'] = undefined;
  props['data-menu-native-primary'] = '';
  return props;
}

/** @private */
export function MenuItem<T>(props: MenuItemProps<T>) {
  const submenuContext = useContext(SubmenuTriggerContext);
  return !submenuContext ? (
    <MenuLinkItem {...props} />
  ) : (
    <MenuItemContent {...props} />
  );
}

function MenuLinkItem<T>(props: MenuItemProps<T>) {
  const activatedLink = useRef<HTMLAnchorElement>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const { to, href, navigationOptions } = props.item.props;
  const link = resolveItemLink(
    to,
    href,
    props.item.props[CURRENT_DOCUMENT_LINK],
  );
  const { href: linkHref, navigation } = useItemLink(link, navigationOptions);
  const itemProps = props.item.props;
  const onNativeLinkElement = (element: HTMLAnchorElement | null) => {
    linkRef.current = element;
  };
  const onClick = (event: MouseEvent<FocusableElement>) => {
    const target = event.target as Element;
    activatedLink.current =
      target.closest?.<HTMLAnchorElement>('a[data-menu-native-link]') ??
      linkRef.current;
    itemProps[COLLECTION_ITEM_CLICK]?.(event);
  };
  return (
    <MenuItemContent
      {...props}
      nativeLinkHref={linkHref}
      onNativeLinkElement={onNativeLinkElement}
      onClick={onClick}
      onNavigate={(event) => {
        const anchor = activatedLink.current;
        if (
          !anchor?.hasAttribute('href') ||
          event.defaultPrevented ||
          event.button !== 0
        )
          return;
        followItemLink(anchor, event, link, navigation, navigationOptions);
      }}
    />
  );
}

function MenuItemContent<T>(
  props: MenuItemProps<T> & {
    nativeLinkHref?: string;
    onNativeLinkElement?: (element: HTMLAnchorElement | null) => void;
    onNavigate?: (event: MouseEvent<FocusableElement>) => void;
    onClick?: (event: MouseEvent<FocusableElement>) => void;
  },
) {
  const { item, state, styles, isVirtualized, onAction, size, id } = props;
  const { onClose, closeOnSelect, isSubmenu, isClosing } = useMenuContext();
  const { rendered, key, props: itemProps } = item;

  // Check if this item is wrapped in a SubmenuTriggerContext
  const submenuContext = useContext(SubmenuTriggerContext);

  // Filter out service props (react-stately and parent-handled props)
  // All remaining props are safe to pass to Item component
  const {
    to: _to,
    navigationOptions: _navigationOptions,
    routerOptions: _routerOptions,
    href: _href,
    target: _target,
    rel: _rel,
    download: _download,
    ping: _ping,
    referrerPolicy: _referrerPolicy,
    hrefLang: _hrefLang,
    // A control pinned inside the `menuitem` is one no key reaches, so a menu
    // item takes none. Its type rejects them too; this covers JavaScript
    // callers.
    pinnedActions: _pinnedActions,
    // The menu's selection state decides it, and `Item` would render it as
    // an `aria-selected` a menu item does not take.
    isSelected: _isSelected,
    isIndeterminate,
    ...filteredItemProps
  } = filterCollectionItemProps(itemProps);

  // Extract specific props that need special handling
  const { hotkeys, mods: itemMods, qa: itemQa } = filteredItemProps;

  const isDisabledKey =
    isItemDisabled(state, key) ||
    submenuContext?.isDisabled ||
    (filteredItemProps.isLoading && filteredItemProps.isDisabled !== false);

  const ref = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLElement>(null);
  const restoreFocusRef = useRef(false);
  const elementRef = ref;
  const updateSemanticElement = (element: HTMLElement | null) => {
    if (!element)
      restoreFocusRef.current =
        ref.current === ref.current?.ownerDocument.activeElement;
    ref.current = element;
    if (element && restoreFocusRef.current) {
      restoreFocusRef.current = false;
      element.focus({ preventScroll: true });
    }
  };

  const isLink = itemProps.href != null && !submenuContext;

  const {
    menuItemProps: ariaMenuItemProps,
    labelProps,
    descriptionProps,
    keyboardShortcutProps,
    isFocused,
    isSelected,
    isPressed,
    isDisabled,
  } = useMenuItem(
    {
      // A submenu's trigger carries the id its submenu is labelled by.
      id: id ?? itemProps.id ?? submenuContext?.triggerProps?.id,
      isSelected: state.selectionManager.isSelected(key),
      isDisabled: isDisabledKey,
      'aria-label': item['aria-label'],
      'aria-haspopup': submenuContext ? 'menu' : undefined,
      'aria-expanded': submenuContext
        ? submenuContext.isOpen
          ? 'true'
          : 'false'
        : undefined,
      'aria-controls': submenuContext?.triggerProps?.['aria-controls'],
      key,
      onClose: submenuContext ? undefined : onClose, // Don't close menu for submenu triggers
      closeOnSelect: submenuContext ? false : closeOnSelect, // Don't close on submenu trigger selection
      isVirtualized,
      onAction,
      onClick: (event) => {
        (props.onClick ?? itemProps[COLLECTION_ITEM_CLICK])?.(event);
        // React Aria runs the menu's `onAction` right after this handler.
        recordMenuActivation(state, {
          opensElsewhere: isLink && opensElsewhere(itemProps, event),
        });
        if (submenuContext?.onAction) {
          // A tap has no hover to move the highlight first, so the item that
          // opens the submenu takes it here.
          state.selectionManager.setFocusedKey(key);
          submenuContext.onAction();
        }
      },
    },
    state,
    elementRef,
  );

  // Only a `menuitemcheckbox` takes `aria-checked="mixed"`. A selected item
  // shows as selected: a press clears it, so the dash, which promises that a
  // press selects, would mislead.
  const isMixed =
    isIndeterminate === true &&
    !isSelected &&
    !isLink &&
    !submenuContext &&
    state.selectionManager.selectionMode === 'multiple';

  const menuItemProps = {
    ...ariaMenuItemProps,
    // A sub-menu is a focus scope nested in its menu's, so a Tab stop in it
    // would take the Tab that leaves the menu: its focused item keeps -1, as
    // its list does (see `isSubmenu`). Hovered back to its parent, the
    // pointer would leave that item a Tab stop while the sub-menu waits to
    // close.
    ...(isSubmenu && ariaMenuItemProps.tabIndex === 0 && { tabIndex: -1 }),
    // React Aria reports checked or not; the mixed state is ours.
    ...(isMixed && { 'aria-checked': 'mixed' as const }),
    // A closing menu shrinks and fades under a still pointer. A hover there
    // would focus an item behind the surface the action opened, and the
    // menu would hand that focus back to its trigger as it unmounts. A
    // submenu the hover opens then closes no other popover (`SubMenuTrigger`).
    ...(isClosing && {
      onPointerEnter: onlyWithButtonHeld(ariaMenuItemProps.onPointerEnter),
      onMouseEnter: onlyWithButtonHeld(ariaMenuItemProps.onMouseEnter),
    }),
  };

  // Selection indicator will be handled by Item component
  const isVirtualFocused = state.selectionManager.focusedKey === key;

  // `mergeProps` chains handlers rather than replacing them, so a handler of
  // the item's own passed to it again runs twice. `onKeyDown` used to be: Enter
  // and Space each click the item, so every keyboard activation fired
  // `onAction` twice. It is taken out here and passed once.
  const {
    onKeyDown: itemOnKeyDown,
    onPointerDown: itemOnPointerDown,
    onPointerUp: itemOnPointerUp,
    href: _renderedHref,
    target: _renderedTarget,
    rel: _renderedRel,
    download: _renderedDownload,
    ping: _renderedPing,
    referrerPolicy: _renderedPolicy,
    hrefLang: _renderedHrefLang,
    ...itemOwnProps
  } = menuItemProps as typeof menuItemProps &
    AnchorHTMLAttributes<HTMLAnchorElement>;
  const primaryInCell =
    isLink ||
    (!!filteredItemProps.actions && filteredItemProps.actions !== true);
  const { rowProps: rowItemProps, semanticProps } = splitMenuItemProps(
    itemOwnProps,
    props.id != null,
  );
  const { rowProps: rowConsumerProps, semanticProps: consumerSemanticProps } =
    splitMenuItemProps(filteredItemProps);
  // React Aria labels the item by its visible label even when the consumer
  // names it, and `aria-labelledby` outranks `aria-label`: drop it, as
  // `primaryMenuItemProps` does for the primary in a cell.
  const plainItemProps =
    consumerSemanticProps['aria-label'] != null &&
    !('aria-labelledby' in consumerSemanticProps)
      ? { ...itemOwnProps, 'aria-labelledby': undefined }
      : itemOwnProps;
  const { onPointerDown, onPointerUp } = useModifiedLinkPress<FocusableElement>(
    isLink,
    itemOnPointerDown,
    itemOnPointerUp,
  );
  const onKeyDown = (e: KeyboardEvent<FocusableElement>) => {
    // Inline controls own activation; the menu handles their row navigation.
    if ((e.target as HTMLElement).closest('[data-element="Actions"]')) return;
    if (primaryInCell && (e.key === ' ' || e.key === 'Enter')) {
      if (e.nativeEvent.isComposing || (e.key === ' ' && e.repeat)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (isLink && hasLinkModifier(e)) {
        itemOnKeyDown?.(e);
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.dispatchEvent(
          new window.MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            detail: 1,
            ctrlKey: e.ctrlKey,
            metaKey: e.metaKey,
            altKey: e.altKey,
            shiftKey: e.shiftKey,
          }),
        );
        return;
      }
    }
    if (submenuContext?.onKeyDown) {
      // The submenu goes first; a key it handles is not the item's too.
      submenuContext.onKeyDown?.(e);
      if (!e.defaultPrevented) itemOnKeyDown?.(e);
    } else itemOnKeyDown?.(e);
    // Aria records Enter but expects an A to have native link activation.
    if (
      primaryInCell &&
      !isLink &&
      !submenuContext &&
      e.key === 'Enter' &&
      !e.repeat &&
      !e.nativeEvent.isComposing
    ) {
      e.preventDefault();
      e.stopPropagation();
      elementRef.current?.click();
    }
  };

  const mods = {
    ...itemMods,
    focused: isFocused || isVirtualFocused,
    pressed: isPressed,
    // As a mod rather than `Item`'s `isSelected`, which would add an
    // `aria-selected` a menu item does not take: React Aria reports the
    // selection as `aria-checked`.
    selected: isSelected,
    // `Item` draws a dash in `icon="checkmark"`'s slot for it.
    indeterminate: isMixed,
    disabled: isDisabled,
    submenu: !!submenuContext,
    menuitem: true,
  };

  const nativeLinkProps: AnchorHTMLAttributes<HTMLAnchorElement> = {
    href: isLink && !isDisabled ? props.nativeLinkHref : undefined,
    target: itemProps.target,
    rel: itemProps.rel,
    download: itemProps.download,
    ping: itemProps.ping,
    referrerPolicy: itemProps.referrerPolicy,
    hrefLang: itemProps.hrefLang,
    tabIndex: -1,
    'aria-hidden': isLink || undefined,
    role: 'none',
    onMouseDown: (event) => {
      if (!isDisabled && menuItemProps.tabIndex != null)
        elementRef.current?.focus({ preventScroll: true });
      event.preventDefault();
    },
  };

  const content = (
    <FocusRing>
      <ItemWithNativeLinks
        {...mergeProps(
          primaryInCell ? rowItemProps : plainItemProps,
          primaryInCell ? rowConsumerProps : filteredItemProps,
          {
            'data-popover-trigger': true,
            qa: itemQa ? itemQa : `MenuItem-${key}`,
            mods,
            styles,
            style: filteredItemProps.style,
            'data-size': size,
            as: 'li',
            onClick: isDisabled ? undefined : props.onNavigate,
            labelProps,
            descriptionProps,
            keyboardShortcutProps,
            'data-has-submenu': submenuContext ? true : undefined,
            // Chained after the item's own hover handlers.
            onPointerEnter: submenuContext?.onPointerEnter,
            onPointerLeave: submenuContext?.onPointerLeave,
            onBlur: submenuContext?.onBlur,
          },
        )}
        {...{
          onKeyDown: (event: KeyboardEvent<FocusableElement>) => {
            onKeyDown(event);
            filteredItemProps.onKeyDown?.(event);
          },
          onPointerDown: (event: PointerEvent<FocusableElement>) => {
            onPointerDown(event);
            filteredItemProps.onPointerDown?.(event);
          },
          onPointerUp: (event: PointerEvent<FocusableElement>) => {
            onPointerUp(event);
            filteredItemProps.onPointerUp?.(event);
          },
        }}
        role={primaryInCell ? 'none' : itemOwnProps.role}
        ref={submenuContext?.triggerRef ?? rowRef}
        nativeLinkProps={nativeLinkProps}
        onInlineFocus={
          primaryInCell
            ? (e) => {
                state.selectionManager.setFocused(false);
                state.selectionManager.setFocusedKey(key);
                e.stopPropagation();
              }
            : undefined
        }
        nativeMenuItemProps={
          primaryInCell
            ? mergeProps(
                primaryMenuItemProps(
                  semanticProps,
                  consumerSemanticProps,
                  isLink,
                  props.id,
                  filteredItemProps.type,
                ),
                // `Item` drops the row's key handlers while it is disabled, and
                // the keyboard focuses this primary, not the row: keep Enter and
                // Space from running their default action (Space scrolls).
                getDisabledElementProps({ isDisabled, keepEvents: true })
                  .inertProps,
              )
            : undefined
        }
        nativeMenuItemShouldFocus={isFocused && menuItemProps.tabIndex != null}
        nativeMenuItemName={{
          label: consumerSemanticProps['aria-label'],
          labelledBy: consumerSemanticProps['aria-labelledby'],
        }}
        onNativeLinkElement={(element) => {
          if (primaryInCell) updateSemanticElement(element);
          props.onNativeLinkElement?.(element);
        }}
        onNativeElement={(element) => {
          if (!primaryInCell) updateSemanticElement(element);
        }}
        actions={
          primaryInCell &&
          filteredItemProps.actions &&
          filteredItemProps.actions !== true ? (
            <ClearPressResponder>
              {filteredItemProps.actions}
            </ClearPressResponder>
          ) : (
            filteredItemProps.actions
          )
        }
        disableActionsFocus={true}
        rightIcon={submenuContext ? <RightIcon /> : filteredItemProps.rightIcon}
        defaultTooltipPlacement="right"
        isDisabled={isDisabled}
        size={size === 'small' ? 'small' : 'medium'}
      >
        {rendered}
      </ItemWithNativeLinks>
    </FocusRing>
  );

  return content;
}
