import { tasty } from '@tenphi/tasty';
import { useRef, useState } from 'react';
import { useFilter, useId, useKeyboard } from 'react-aria';

import { mergeRefs } from '../../hooks/use-combined-refs';
import { useI18n } from '../../i18n/use-i18n';
import { LoadingIcon } from '../../icons/LoadingIcon';
import { mergeProps } from '../../utils/merge-props';
import { isComposingKey } from '../../utils/overlay-key-propagation';
import {
  CubeSearchInputAttributes,
  SEARCH_TEXT_SERVICES,
} from '../../utils/search-text-services';
import { useHeldWidth } from '../../utils/virtual-width';
import {
  FilterListBoxWrapperElement,
  SearchInputElement,
  SearchWrapperElement,
  StyledHeaderWithoutBorder,
} from '../FilterListBox/styled';
import { Item } from '../Item/Item';
import { EMPTY_ROW_STYLES } from '../ListBox/empty-row';
import { searchRowStyles, StyledFooter } from '../Menu/styled';
import {
  deriveCheckedSets,
  toggleCheckedKey,
  toOrderedKeys,
} from '../Tree/checked-keys';
import { getTreeRowId } from '../Tree/row-id';
import { Tree } from '../Tree/Tree';
import {
  buildTreeIndex,
  getTreeNodeText,
  hasExpandableNode,
  isTreeLeaf,
} from '../Tree/tree-index';

import type { Styles } from '@tenphi/tasty';
import type { ReactNode, RefObject } from 'react';
import type { CubeTreeNodeData, CubeTreeProps } from '../Tree/types';

/** A search's match. It gets the node too, so it can match more than the node's text. */
type FilterFn = (
  textValue: string,
  inputValue: string,
  node: CubeTreeNodeData,
) => boolean;

export interface FilterTreeProps {
  treeData: CubeTreeNodeData[];
  /**
   * `'multiple'`: checkboxes, and a press toggles one. `'single'`:
   * no checkboxes; a press on a leaf picks it, on a parent opens or closes it.
   */
  selectionMode: 'single' | 'multiple';
  /** Multiple: checked keys over the whole tree. A parent key checks its subtree. */
  checkedKeys: readonly string[];
  /** Multiple: every fully checked key, parents included, in tree order. */
  onCheckedKeysChange: (keys: string[]) => void;
  /** Single: the picked leaf. */
  selectedKey: string | null;
  /** Single: a leaf was picked, by a press, Enter or Space. */
  onSelect: (key: string) => void;
  /** The user's expansion. FilterPicker holds it, so it outlives the popover. */
  expandedKeys: string[];
  onExpand: (keys: string[]) => void;
  /** Each row's `Item` props, passed to `Tree`. */
  itemProps?: CubeTreeProps['itemProps'];
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchInputStyles?: Styles;
  searchInputProps?: CubeSearchInputAttributes;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  filter?: FilterFn | false;
  emptyLabel?: ReactNode;
  header?: ReactNode;
  headerStyles?: Styles;
  footer?: ReactNode;
  footerStyles?: Styles;
  size?: 'medium' | 'large';
  isDisabled?: boolean;
  isLoadingItems?: boolean;
  shouldFocusWrap?: boolean;
  autoFocus?: boolean;
  'aria-label'?: string;
  /** Escape on an empty search. */
  onEscape?: () => void;
  /** Multiple: Enter toggled the active row. FilterPicker closes the popover, as it does for a checkable list. */
  onCommit?: () => void;
}

const FilterTreeListElement = tasty({
  qa: 'FilterTreeList',
  styles: {
    display: 'grid',
    gridColumns: '1sf',
    gridRows: '1sf',
    height: 'min 0',

    // An empty row after the tree, as wide as the tree has been
    // (`useHeldWidth`). Its `100%` floor and cap count only when the popover
    // is sized to its content, so it keeps the popover from narrowing as a
    // search filters the tree, or matches nothing and replaces it.
    HeldWidth: {
      $: '&::after',
      content: '""',
      display: 'block',
      width: '100% $filter-tree-held-width 100%',
      height: 0,
    },
  },
});

/** With a footer, the frame takes a fourth row for it. */
const FOOTER_ROWS_STYLES: Styles = {
  gridRows: 'max-content max-content 1sf max-content',
};

/**
 * Keep the nodes that match, each with its whole subtree, and the ancestors
 * of deeper matches with only their matching branches. `expandKeys` are the
 * nodes with a match below them, matching or not, so they open to show it.
 */
function filterTreeData(
  nodes: CubeTreeNodeData[],
  query: string,
  match: FilterFn,
  expandKeys: string[] = [],
): { nodes: CubeTreeNodeData[]; expandKeys: string[] } {
  const kept: CubeTreeNodeData[] = [];

  for (const node of nodes) {
    if (match(getTreeNodeText(node), query, node)) {
      kept.push(node);
      if (
        node.children &&
        filterTreeData(node.children, query, match, expandKeys).nodes.length
      ) {
        expandKeys.push(node.key);
      }
      continue;
    }

    const children = node.children
      ? filterTreeData(node.children, query, match, expandKeys).nodes
      : [];

    if (children.length) {
      kept.push({ ...node, children });
      expandKeys.push(node.key);
    }
  }

  return { nodes: kept, expandKeys };
}

/**
 * The rows a keyboard can reach, top to bottom. A disabled row is one of
 * them: WAI-ARIA keeps a disabled tree item reachable, so a keyboard or
 * screen reader user hears it and why it is unavailable. It stays inert.
 */
function getNavigableRows(
  nodes: CubeTreeNodeData[],
  expanded: Set<string>,
  out: CubeTreeNodeData[] = [],
): CubeTreeNodeData[] {
  for (const node of nodes) {
    out.push(node);
    if (node.children && expanded.has(node.key)) {
      getNavigableRows(node.children, expanded, out);
    }
  }

  return out;
}

/**
 * FilterPicker's popover in tree mode: FilterListBox's header, search row
 * and footer around a `Tree`, checkable or, in single mode, one to pick a
 * leaf from.
 *
 * The search input keeps focus and points at the active row with
 * `aria-activedescendant`, as FilterListBox does for its options. The
 * checkbox cascade runs over the whole `treeData`, never only the rows a
 * search left visible.
 */
export function FilterTree(props: FilterTreeProps) {
  const {
    treeData,
    selectionMode,
    checkedKeys,
    onCheckedKeysChange,
    selectedKey,
    onSelect,
    expandedKeys,
    onExpand,
    itemProps,
    searchValue: controlledSearchValue,
    onSearchChange,
    searchInputStyles,
    searchInputProps,
    searchInputRef,
    filter,
    header,
    headerStyles,
    footer,
    footerStyles,
    size = 'medium',
    isDisabled,
    isLoadingItems,
    shouldFocusWrap,
    autoFocus,
    onEscape,
    onCommit,
  } = props;
  const { t } = useI18n();
  const {
    searchPlaceholder = t('filterListBox.searchPlaceholder', 'Search...'),
    emptyLabel,
  } = props;
  const ariaLabel = props['aria-label'];

  const treeId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const heldWidth = useHeldWidth(listRef);
  const { contains } = useFilter({ sensitivity: 'base' });

  const [internalSearchValue, setInternalSearchValue] = useState('');
  const searchValue = controlledSearchValue ?? internalSearchValue;
  const query = searchValue.trim();
  const isSearching = !!query && filter !== false;

  // Expansion during a search is its own: it starts from the ancestors of
  // the matches and resets whenever the query changes, typed or controlled.
  // Clearing the search brings back the expansion the user had, untouched.
  const [searchExpansion, setSearchExpansion] = useState<string[] | null>(null);
  const [expansionQuery, setExpansionQuery] = useState(query);

  if (expansionQuery !== query) {
    setExpansionQuery(query);
    setSearchExpansion(null);
  }

  const setSearchValue = (value: string) => {
    if (controlledSearchValue === undefined) setInternalSearchValue(value);
    onSearchChange?.(value);
  };

  const isSingle = selectionMode === 'single';
  const index = buildTreeIndex(treeData);
  const { checked, halfChecked } = deriveCheckedSets(
    treeData,
    index,
    checkedKeys,
  );

  const filtered = isSearching
    ? filterTreeData(
        treeData,
        query,
        typeof filter === 'function' ? filter : contains,
      )
    : { nodes: treeData, expandKeys: [] };

  const expanded = isSearching
    ? (searchExpansion ?? filtered.expandKeys)
    : expandedKeys;
  const expandedSet = new Set(expanded);

  const setExpanded = (keys: string[]) => {
    if (isSearching) {
      setSearchExpansion(keys);
      return;
    }
    onExpand(keys);
  };

  const rows = getNavigableRows(filtered.nodes, expandedSet);
  const rowKeys = rows.map((row) => row.key);
  const isValue = (key: string) =>
    isSingle ? key === selectedKey : checked.has(key);

  // The row the search input points at. One that a search or a collapse
  // hid falls back to the value's first row in view, then the first row. In
  // single mode a search falls back to its first leaf before the first row,
  // so Enter picks a match rather than closing the folder above it.
  // Every fallback is a row the user can use, or none: the arrow keys still
  // reach a disabled one.
  const [storedActiveKey, setActiveKey] = useState<string | null>(null);
  const usableRows = rows.filter((row) => !row.isDisabled);
  const activeKey =
    storedActiveKey != null && rowKeys.includes(storedActiveKey)
      ? storedActiveKey
      : (usableRows.find((row) => isValue(row.key))?.key ??
        (isSingle && isSearching
          ? usableRows.find(isTreeLeaf)?.key
          : undefined) ??
        usableRows[0]?.key ??
        null);

  // Whether the node could be toggled: one with its checkbox disabled or
  // opted out stays as it is.
  const toggle = (key: string): boolean => {
    const next = toggleCheckedKey(index, checked, key);
    if (!next) return false;
    onCheckedKeysChange(
      toOrderedKeys(index, deriveCheckedSets(treeData, index, next).checked),
    );
    return true;
  };

  // Single mode: a leaf becomes the value; a parent opens or closes instead.
  const pick = (key: string) => {
    const node = index.byKey.get(key);
    if (!node) return;
    setActiveKey(key);
    if (isTreeLeaf(node)) {
      onSelect(key);
    } else {
      setExpanded(
        expandedSet.has(key)
          ? expanded.filter((expandedKey) => expandedKey !== key)
          : [...expanded, key],
      );
    }
  };

  // Toggle the active row and keep it active, though the fallback above
  // would move away from a row that is no longer checked.
  const toggleActive = (key: string) => {
    setActiveKey(key);
    return toggle(key);
  };

  // A press on a row, its checkbox or its chevron moves DOM focus into the
  // tree; hand it back so typing and arrow keys keep working.
  const refocusSearch = () => {
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const moveActive = (key: string | undefined) => {
    if (key != null) setActiveKey(key);
  };

  const getActiveRow = () =>
    activeKey == null ? undefined : rows.find((row) => row.key === activeKey);

  const handleArrow = (direction: 1 | -1) => {
    const position = activeKey == null ? -1 : rowKeys.indexOf(activeKey);
    let next = position + direction;
    if (position < 0) next = direction === 1 ? 0 : rowKeys.length - 1;
    if (next < 0 || next >= rowKeys.length) {
      if (!shouldFocusWrap) return;
      next = (next + rowKeys.length) % rowKeys.length;
    }
    moveActive(rowKeys[next]);
  };

  // Right and Left reach the tree only where they can no longer move the
  // caret: at the end of the text, and at its start.
  const handleExpandKey = (
    input: HTMLInputElement,
    direction: 'open' | 'close',
  ): boolean => {
    const row = getActiveRow();
    if (!row) return false;

    const caret = input.selectionStart ?? 0;
    const atEdge =
      input.selectionStart === input.selectionEnd &&
      (direction === 'open' ? caret === input.value.length : caret === 0);
    if (!atEdge) return false;

    // The same rule a press follows in single mode: an empty folder opens too.
    // A disabled row neither opens nor closes, as in `Tree`.
    const hasChildren = !isTreeLeaf(row);
    const isExpanded = expandedSet.has(row.key);

    if (direction === 'open') {
      if (!hasChildren) return false;
      if (row.isDisabled && !isExpanded) return true;
      if (!isExpanded) {
        setExpanded([...expanded, row.key]);
      } else {
        moveActive(row.children?.[0]?.key);
      }
      return true;
    }

    if (hasChildren && isExpanded) {
      if (!row.isDisabled) {
        setExpanded(expanded.filter((key) => key !== row.key));
      }
      return true;
    }

    // The nearest ancestor in view.
    let parentKey = index.parentOf.get(row.key);
    while (parentKey != null && !rowKeys.includes(parentKey)) {
      parentKey = index.parentOf.get(parentKey);
    }
    if (parentKey == null) return false;
    moveActive(parentKey);
    return true;
  };

  const { keyboardProps } = useKeyboard({
    onKeyDown: (e) => {
      // The input holds unfinished text while an IME composes: its keys are
      // the IME's.
      if (isComposingKey(e)) return;

      switch (e.key) {
        case 'ArrowDown':
        case 'ArrowUp':
          e.preventDefault();
          handleArrow(e.key === 'ArrowDown' ? 1 : -1);
          break;
        case 'Home':
        case 'End':
        case 'PageUp':
        case 'PageDown':
          e.preventDefault();
          moveActive(
            e.key === 'Home' || e.key === 'PageUp'
              ? rowKeys[0]
              : rowKeys[rowKeys.length - 1],
          );
          break;
        case 'ArrowRight':
        case 'ArrowLeft':
          if (
            handleExpandKey(
              e.target as HTMLInputElement,
              e.key === 'ArrowRight' ? 'open' : 'close',
            )
          ) {
            e.preventDefault();
          }
          break;
        case 'Enter':
          if (activeKey == null) break;
          e.preventDefault();
          // A disabled row the arrow keys reached is neither picked nor
          // checked, and the popover stays open.
          if (getActiveRow()?.isDisabled) break;
          if (isSingle) {
            pick(activeKey);
          } else if (toggleActive(activeKey)) {
            onCommit?.();
          }
          break;
        case ' ':
          if (activeKey == null || searchValue) break;
          e.preventDefault();
          if (getActiveRow()?.isDisabled) break;
          if (isSingle) {
            pick(activeKey);
          } else {
            toggleActive(activeKey);
          }
          break;
        case 'Escape':
          if (searchValue) {
            e.preventDefault();
            setSearchValue('');
          } else if (onEscape) {
            e.preventDefault();
            onEscape();
          }
          break;
        default:
          break;
      }
    },
  });

  const searchMods = {
    disabled: !!isDisabled,
    'loading-items': !!isLoadingItems,
    searchable: true,
    suffix: !!isLoadingItems,
  };

  const resolvedEmptyLabel =
    emptyLabel !== undefined
      ? emptyLabel
      : query
        ? t('filterListBox.noResults', 'No results found')
        : t('filterListBox.noItems', 'No items');

  return (
    <FilterListBoxWrapperElement
      qa="FilterTreeWrapper"
      mods={{ popover: true }}
      styles={footer ? FOOTER_ROWS_STYLES : undefined}
    >
      {header ? (
        <StyledHeaderWithoutBorder data-size={size} styles={headerStyles}>
          {header}
        </StyledHeaderWithoutBorder>
      ) : (
        <div role="presentation" />
      )}
      <SearchWrapperElement
        mods={searchMods}
        data-size={size}
        styles={searchRowStyles(header, headerStyles)}
      >
        <SearchInputElement
          {...mergeProps(SEARCH_TEXT_SERVICES, searchInputProps)}
          ref={mergeRefs(inputRef, searchInputRef)}
          qa="FilterTreeSearch"
          type="search"
          role="combobox"
          aria-expanded="true"
          aria-haspopup="tree"
          aria-controls={filtered.nodes.length ? treeId : undefined}
          aria-activedescendant={
            activeKey == null ? undefined : getTreeRowId(treeId, activeKey)
          }
          aria-label={ariaLabel}
          placeholder={searchPlaceholder}
          value={searchValue}
          disabled={isDisabled}
          autoFocus={autoFocus}
          {...(autoFocus ? { 'data-autofocus': '' } : undefined)}
          data-size={size}
          mods={searchMods}
          styles={searchInputStyles}
          onChange={(e) => setSearchValue(e.target.value)}
          {...keyboardProps}
        />
        {isLoadingItems && (
          <div data-element="Suffix">
            <LoadingIcon data-element="InputIcon" />
          </div>
        )}
      </SearchWrapperElement>
      <FilterTreeListElement
        ref={listRef}
        tokens={{ '$filter-tree-held-width': `${heldWidth}px` }}
        // Only the tree's own focus goes back: an empty label may hold a
        // control, such as Retry, that the keyboard has to reach. And only
        // where the search drives the tree: it opened focused (a mouse or
        // keyboard), or the focus came from it. A tap on a phone that never
        // focused it would otherwise open the on-screen keyboard.
        onFocus={
          filtered.nodes.length
            ? (e) => {
                if (autoFocus || e.relatedTarget === inputRef.current) {
                  refocusSearch();
                }
              }
            : undefined
        }
      >
        {filtered.nodes.length ? (
          <Tree
            id={treeId}
            qa="FilterTree"
            ariaLabel={ariaLabel}
            treeData={filtered.nodes}
            _hasToggles={hasExpandableNode(index)}
            size={size}
            isCheckable={!isSingle}
            isDisabled={isDisabled}
            selectionMode="none"
            checkedKeys={
              isSingle
                ? undefined
                : { checked: [...checked], halfChecked: [...halfChecked] }
            }
            expandedKeys={expanded}
            _activeKey={activeKey}
            // The tree has no selection of its own (with one, a press would
            // go to it instead of the row action); the value is shown here.
            _selectedKey={isSingle ? selectedKey : undefined}
            itemProps={itemProps}
            onExpand={(keys) => setExpanded(keys.map(String))}
            onCheck={isSingle ? undefined : (_, info) => toggle(info.node.key)}
            _onRowAction={isSingle ? pick : toggleActive}
          />
        ) : (
          <Item
            preset="t4"
            color="#dark-03"
            size={size}
            padding="(.5x - 1bw)"
            styles={EMPTY_ROW_STYLES}
          >
            {resolvedEmptyLabel}
          </Item>
        )}
      </FilterTreeListElement>
      {footer ? (
        <StyledFooter styles={footerStyles} data-size={size}>
          {footer}
        </StyledFooter>
      ) : null}
    </FilterListBoxWrapperElement>
  );
}
