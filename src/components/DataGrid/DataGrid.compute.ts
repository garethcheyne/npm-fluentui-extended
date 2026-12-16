import type { DataGridColumn, DataGridComputeContext, DataGridRow } from './DataGrid.types';
import { columnPrecision, compareText, readColumnValue, roundTo, toNumber } from './DataGrid.utils';

/**
 * Resolves a column's value, running any calculation against *effective*
 * values rather than stored ones.
 *
 * The distinction is the whole point. A margin column reading `row.sellEx`
 * directly reports the saved price, so typing a new price leaves the margin
 * stale until a round trip. Calculations therefore read through the same
 * layering the cells do, and a grid holding unsaved edits recalculates as
 * the user types.
 */
export function resolveCellValue<T extends DataGridRow>(
  row: T,
  columnKey: string,
  rowId: string,
  columnMap: ReadonlyMap<string, DataGridColumn<T>>,
  overlay?: (row: T, key: string, rowId: string, base: unknown) => unknown,
  /** Columns already being resolved on this path, to stop a cycle recursing forever. */
  visiting?: ReadonlySet<string>,
): unknown {
  const column = columnMap.get(columnKey);
  if (!column) return overlay ? overlay(row, columnKey, rowId, undefined) : undefined;

  if (column.computed) {
    // A calculation that reaches back to its own column — directly or through
    // another calculation — would recurse until the stack gives out.
    if (visiting?.has(columnKey)) return undefined;
    const path = new Set(visiting ?? []);
    path.add(columnKey);

    const get = (key: string) => resolveCellValue(row, key, rowId, columnMap, overlay, path);
    const ctx: DataGridComputeContext<T> = {
      row,
      rowId,
      column,
      get,
      num: (key) => toNumber(get(key)) ?? 0,
    };
    // The calculation is the value, and the overlay deliberately does not get
    // to override it. A persisted calculated column is staged for saving, and
    // letting that staged copy win would freeze the cell at whatever it read
    // when it was first written while its inputs carried on moving.
    return column.computed.value(ctx);
  }

  const base = readColumnValue(row, column);
  return overlay ? overlay(row, columnKey, rowId, base) : base;
}

/**
 * The writes a single cell edit implies.
 *
 * Editing a plain field can move calculated fields that are persisted, and
 * editing a calculated field can push values back into the fields it derives
 * from — a GP% column that sets the sell price. Both are returned as one patch
 * so the consumer stages a single coherent change.
 */
export function computeEditPatch<T extends DataGridRow>(
  row: T,
  rowId: string,
  columnKey: string,
  nextValue: unknown,
  columns: readonly DataGridColumn<T>[],
  columnMap: ReadonlyMap<string, DataGridColumn<T>>,
  overlay?: (row: T, key: string, rowId: string, base: unknown) => unknown,
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  const edited = columnMap.get(columnKey);

  // Values the cascade should see: the row as it stands, plus this edit.
  const staged = (r: T, key: string, id: string, base: unknown): unknown => {
    if (key === columnKey && id === rowId) return nextValue;
    const layered = overlay ? overlay(r, key, id, base) : base;
    return patch[key] !== undefined && id === rowId ? patch[key] : layered;
  };

  if (edited?.computed?.onEdit) {
    // A calculated column that writes back: the column itself usually is not
    // stored, so what lands on the record is whatever onEdit hands back.
    const back = edited.computed.onEdit(nextValue, {
      row,
      rowId,
      column: edited,
      get: (key) => resolveCellValue(row, key, rowId, columnMap, staged),
      num: (key) => toNumber(resolveCellValue(row, key, rowId, columnMap, staged)) ?? 0,
    });
    if (back) Object.assign(patch, back);
  } else if (!edited?.computed || edited.computed.persist) {
    patch[edited?.computed?.persistAs ?? columnKey] = nextValue;
  }

  for (const column of columns) {
    if (!column.computed?.persist || column.key === columnKey) continue;
    const value = resolveCellValue(row, column.key, rowId, columnMap, staged);
    patch[column.computed.persistAs ?? column.key] = roundPersisted(value, column);
  }

  return patch;
}

/** Numbers on their way to a record are rounded to the precision they display at. */
function roundPersisted<T extends DataGridRow>(value: unknown, column: DataGridColumn<T>): unknown {
  return typeof value === 'number' && Number.isFinite(value)
    ? roundTo(value, columnPrecision(column))
    : value;
}

/** The subset of a TanStack row the group-path walk needs. */
export interface GroupPathRow {
  id: string;
  depth: number;
  getIsGrouped: () => boolean;
  groupingColumnId?: string;
  groupingValue?: unknown;
}

export type GroupPath = Array<{ columnKey: string; value: unknown }>;

/**
 * The group values each row sits under, outermost first, keyed by row id.
 *
 * Covers group rows as well as data rows, which is what lets a drop on either
 * report where it landed. Walked from the model rather than read back off each
 * row's own values, so a band with no rows in it still has a path.
 */
export function groupPaths<R extends GroupPathRow>(modelRows: readonly R[]): Map<string, GroupPath> {
  const paths = new Map<string, GroupPath>();
  const stack: GroupPath = [];
  for (const row of modelRows) {
    if (row.getIsGrouped()) {
      stack.length = Math.min(stack.length, row.depth);
      stack.push({ columnKey: row.groupingColumnId ?? '', value: row.groupingValue });
      paths.set(row.id, [...stack]);
    } else {
      paths.set(row.id, [...stack]);
    }
  }
  return paths;
}

/** The subset of a TanStack row the display walk needs. */
export interface DisplayWalkRow {
  id: string;
  depth: number;
  getIsGrouped: () => boolean;
  getIsExpanded: () => boolean;
}

/**
 * Interleaves group banners, data rows and subtotals into one flat list.
 *
 * The virtualiser measures a single sequence, so the three kinds have to be
 * woven together before it sees them.
 *
 * Open groups are a stack rather than one slot, which is what makes nesting
 * work: a band starting at depth 1 ends every deeper band still open beneath
 * it, and their subtotals emit innermost-first so each total sits directly
 * under the rows it covers.
 *
 * The expanded row model already returns each group followed by its visible
 * children, so this only inserts subtotals — reading `subRows` as well would
 * render every row twice.
 */
export function buildDisplayItems<R extends DisplayWalkRow>(
  modelRows: R[],
  grouped: boolean,
  hasSubtotals: boolean,
  subtotalLevels: 'all' | 'innermost' = 'all',
): Array<{ type: 'group' | 'row' | 'subtotal'; key: string; row: R }> {
  if (!grouped) return modelRows.map((row) => ({ type: 'row' as const, key: row.id, row }));

  const items: Array<{ type: 'group' | 'row' | 'subtotal'; key: string; row: R }> = [];
  // `nested` marks a band that had another band open inside it, which is what
  // makes it an outer level rather than one holding rows of its own.
  const open: Array<{ row: R; nested: boolean }> = [];

  const closeTo = (depth: number) => {
    while (open.length > depth) {
      const entry = open.pop();
      if (!entry || !hasSubtotals || !entry.row.getIsExpanded()) continue;
      if (subtotalLevels === 'innermost' && entry.nested) continue;
      items.push({ type: 'subtotal', key: `s:${entry.row.id}`, row: entry.row });
    }
  };

  for (const row of modelRows) {
    if (row.getIsGrouped()) {
      closeTo(row.depth);
      const parent = open[open.length - 1];
      if (parent) parent.nested = true;
      items.push({ type: 'group', key: `g:${row.id}`, row });
      open.push({ row, nested: false });
    } else {
      items.push({ type: 'row', key: row.id, row });
    }
  }
  closeTo(0);

  return items;
}

/** The subset of a TanStack row group ordering needs. */
export interface ArrangeRow {
  id: string;
  depth: number;
  getIsGrouped: () => boolean;
}

/**
 * Orders sort values the way `getGroupSortValue` documents: numbers as
 * numbers, anything else as text, null and undefined last.
 */
export function compareGroupSortValues(a: unknown, b: unknown): number {
  const aMissing = a == null || (typeof a === 'number' && Number.isNaN(a));
  const bMissing = b == null || (typeof b === 'number' && Number.isNaN(b));
  if (aMissing || bMissing) return aMissing === bMissing ? 0 : aMissing ? 1 : -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return compareText(a, b);
}

/**
 * Reorders the bands in a flattened, pre-order row list by a value per band,
 * level by level, carrying each band's contents with it.
 *
 * TanStack orders groups only by the sort on the grouping column or by first
 * appearance. A Task → Group grid needs tasks by a stored number and the groups
 * inside them by name, at the same time and whatever the user has sorted the
 * rows by, which neither gives. Rows within a band keep TanStack's order: only
 * bands move. The sort is stable, so bands with equal values keep the order
 * they arrived in.
 *
 * Works on any pre-order list: the expanded model, where a collapsed band has
 * no contents to carry, or a fully flattened tree.
 */
export function arrangeGroups<R extends ArrangeRow>(
  rows: readonly R[],
  sortValueOf: ((row: R) => unknown) | null,
): R[] {
  if (!sortValueOf || rows.length === 0) return rows.slice();

  const arrange = (segment: readonly R[]): R[] => {
    if (segment.length === 0) return [];
    const baseDepth = segment[0].depth;

    // One block per item at this level, each running until the next item at
    // the same level.
    const blocks: Array<{ head: R; tail: R[] }> = [];
    for (const row of segment) {
      if (row.depth <= baseDepth || blocks.length === 0) blocks.push({ head: row, tail: [] });
      else blocks[blocks.length - 1].tail.push(row);
    }

    const arranged = blocks.map((block) => {
      const grouped = block.head.getIsGrouped();
      return {
        rows: [block.head, ...(grouped ? arrange(block.tail) : block.tail)],
        key: grouped ? sortValueOf(block.head) : undefined,
        grouped,
      };
    });

    // Only levels made of bands are sorted; data rows keep TanStack's order.
    if (arranged.every((block) => block.grouped)) {
      arranged.sort((a, b) => compareGroupSortValues(a.key, b.key));
    }
    return arranged.flatMap((block) => block.rows);
  };

  return arrange(rows);
}

/** Whether two group values are the same band. */
export function sameGroupValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a == null || b == null) return false;
  return String(a) === String(b);
}

function samePath(a: GroupPath, b: GroupPath): boolean {
  return a.length === b.length && a.every((step, i) => sameGroupValue(step.value, b[i].value));
}

/**
 * The bands directly under a parent, in display order, by value.
 *
 * `rows` must be the whole arranged tree flattened, collapsed bands included,
 * and `paths` its group paths; otherwise a band inside a collapsed parent is
 * missing from the list.
 */
export function siblingGroupValues<R extends GroupPathRow>(
  rows: readonly R[],
  paths: Map<string, GroupPath>,
  parentPath: GroupPath,
): unknown[] {
  const depth = parentPath.length;
  const values: unknown[] = [];
  for (const row of rows) {
    if (!row.getIsGrouped() || row.depth !== depth) continue;
    const path = paths.get(row.id);
    if (!path || !samePath(path.slice(0, depth), parentPath)) continue;
    values.push(path[depth]?.value);
  }
  return values;
}

/** Where a dragged band ends up, as `onGroupReorder` reports it. */
export interface GroupMoveResult {
  value: unknown;
  depth: number;
  path: GroupPath;
  fromIndex: number;
  toIndex: number;
  before: unknown | null;
  after: unknown | null;
  toParentPath: GroupPath | null;
}

/**
 * Works out what dropping one band on another item means.
 *
 * - On a band at the same level under the same parent: a reorder, landing
 *   where that band was, as a sortable list does (after it when dragged down,
 *   before it when dragged up).
 * - On a band at the same level under another parent, or a row inside one: a
 *   move into that parent, landing before the band dropped on.
 * - On the banner one level up: a move into it, at the end, which is how a
 *   band goes into a collapsed or empty parent. On its own parent's banner it
 *   goes to the front.
 * - On a band deeper down, or a row: treated as its ancestor at the dragged
 *   band's level.
 *
 * Returns null for a drop that changes nothing, or that would put a band inside
 * itself or above its own level.
 */
export function computeGroupMove<R extends GroupPathRow>(
  rows: readonly R[],
  paths: Map<string, GroupPath>,
  draggedId: string,
  targetId: string,
): GroupMoveResult | null {
  const draggedPath = paths.get(draggedId);
  const targetPath = paths.get(targetId);
  if (!draggedPath || !targetPath || draggedPath.length === 0) return null;

  const depth = draggedPath.length - 1;
  const value = draggedPath[depth].value;
  const parentPath = draggedPath.slice(0, depth);

  // Onto itself, or anything inside it.
  if (
    targetPath.length >= draggedPath.length &&
    samePath(targetPath.slice(0, draggedPath.length), draggedPath)
  ) {
    return null;
  }

  let newParent: GroupPath;
  let target: { value: unknown } | null;
  if (targetPath.length >= depth + 1) {
    newParent = targetPath.slice(0, depth);
    target = { value: targetPath[depth].value };
  } else if (targetPath.length === depth) {
    newParent = targetPath;
    target = null;
  } else {
    return null;
  }

  const ownSiblings = siblingGroupValues(rows, paths, parentPath);
  const fromIndex = ownSiblings.findIndex((v) => sameGroupValue(v, value));
  if (fromIndex < 0) return null;

  const result = (order: unknown[], to: number, toParentPath: GroupPath | null): GroupMoveResult => ({
    value,
    depth,
    path: draggedPath,
    fromIndex,
    toIndex: to,
    before: to > 0 ? order[to - 1] : null,
    after: to < order.length - 1 ? order[to + 1] : null,
    toParentPath,
  });

  if (samePath(newParent, parentPath)) {
    const to = target ? ownSiblings.findIndex((v) => sameGroupValue(v, target.value)) : 0;
    if (to < 0 || to === fromIndex) return null;
    const order = ownSiblings.slice();
    order.splice(fromIndex, 1);
    order.splice(to, 0, value);
    return result(order, to, null);
  }

  const others = siblingGroupValues(rows, paths, newParent).filter(
    (v) => !sameGroupValue(v, value),
  );
  let to = target ? others.findIndex((v) => sameGroupValue(v, target.value)) : -1;
  if (to < 0) to = others.length;
  const order = others.slice();
  order.splice(to, 0, value);
  return result(order, to, newParent);
}
