import { tasty } from '@tenphi/tasty';
import { createContext, useContext } from 'react';

import { useI18n } from '../../i18n/use-i18n';
import { ReloadIcon } from '../../icons/ReloadIcon';
import { Button } from '../Button/Button';
import { SearchInput } from '../SearchInput/SearchInput';

import type { Key } from '@react-types/shared';
import type { Styles } from '@tenphi/tasty';
import type { ReactNode, RefObject } from 'react';

/**
 * Lets `ItemTable.Search` (and future chrome pieces) read the table's state
 * without prop drilling, so a consumer can rebuild the toolbar from parts and
 * still have exactly one owner of the search term.
 */
export interface CubeItemTableChromeState<T = any> {
  searchValue: string;
  setSearchValue: (value: string) => void;
  searchPlaceholder?: string;
  isLoading: boolean;
  onRefresh?: () => void;
  /** `'all'` is the sentinel, so `selectedCount` is what the UI should show. */
  selectedKeys: Key[] | 'all';
  selectedRows: T[];
  selectedCount: number;
  clearSelection: () => void;
  /**
   * The table is narrower than its full chrome fits, as on a phone or in a side
   * panel: the toolbar, the bulk bar and the footer switch to their narrow
   * layouts.
   */
  isNarrow: boolean;
  /** The size of the toolbar's own controls: the table's `toolbarSize`. */
  toolbarSize: 'small' | 'medium';
  /** The table's root element. */
  rootRef: RefObject<HTMLElement | null>;
}

const ChromeContext = createContext<CubeItemTableChromeState | null>(null);

export const ItemTableChromeProvider = ChromeContext.Provider;

/**
 * Whether the table around this part is narrow, and the size of the toolbar's
 * controls. Defaults outside an `ItemTable`, so a part that needs no other
 * table state still renders on its own.
 */
function useItemTableLayout() {
  const context = useContext(ChromeContext);

  return {
    isNarrow: context?.isNarrow ?? false,
    toolbarSize: context?.toolbarSize ?? 'small',
  };
}

export function useItemTableChrome(component: string) {
  const context = useContext(ChromeContext);

  if (!context) {
    throw new Error(
      `${component} must be rendered inside an ItemTable — it reads the table's search state from context.`,
    );
  }

  return context;
}

const ToolbarElement = tasty({
  qa: 'ItemTableToolbar',
  as: 'div',
  styles: {
    gridRow: 1,
    display: 'flex',
    // The groups wrap rather than squeeze, so a button label is never cut.
    // Narrow, the search drops below the buttons, beside the table it filters.
    // oxlint-disable-next-line tasty/prefer-shorthand-property -- `flow` has no `wrap-reverse` modifier
    flexWrap: { '': 'wrap', narrow: 'wrap-reverse' },
    gap: '1x',
    placeItems: 'center',
    padding: '1x',
    // Only inside a card, where the toolbar shares the frame's surface with the
    // rows below it. A `plain` table paints no frame, so its toolbar sits on
    // the page like the page's own controls, with no line above the header.
    border: { '': false, '@parent(shape=card, >)': '1bw #border bottom' },

    // Left group: search, then filters.
    Start: {
      $: '>',
      display: 'flex',
      flow: 'row wrap',
      gap: '1x',
      placeItems: 'center',
      // Narrow, the search shares the row with the buttons down to 15x and
      // takes the room they leave. Filters beside it never fit there, so a
      // search with filters takes a row of its own.
      flexGrow: { '': 0, narrow: 1 },
      flexBasis: { '': 'auto', narrow: '15x', 'narrow & filters': '100%' },
      width: 'min 0',
    },
    // Right group: arbitrary consumer actions, then refresh. The auto margin
    // keeps it at the end, beside the search or on a row of its own.
    End: {
      $: '>',
      display: 'flex',
      flow: 'row wrap',
      gap: '1x',
      placeItems: 'center',
      placeContent: 'center end',
      inlineMargin: 'auto start',
    },
  },
});

const SearchElement = tasty(SearchInput, {
  qa: 'ItemTableSearchInput',
  styles: {
    width: { '': 'max 37.5x', narrow: 'auto' },
    flexGrow: { '': 0, narrow: 1 },
  },
});

/** The table's search input, bound to the table's own state. */
export function ItemTableSearch(props: {
  placeholder?: string;
  styles?: Styles;
  qa?: string;
}) {
  const {
    searchValue,
    setSearchValue,
    searchPlaceholder,
    isNarrow,
    toolbarSize,
  } = useItemTableChrome('ItemTable.Search');
  const { t } = useI18n();

  return (
    <SearchElement
      isBare
      qa={props.qa}
      mods={{ narrow: isNarrow }}
      size={toolbarSize}
      isClearable
      aria-label={t('itemTable.search', 'Search')}
      placeholder={
        props.placeholder ??
        searchPlaceholder ??
        t('itemTable.searchPlaceholder', 'Search...')
      }
      value={searchValue}
      styles={props.styles}
      onChange={setSearchValue}
    />
  );
}

/** Whether React renders anything for this node: `false` and `''` render nothing. */
export function hasContent(node: ReactNode) {
  return node != null && node !== false && node !== '';
}

export interface ItemTableToolbarProps {
  isSearchable?: boolean;
  filters?: ReactNode;
  actions?: ReactNode;
  onRefresh?: () => void;
  isLoading?: boolean;
  styles?: Styles;
  searchStyles?: Styles;
}

export function ItemTableToolbar({
  isSearchable,
  filters,
  actions,
  onRefresh,
  isLoading,
  styles,
  searchStyles,
}: ItemTableToolbarProps) {
  const { t } = useI18n();
  const { isNarrow, toolbarSize } = useItemTableLayout();
  const hasFilters = hasContent(filters);

  // An empty group would still take its share of a narrow row, so each one
  // renders only with something in it.
  return (
    <ToolbarElement
      styles={styles}
      role="toolbar"
      mods={{ narrow: isNarrow, filters: hasFilters }}
    >
      {isSearchable || hasFilters ? (
        <div data-element="Start">
          {isSearchable ? <ItemTableSearch styles={searchStyles} /> : null}
          {filters}
        </div>
      ) : null}
      {hasContent(actions) || onRefresh ? (
        <div data-element="End">
          {actions}
          {onRefresh ? (
            <Button
              qa="ItemTableRefreshButton"
              size={toolbarSize}
              icon={<ReloadIcon />}
              isLoading={isLoading}
              aria-label={t('itemTable.refresh', 'Refresh')}
              onPress={onRefresh}
            />
          ) : null}
        </div>
      ) : null}
    </ToolbarElement>
  );
}
