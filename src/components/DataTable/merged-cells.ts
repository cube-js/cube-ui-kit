import type { CubeDataTableColumn } from './types';

/**
 * Each merging column's runs, as `TableView`'s `mergedCellRuns` takes them:
 * for every row, the index of the row its run starts at.
 *
 * Rows are compared in display order, so runs follow the table's sorting. A
 * full-width row ends a run and joins none.
 */
export function getMergedCellRuns<T>(
  columns: readonly CubeDataTableColumn<T>[],
  rows: readonly T[],
  fullWidthRows?: ReadonlySet<number>,
) {
  let runs: Map<string, number[]> | undefined;

  for (const column of columns) {
    const isMerged = column.isMergedWithPrevious;

    if (!isMerged || column.isHidden) continue;

    const starts: number[] = [];

    rows.forEach((row, index) => {
      const continues =
        index > 0 &&
        !fullWidthRows?.has(index) &&
        !fullWidthRows?.has(index - 1) &&
        isMerged(row, rows[index - 1]);

      starts.push(continues ? starts[index - 1] : index);
    });

    (runs ??= new Map()).set(column.key, starts);
  }

  return runs;
}
