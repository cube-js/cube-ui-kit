import { IconArrowDown, IconArrowUp } from '@tabler/icons-react';
import { tasty } from '@tenphi/tasty';

import { wrapIcon } from '../../icons/wrap-icon';
import { ItemActionProvider } from '../../providers/ItemActionContext';
import { ACTIONS_EVENT_HANDLERS } from '../Item/Item';

import { TableHeaderContent, TableHeaderItem } from './styled';

import type { ReactNode } from 'react';
import type {
  CubeResolvedColumn,
  CubeTableHeaderContext,
  CubeTableSort,
} from './types';

const ArrowDownIcon = wrapIcon('ArrowDownIcon', <IconArrowDown />);
const ArrowUpIcon = wrapIcon('ArrowUpIcon', <IconArrowUp />);

/** Where a data column stands in the table's sort. */
export interface ColumnSortState {
  isSortable: boolean;
  /** This column's entry in the sort, or `null` when it is unsorted. */
  activeSort: CubeTableSort | null;
  isSorted: boolean;
  /**
   * 1-based precedence while more than one column is sorted (`0` for an
   * unsorted column then), or `null` when it is not worth showing.
   */
  rank: number | null;
}

/**
 * Resolves a column's sort state from `TableView`'s `sorts`, or from `sort`
 * when there is no `sorts`.
 */
export function resolveColumnSort<T>(
  column: CubeResolvedColumn<T>,
  sortMode: 'client' | 'server' | 'off',
  sorts: readonly CubeTableSort[] | undefined,
  sort: CubeTableSort | null | undefined,
): ColumnSortState {
  // One resolution path for both shapes, so every consumer of `isSorted`
  // stays unaware of which one the caller supplied.
  const activeSorts = sorts ?? (sort ? [sort] : []);
  const sortIndex = activeSorts.findIndex(
    (entry) => entry.columnKey === column.key,
  );
  const activeSort = sortIndex === -1 ? null : activeSorts[sortIndex];

  return {
    isSortable:
      sortMode !== 'off' && !column.isStructural && column.isSortable === true,
    activeSort,
    isSorted: activeSort != null,
    // Only worth showing when more than one column is sorted — a lone "1"
    // beside an arrow is noise.
    rank: activeSorts.length > 1 ? sortIndex + 1 : null,
  };
}

/**
 * The sort arrow, or nothing for a column that cannot be sorted.
 *
 * The arrow keeps its slot even when unsorted, so turning a sort on and off
 * never shifts the label.
 *
 * Two glyphs rather than one flipped with `scale`. This arrow flipped
 * vertically does land on its own opposite, but rendering the real icon is
 * what keeps that true — a glyph that is not perfectly symmetric would come
 * out subtly wrong, and nothing would say why.
 *
 * Unsorted shows the UP arrow, because that is what the first press gives:
 * the hint predicts the press rather than advertising that one is possible.
 */
function renderSortIndicator(
  isSortable: boolean,
  isSorted: boolean,
  direction: CubeTableSort['direction'] | undefined,
  rank: number | null,
  isBeforeTitle: boolean,
) {
  if (!isSortable) return null;

  return (
    <div
      data-element="SortIndicator"
      data-rank={rank ?? undefined}
      data-sorted={isSorted ? '' : undefined}
      data-dir={direction}
      data-before={isBeforeTitle ? '' : undefined}
      aria-hidden="true"
    >
      {direction === 'desc' ? <ArrowDownIcon /> : <ArrowUpIcon />}
    </div>
  );
}

/**
 * A box-less wrapper around `header.render`'s output, which gives it the id
 * that names the header and changes nothing in its layout.
 */
const HeaderRenderLabel = tasty({ styles: { display: 'contents' } });

/**
 * What a data column's header cell shows.
 *
 * `header.render` takes the whole cell over. Otherwise a `TableHeaderItem`
 * carries the title, the `header` slots and the sort arrow, and an `Actions`
 * zone at the cell's end the actions: the consumer's own, then
 * `menuTrigger`.
 *
 * `titleId` goes on the title, or on a wrapper around `header.render`'s
 * output, and `descriptionId` on `header.description`: the header cell is
 * named and described by them.
 */
export function renderColumnHeaderContent<T>(
  column: CubeResolvedColumn<T>,
  sort: ColumnSortState,
  menuTrigger: ReactNode,
  titleId?: string,
  descriptionId?: string,
): ReactNode {
  const header = column.header;

  if (header?.render) {
    const ctx: CubeTableHeaderContext = {
      columnKey: column.key,
      columnIndex: column.index,
      sort: sort.activeSort?.direction ?? null,
      isSortable: sort.isSortable,
      isResizing: false,
      width: column.width,
    };

    const rendered = header.render(ctx);

    return titleId ? (
      <HeaderRenderLabel id={titleId}>{rendered}</HeaderRenderLabel>
    ) : (
      rendered
    );
  }

  if (column.title == null && !header) return null;

  return (
    <DefaultColumnHeaderContent
      column={column}
      isSortable={sort.isSortable}
      isSorted={sort.isSorted}
      direction={sort.activeSort?.direction}
      rank={sort.rank}
      menuTrigger={menuTrigger}
      titleId={titleId}
      descriptionId={descriptionId}
    />
  );
}

// Like TableCellContent, this boundary lets Compiler retain unchanged Item
// trees while TableView updates the visible row/column window.
function DefaultColumnHeaderContent<T>({
  column,
  isSortable,
  isSorted,
  direction,
  rank,
  menuTrigger,
  titleId,
  descriptionId,
}: {
  column: CubeResolvedColumn<T>;
  isSortable: boolean;
  isSorted: boolean;
  direction: CubeTableSort['direction'] | undefined;
  rank: number | null;
  menuTrigger: ReactNode;
  titleId?: string;
  descriptionId?: string;
}) {
  const header = column.header;
  const { align } = column;

  // The arrow sits beside the title, on the side away from the column's
  // alignment edge, so the title lines up with the values below it: after the
  // title, or before it in an end-aligned column (`↑ Orders`). It goes outside
  // the consumer's own prefix or suffix, which belong to the title.
  const isArrowBefore = align === 'end';
  const sortIndicator = renderSortIndicator(
    isSortable,
    isSorted,
    direction,
    rank,
    isArrowBefore,
  );
  const arrowBefore = isArrowBefore ? sortIndicator : null;
  const arrowAfter = isArrowBefore ? null : sortIndicator;

  const prefix =
    header?.prefix != null || arrowBefore ? (
      <>
        {arrowBefore}
        {header?.prefix}
      </>
    ) : undefined;
  const suffix =
    header?.suffix != null || arrowAfter ? (
      <>
        {header?.suffix}
        {arrowAfter}
      </>
    ) : undefined;

  // The consumer's own actions first, the overflow menu last — matching Tabs.
  const actions =
    header?.actions != null || menuTrigger ? (
      <>
        {header?.actions}
        {menuTrigger}
      </>
    ) : undefined;

  // The title run hugs its content, and `TableHeaderContent` places it by the
  // column's alignment, with the actions at the cell's end: see there.
  return (
    <TableHeaderContent
      mods={{
        align,
        'auto-hide': actions != null && (header?.autoHideActions ?? true),
      }}
    >
      <TableHeaderItem
        icon={header?.icon}
        rightIcon={header?.rightIcon}
        prefix={prefix}
        suffix={suffix}
        // Keeps the suffix, and the arrow in it, on the title's line above an
        // inline description, which runs under both.
        suffixPlacement="after-label"
        mods={{ align, 'with-actions': actions != null }}
        description={header?.description}
        descriptionPlacement={header?.descriptionPlacement}
        tooltip={header?.tooltip ?? true}
        theme={header?.theme}
        labelProps={titleId ? { id: titleId } : undefined}
        descriptionProps={descriptionId ? { id: descriptionId } : undefined}
        styles={header?.styles}
      >
        {column.title}
      </TableHeaderItem>
      {actions != null ? (
        <div
          data-element="Actions"
          // A press on an action must not also sort the column.
          {...ACTIONS_EVENT_HANDLERS}
        >
          <ItemActionProvider type="item" theme={header?.theme}>
            {actions}
          </ItemActionProvider>
        </div>
      ) : null}
    </TableHeaderContent>
  );
}
