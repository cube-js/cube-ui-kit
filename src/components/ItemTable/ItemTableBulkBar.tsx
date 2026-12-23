import { getFocusableTreeWalker } from '@react-aria/focus';
import { getInteractionModality } from '@react-aria/interactions';
import { tasty } from '@tenphi/tasty';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { useEvent } from '../../hooks/use-event';
import { useI18n } from '../../i18n/use-i18n';
import { CloseIcon } from '../../icons/CloseIcon';
import { DirectionIcon } from '../../icons/DirectionIcon';
import { Button } from '../Button/Button';
import { Menu } from '../Menu/Menu';
import { MenuTrigger } from '../Menu/MenuTrigger';
import { SubMenuTrigger } from '../Menu/SubMenuTrigger';
import { Text } from '../Text/Text';

import { useItemTableChrome } from './ItemTableToolbar';

import type { Styles } from '@tenphi/tasty';
import type { FocusEvent, RefObject } from 'react';
import type { CubeTableBulkAction } from './types';

const BarElement = tasty({
  qa: 'ItemTableBulkBar',
  as: 'div',
  styles: {
    display: 'flex',
    flow: 'row',
    gap: '1x',
    placeItems: 'center',
    boxSizing: 'border-box',

    /**
     * `floating` lifts the bar out of the grid and centres it over the body, so
     * it never changes the table's height — a bar that pushed the rows down
     * would move the very row the user is about to click.
     */
    position: { '': 'static', floating: 'absolute' },
    // The body's grid area: positioned against the whole table, the bar would
    // cover the footer's page control. The end line is explicit because an
    // absolute item's `auto` end is the table's edge, not the next line.
    gridRow: { '': 'auto', floating: '2 / 3' },
    inset: { '': 'auto', floating: 'auto auto 2x 50%' },
    translate: { '': false, floating: '-50% 0' },
    zIndex: { '': 'auto', floating: 10 },
    // A raised surface rather than an inverted "toast": `#dark` flips to a light
    // colour under the dark theme, which would put white text on a light bar.
    fill: { '': '#clear', floating: '#surface' },
    color: '#surface-text',
    border: { '': false, floating: true },
    radius: { '': 0, floating: '1cr' },
    shadow: { '': false, floating: '0 1x 3x #shadow' },
    padding: { '': 0, floating: '1x 1.5x' },
    // `max-content`, not `auto`: an absolute box with `left: 50%` would shrink
    // to the half of the table right of its left edge and cut every label.
    width: { '': 'auto', floating: 'initial max-content (100% - 4x)' },
  },
});

export interface ItemTableBulkBarProps<T = any> {
  actions: CubeTableBulkAction<T>[];
  /** @default 'floating' */
  placement?: 'floating' | 'toolbar';
  styles?: Styles;
}

/** The dialog `element` sits in, unless `root` sits in that dialog too. */
function findDialog(element: Element | null, root: Element | null) {
  const dialog = element?.closest('[role="dialog"], [role="alertdialog"]');

  return dialog && !dialog.contains(root) ? dialog : null;
}

/**
 * Calls back once `dialog` has left the page, and any dialog that has focus
 * then. Never, if `root` leaves the page first.
 *
 * It watches the page because nothing tells that a dialog is gone: React Aria
 * reports a focus restore on the element that gets it, and that one went with
 * the bar.
 */
function onDialogGone(dialog: Element, root: Element, callback: () => void) {
  const observer = new MutationObserver(check);

  function check() {
    if (root.isConnected && dialog.isConnected) return;

    observer.disconnect();

    if (!root.isConnected) return;

    // A frame later: React Aria restores focus in the frame it asked for as
    // the dialog unmounted, ahead of this one.
    requestAnimationFrame(() => {
      const next = findDialog(root.ownerDocument.activeElement, root);

      if (next) onDialogGone(next, root, callback);
      else callback();
    });
  }

  observer.observe(root.ownerDocument.body, { childList: true, subtree: true });
  check();
}

/**
 * Moves focus into the table when a key press takes the bar away, which would
 * otherwise drop it to the page. The first control is the header's "Select all"
 * checkbox, when the table has one. A mouse or touch press moves nothing, and
 * neither does an action that moved focus itself.
 *
 * An action that opened a dialog has focus there as the bar goes, or is about
 * to get it back. Focus moves once that dialog has gone, if it is lost then.
 *
 * Returns the bar's event handlers. React bubbles the events of a menu's portal
 * through them, so a press in a bulk action's menu counts as one in the bar.
 */
function useFocusAfterBar(
  isShown: boolean,
  rootRef: RefObject<HTMLElement | null>,
) {
  const hasFocusRef = useRef(false);
  // Read at the press, not as the bar goes: a slow action can outlast it, and
  // moving the mouse meanwhile changes the modality.
  const isKeyPressRef = useRef(false);

  // The dialog that took focus from the bar.
  const dialogRef = useRef<Element | null>(null);

  const onBarGone = useEffectEvent(() => {
    const root = rootRef.current;
    const hadFocus = hasFocusRef.current;
    const lastDialog = dialogRef.current;

    // A focused element removed with the bar fires no `blur`.
    hasFocusRef.current = false;
    dialogRef.current = null;

    if (!root || !isKeyPressRef.current) return;

    // With no `blur`, a dialog that took focus as the bar went has it now.
    const dialog = hadFocus
      ? findDialog(root.ownerDocument.activeElement, root)
      : lastDialog;

    const focusTable = () => {
      const table = root.querySelector('table');

      if (!table) return;
      if (table.ownerDocument.activeElement !== table.ownerDocument.body) {
        return;
      }

      const walker = getFocusableTreeWalker(table, { tabbable: true });

      const control = walker.nextNode() as HTMLElement | null;

      control?.focus();
      // When an action clears the selection as it opens a dialog, the bar can
      // go before the dialog has focus. The dialog then takes it from here, and
      // still returns it to the bar's button.
      control?.addEventListener(
        'blur',
        (event) => {
          const next = findDialog(event.relatedTarget as Element | null, root);

          if (next) onDialogGone(next, root, focusTable);
        },
        { once: true },
      );
    };

    if (dialog) onDialogGone(dialog, root, focusTable);
    else if (hadFocus) focusTable();
  });

  useEffect(() => {
    if (!isShown) return;

    return () => onBarGone();
  }, [isShown]);

  const onPress = () => {
    // A screen reader's click is "virtual", and counts as a key press.
    isKeyPressRef.current = getInteractionModality() !== 'pointer';
  };

  return {
    onKeyDownCapture: onPress,
    onPointerDownCapture: onPress,
    onClickCapture: onPress,
    onFocus: () => {
      hasFocusRef.current = true;
      dialogRef.current = null;
    },
    onBlur: (event: FocusEvent) => {
      hasFocusRef.current = false;
      dialogRef.current = findDialog(event.relatedTarget, rootRef.current);
    },
  };
}

/**
 * The action bar shown while rows are selected.
 *
 * Reads the selection from context rather than props, so a consumer rebuilding
 * the toolbar can drop `<ItemTable.BulkBar>` wherever it likes and still have
 * one owner of the selection.
 */
export function ItemTableBulkBar<T = any>(props: ItemTableBulkBarProps<T>) {
  const { actions, placement = 'floating', styles } = props;
  const { t } = useI18n();
  const chrome = useItemTableChrome('ItemTable.BulkBar');
  const { selectedRows, selectedCount, clearSelection, isNarrow } = chrome;
  // In the toolbar the bar takes the actions' place, so its buttons match the
  // toolbar's controls; floating, it stays compact over the rows.
  const size = placement === 'toolbar' ? chrome.toolbarSize : 'small';

  // Per-action, so one slow request cannot disable the other buttons. Folded
  // into a menu on a narrow table, they share one trigger, and its spinner.
  const [loadingKeys, setLoadingKeys] = useState<Record<string, boolean>>({});

  const focusProps = useFocusAfterBar(selectedCount > 0, chrome.rootRef);

  const run = useEvent(async (action: CubeTableBulkAction<T>) => {
    if (!action.onAction) return;

    const setLoading = (value: boolean) =>
      setLoadingKeys((current) => ({ ...current, [action.key]: value }));

    try {
      await action.onAction(selectedRows as T[], { setLoading });

      // Deselecting is the default because the rows an action just deleted or
      // moved are usually gone; an action that only reads keeps the selection
      // by opting out.
      if (action.deselectAfter !== false) clearSelection();
    } finally {
      setLoading(false);
    }
  });

  if (selectedCount === 0) return null;

  const isDisabledFor = (action: CubeTableBulkAction<T>) =>
    action.isDisabled?.(selectedRows as T[]) ?? false;

  // A narrow table has no room for a row of labelled buttons: two or more
  // actions fold into one menu, opening away from the edge the bar sits on.
  const isFolded = isNarrow && actions.length > 1;
  const menuPosition = {
    placement: placement === 'floating' ? 'top' : 'bottom',
    // Measured from the trigger, which sits inside the floating bar: its 1x
    // padding (8px) and border (1px), then Menu's own 8px gap. Without them the
    // menu sits flush on the bar. Change it with the bar's padding.
    offset: placement === 'floating' ? 17 : undefined,
  } as const;

  return (
    <BarElement
      role="toolbar"
      aria-label={t('itemTable.bulkActions', 'Bulk actions')}
      styles={styles}
      mods={{ floating: placement === 'floating' }}
      {...focusProps}
    >
      <Text nowrap>
        {t('itemTable.selectedCount', '{{count}} selected', {
          count: selectedCount,
        })}
      </Text>

      {isFolded ? (
        <MenuTrigger {...menuPosition}>
          {({ isOpen }) => (
            <Button
              qa="ItemTableBulkActionsMenu"
              size={size}
              rightIcon={<DirectionIcon to={isOpen ? 'top' : 'bottom'} />}
              // The menu closes on press, so the trigger is the only place a
              // running action can show. It blocks the other actions until
              // that one settles, as one button standing for all of them must.
              isLoading={Object.values(loadingKeys).some(Boolean)}
            >
              {t('itemTable.bulkActionsMenu', 'Actions')}
            </Button>
          )}
          <Menu
            onAction={(key) => {
              const action = actions.find((entry) => entry.key === key);

              if (action) run(action);
            }}
          >
            {actions.map((action) => {
              const isDisabled = isDisabledFor(action);

              const item = (
                <Menu.Item
                  key={action.key}
                  icon={action.icon}
                  theme={action.theme}
                  isDisabled={isDisabled}
                  // Typeahead needs plain text, which a node label lacks.
                  textValue={
                    typeof action.label === 'string'
                      ? action.label
                      : String(action.key)
                  }
                  // Menu's own way to give a disabled item's reason, and one a
                  // touch screen shows: a tooltip needs a hover.
                  description={isDisabled ? action.disabledTooltip : undefined}
                >
                  {action.label}
                </Menu.Item>
              );

              return action.menu ? (
                <SubMenuTrigger
                  key={action.key}
                  isDisabled={isDisabled}
                  closeOnSelect={action.closeOnSelect}
                >
                  {item}
                  {action.menu(selectedRows as T[])}
                </SubMenuTrigger>
              ) : (
                item
              );
            })}
          </Menu>
        </MenuTrigger>
      ) : (
        actions.map((action) => {
          const isDisabled = isDisabledFor(action);

          const button = (
            <Button
              key={action.key}
              size={size}
              type={action.type ?? 'outline'}
              theme={action.theme}
              icon={action.icon}
              isDisabled={isDisabled}
              isLoading={loadingKeys[action.key]}
              // The button's own prop rather than a wrapping `TooltipProvider`:
              // that is what lets it stay hoverable while disabled, which is the
              // only state this tooltip is shown in.
              tooltip={
                isDisabled && action.disabledTooltip
                  ? action.disabledTooltip
                  : undefined
              }
              onPress={() => run(action)}
            >
              {action.label}
            </Button>
          );

          return action.menu ? (
            <MenuTrigger
              key={action.key}
              {...menuPosition}
              isDisabled={isDisabled}
              // `MenuTrigger`'s own default keeps a multiple selection open.
              closeOnSelect={action.closeOnSelect ?? true}
            >
              {button}
              {action.menu(selectedRows as T[])}
            </MenuTrigger>
          ) : (
            button
          );
        })
      )}

      <Button
        size={size}
        type="clear"
        icon={<CloseIcon />}
        aria-label={t('itemTable.clearSelection', 'Clear selection')}
        onPress={clearSelection}
      />
    </BarElement>
  );
}
