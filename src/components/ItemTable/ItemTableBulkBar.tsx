import { tasty } from '@tenphi/tasty';
import { useState } from 'react';

import { useEvent } from '../../hooks/use-event';
import { useI18n } from '../../i18n/use-i18n';
import { CloseIcon } from '../../icons/CloseIcon';
import { DirectionIcon } from '../../icons/DirectionIcon';
import { Button } from '../Button/Button';
import { Menu } from '../Menu/Menu';
import { MenuTrigger } from '../Menu/MenuTrigger';
import { Text } from '../Text/Text';

import { useItemTableChrome } from './ItemTableToolbar';

import type { Styles } from '@tenphi/tasty';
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

  const run = useEvent(async (action: CubeTableBulkAction<T>) => {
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
  const menuPlacement = placement === 'floating' ? 'top' : 'bottom';

  return (
    <BarElement
      role="toolbar"
      aria-label={t('itemTable.bulkActions', 'Bulk actions')}
      styles={styles}
      mods={{ floating: placement === 'floating' }}
    >
      <Text nowrap>
        {t('itemTable.selectedCount', '{{count}} selected', {
          count: selectedCount,
        })}
      </Text>

      {isFolded ? (
        <MenuTrigger
          placement={menuPlacement}
          // Measured from the trigger, which sits inside the floating bar:
          // its 1x padding (8px) and border (1px), then Menu's own 8px gap.
          // Without them the menu sits flush on the bar. Change it with the
          // bar's padding.
          offset={placement === 'floating' ? 17 : undefined}
        >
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

              return (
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
            })}
          </Menu>
        </MenuTrigger>
      ) : (
        actions.map((action) => {
          const isDisabled = isDisabledFor(action);

          return (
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
