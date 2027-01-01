import { useState } from 'react';

import { useEvent } from '../../hooks/use-event';
import { useI18n } from '../../i18n/use-i18n';
import { MoreIcon } from '../../icons/MoreIcon';
import { ItemAction } from '../ItemAction/ItemAction';
import { Menu } from '../Menu/Menu';
import { getMenuLabel } from '../Menu/menu-label';
import { MenuTrigger } from '../Menu/MenuTrigger';

import {
  COLUMN_MENU_SORT_DIRECTION,
  isColumnMenuSortKey,
  processColumnMenuItems,
} from './column-menu';
import { isMenuEmpty, normalizeMenuAction } from './row-menu';

import type { Key } from '@react-types/shared';
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
} from 'react';
import type { UseContextMenuReturn } from '../Menu/use-context-menu';
import type { ColumnSortState } from './column-header';
import type { CubeColumnMenuContext } from './column-menu';
import type { CubeResolvedColumn, CubeTableSortDirection } from './types';

export interface UseColumnMenuOptions {
  /** The table's one context menu, shared with the row menu. */
  contextMenu: Pick<
    UseContextMenuReturn<HTMLDivElement, any>,
    'open' | 'close'
  >;
  /** See `TableViewProps.columnContextMenu`. */
  columnContextMenu: boolean | 'context-only';
  columnMenuProps?: Record<string, any>;
  columnMenuTriggerProps?: Record<string, any>;
  onColumnSortChange?: (
    columnKey: string,
    direction: CubeTableSortDirection | null,
  ) => void;
  onColumnMenuAction?: (action: string, columnKey: string) => void;
}

/**
 * A column's `header.menu`, on both of its surfaces: the `⋮` trigger in the
 * header's actions slot, and the context menu a right-click or Shift+F10 opens.
 *
 * Both surfaces share the item resolution, the reserved sort keys and the
 * action dispatch here, so they cannot drift apart.
 */
export function useColumnMenu<T>(options: UseColumnMenuOptions) {
  const {
    contextMenu,
    columnContextMenu,
    columnMenuProps,
    columnMenuTriggerProps,
    onColumnSortChange,
    onColumnMenuAction,
  } = options;
  const { t } = useI18n();
  const isContextOnly = columnContextMenu === 'context-only';

  /**
   * The column whose menu is open, held for the whole table rather than per
   * header cell.
   *
   * `renderHeaderCell` is a closure inside `TableView`, not a component of its
   * own, so it cannot hold state — and only one column menu can be open at a
   * time anyway. Controlled rather than letting `MenuTrigger` own it: Shift+F10
   * has to be able to open it from the `<th>`, and the trigger is not a tab stop.
   */
  const [openMenuColumnKey, setOpenMenuColumnKey] = useState<string | null>(
    null,
  );

  /** The column's menu items, or `null` when it has no menu on any surface. */
  function resolveColumnMenu(column: CubeResolvedColumn<T>): ReactNode | null {
    if (columnContextMenu === false || column.isStructural) return null;

    const items = column.header?.menu;

    return isMenuEmpty(items) ? null : items;
  }

  /** The reserved sort keys, labelled here so `column-menu.ts` stays pure. */
  function columnMenuContext(
    column: CubeResolvedColumn<T>,
    sort: ColumnSortState,
  ): CubeColumnMenuContext {
    return {
      isSortable: sort.isSortable,
      sort: sort.activeSort?.direction ?? null,
      disallowSortRemoval: column.disallowSortRemoval === true,
      labels: {
        'sort-asc': t('itemTable.sortAscending', 'Sort ascending'),
        'sort-desc': t('itemTable.sortDescending', 'Sort descending'),
        'clear-sort': t('itemTable.clearSort', 'Clear sort'),
      },
    };
  }

  function columnMenuActionHandler(
    column: CubeResolvedColumn<T>,
    closeAfter: boolean,
  ) {
    return (action: Key) => {
      const normalized = normalizeMenuAction(action);

      // The table's own keys are applied first, then the consumer hears about
      // them anyway — so a key can be both understood here and observed there.
      if (isColumnMenuSortKey(normalized)) {
        onColumnSortChange?.(
          column.key,
          COLUMN_MENU_SORT_DIRECTION[normalized],
        );
      }

      column.header?.onMenuAction?.(normalized);
      onColumnMenuAction?.(normalized, column.key);

      // `useContextMenu` leaves its popover open after an action; see
      // `openContextMenuFor` in `TableView`.
      if (closeAfter) contextMenu.close();
    };
  }

  const openColumnContextMenu = useEvent(
    (
      column: CubeResolvedColumn<T>,
      sort: ColumnSortState,
      event: ReactMouseEvent | ReactKeyboardEvent,
    ) => {
      const items = resolveColumnMenu(column);

      if (items == null) return;

      event.preventDefault();
      // The Scroller listens for the menu keys too, for the row menu.
      event.stopPropagation();

      const menuProps = { ...columnMenuProps, ...column.header?.menuProps };

      contextMenu.open(
        {
          ...menuProps,
          'aria-label': getMenuLabel(
            menuProps,
            column.header?.menuTriggerProps?.['aria-label'] ??
              columnMenuTriggerProps?.['aria-label'] ??
              t('itemTable.columnMenu', 'Column menu'),
          ),
          children: processColumnMenuItems(
            items,
            columnMenuContext(column, sort),
          ),
          onAction: columnMenuActionHandler(column, true),
        },
        undefined,
        // A keyboard opening anchors to the header cell: the hook has no
        // attached target whose centre it could use.
        'clientX' in event.nativeEvent
          ? (event.nativeEvent as MouseEvent)
          : (event.currentTarget as Element),
      );
    },
  );

  /**
   * Shift+F10 on the header cell: the `⋮` trigger's own popover when there is
   * a trigger, the context menu when `columnContextMenu` is `'context-only'`.
   */
  function openColumnMenuFromKeyboard(
    column: CubeResolvedColumn<T>,
    sort: ColumnSortState,
    event: ReactKeyboardEvent,
  ) {
    if (isContextOnly) {
      openColumnContextMenu(column, sort, event);

      return;
    }

    event.preventDefault();
    // The Scroller listens for the menu keys too, for the row menu.
    event.stopPropagation();
    setOpenMenuColumnKey(column.key);
  }

  /**
   * The `⋮` trigger, or `null` when the menu is context-only or absent.
   * `defaultId` is the trigger's id unless its props set one, which its own
   * name refers to; `titleId` is the id of the column's title, which the
   * trigger's name ends with.
   */
  function renderColumnMenuTrigger(
    column: CubeResolvedColumn<T>,
    items: ReactNode | null,
    sort: ColumnSortState,
    defaultId: string,
    titleId?: string,
  ) {
    if (items == null || isContextOnly) return null;

    const header = column.header;
    const triggerId =
      header?.menuTriggerProps?.id ?? columnMenuTriggerProps?.id ?? defaultId;

    return (
      <MenuTrigger
        isOpen={openMenuColumnKey === column.key}
        // `bottom end`: the trigger sits at the column's trailing edge, so a
        // start-aligned popover hangs off the table on the last column.
        placement="bottom end"
        onOpenChange={(open) => setOpenMenuColumnKey(open ? column.key : null)}
      >
        <ItemAction
          // The grid is one tab stop; the trigger is reached from the header
          // cell with Shift+F10, matching the row menu.
          tabIndex={-1}
          icon={<MoreIcon />}
          aria-label={t('itemTable.columnMenu', 'Column menu')}
          // Its own label, then its column's: "Column menu Orders", as the
          // resizer is named.
          id={titleId ? triggerId : undefined}
          aria-labelledby={titleId ? `${triggerId} ${titleId}` : undefined}
          {...columnMenuTriggerProps}
          {...header?.menuTriggerProps}
        />
        <Menu
          {...columnMenuProps}
          {...header?.menuProps}
          onAction={columnMenuActionHandler(column, false)}
        >
          {processColumnMenuItems(items, columnMenuContext(column, sort))}
        </Menu>
      </MenuTrigger>
    );
  }

  return {
    openMenuColumnKey,
    resolveColumnMenu,
    openColumnContextMenu,
    openColumnMenuFromKeyboard,
    renderColumnMenuTrigger,
  };
}
