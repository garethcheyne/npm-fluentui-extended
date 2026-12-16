import * as React from 'react';
import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { DataGrid } from './DataGrid';
import {
  arrangeGroups,
  compareGroupSortValues,
  computeGroupMove,
  groupPaths,
  siblingGroupValues,
} from './DataGrid.compute';
import type { DataGridColumn } from './DataGrid.types';

/*
 * The follow-up work that lets DataGrid replace ProductQuoteGrid's Task → Group
 * grid (enhancements/DataGrid-replace-project-grids.md, F1–F6): group order,
 * dragging bands, empty bands, total labels, the footer's scope, and read-only
 * rows.
 */

// ── Pure helpers ────────────────────────────────────────────────────────────

interface FakeRow {
  id: string;
  depth: number;
  getIsGrouped: () => boolean;
  groupingColumnId?: string;
  groupingValue?: unknown;
}

const band = (id: string, depth: number, columnKey: string, value: unknown): FakeRow => ({
  id,
  depth,
  getIsGrouped: () => true,
  groupingColumnId: columnKey,
  groupingValue: value,
});
const leaf = (id: string, depth: number): FakeRow => ({ id, depth, getIsGrouped: () => false });

/**
 * Two tasks, each with groups, in TanStack's first-appearance order:
 *
 *   task 2000 → Vendor B (r1), Vendor A (r2)
 *   task 1000 → Vendor C (r3)
 *   task 3000 → Vendor A (r4)
 */
function taskTree(): FakeRow[] {
  return [
    band('t2000', 0, 'task', 2000),
    band('t2000>B', 1, 'group', 'Vendor B'),
    leaf('r1', 2),
    band('t2000>A', 1, 'group', 'Vendor A'),
    leaf('r2', 2),
    band('t1000', 0, 'task', 1000),
    band('t1000>C', 1, 'group', 'Vendor C'),
    leaf('r3', 2),
    band('t3000', 0, 'task', 3000),
    band('t3000>A', 1, 'group', 'Vendor A'),
    leaf('r4', 2),
  ];
}

const sortByValue = (row: FakeRow) => row.groupingValue;

describe('compareGroupSortValues', () => {
  it('compares numbers as numbers, not as text', () => {
    expect(compareGroupSortValues(900, 1000)).toBeLessThan(0);
  });

  it('compares text by the shared collator', () => {
    expect(compareGroupSortValues('apple', 'Banana')).toBeLessThan(0);
  });

  it('puts null, undefined and NaN last', () => {
    const values = [null, 3, undefined, 1, Number.NaN];
    expect(values.sort(compareGroupSortValues).slice(0, 2)).toEqual([1, 3]);
  });
});

describe('arrangeGroups', () => {
  it('orders every level of bands, carrying their rows with them', () => {
    const ids = arrangeGroups(taskTree(), sortByValue).map((r) => r.id);
    expect(ids).toEqual([
      't1000', 't1000>C', 'r3',
      't2000', 't2000>A', 'r2', 't2000>B', 'r1',
      't3000', 't3000>A', 'r4',
    ]);
  });

  it('leaves the list alone without a sort', () => {
    const rows = taskTree();
    expect(arrangeGroups(rows, null).map((r) => r.id)).toEqual(rows.map((r) => r.id));
  });

  it('keeps data rows in the order they came in', () => {
    const rows = [band('g', 0, 'c', 'x'), leaf('b', 1), leaf('a', 1)];
    expect(arrangeGroups(rows, () => 1).map((r) => r.id)).toEqual(['g', 'b', 'a']);
  });

  it('keeps bands with equal values in their arriving order', () => {
    const rows = [band('g2', 0, 'c', 'b'), band('g1', 0, 'c', 'a')];
    expect(arrangeGroups(rows, () => 0).map((r) => r.id)).toEqual(['g2', 'g1']);
  });

  it('orders a collapsed band, which arrives with no contents', () => {
    const rows = [band('g2', 0, 'c', 2), leaf('r', 1), band('g1', 0, 'c', 1)];
    expect(arrangeGroups(rows, sortByValue).map((r) => r.id)).toEqual(['g1', 'g2', 'r']);
  });
});

describe('computeGroupMove', () => {
  const arranged = arrangeGroups(taskTree(), sortByValue);
  const paths = groupPaths(arranged);

  it('lists a parent’s bands in display order', () => {
    expect(siblingGroupValues(arranged, paths, [])).toEqual([1000, 2000, 3000]);
    expect(
      siblingGroupValues(arranged, paths, [{ columnKey: 'task', value: 2000 }]),
    ).toEqual(['Vendor A', 'Vendor B']);
  });

  it('reorders a task dragged down onto a later one, landing after it', () => {
    expect(computeGroupMove(arranged, paths, 't1000', 't2000')).toMatchObject({
      value: 1000,
      depth: 0,
      fromIndex: 0,
      toIndex: 1,
      before: 2000,
      after: 3000,
      toParentPath: null,
    });
  });

  it('reorders a task dragged up onto the first, landing before it', () => {
    expect(computeGroupMove(arranged, paths, 't3000', 't1000')).toMatchObject({
      fromIndex: 2,
      toIndex: 0,
      before: null,
      after: 1000,
    });
  });

  it('treats a drop on a row or an inner band as its task', () => {
    expect(computeGroupMove(arranged, paths, 't1000', 'r4')).toMatchObject({
      toIndex: 2,
      before: 3000,
      after: null,
    });
    expect(computeGroupMove(arranged, paths, 't1000', 't3000>A')).toMatchObject({ toIndex: 2 });
  });

  it('moves a group into another task, before the band it was dropped on', () => {
    expect(computeGroupMove(arranged, paths, 't1000>C', 't2000>B')).toMatchObject({
      value: 'Vendor C',
      depth: 1,
      path: [
        { columnKey: 'task', value: 1000 },
        { columnKey: 'group', value: 'Vendor C' },
      ],
      toIndex: 1,
      before: 'Vendor A',
      after: 'Vendor B',
      toParentPath: [{ columnKey: 'task', value: 2000 }],
    });
  });

  it('moves a group onto another task’s banner, to the end of it', () => {
    expect(computeGroupMove(arranged, paths, 't1000>C', 't2000')).toMatchObject({
      toIndex: 2,
      before: 'Vendor B',
      after: null,
      toParentPath: [{ columnKey: 'task', value: 2000 }],
    });
  });

  it('moves a group to the front when dropped on its own task’s banner', () => {
    expect(computeGroupMove(arranged, paths, 't2000>B', 't2000')).toMatchObject({
      fromIndex: 1,
      toIndex: 0,
      after: 'Vendor A',
      toParentPath: null,
    });
  });

  it('ignores a drop on itself, inside itself, or that changes nothing', () => {
    expect(computeGroupMove(arranged, paths, 't2000', 't2000')).toBeNull();
    expect(computeGroupMove(arranged, paths, 't2000', 't2000>A')).toBeNull();
    expect(computeGroupMove(arranged, paths, 't2000', 'r1')).toBeNull();
    expect(computeGroupMove(arranged, paths, 't2000>A', 't2000')).toBeNull();
  });
});

// ── Rendered ────────────────────────────────────────────────────────────────

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 600 });
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 1000 });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => 600 });
  HTMLElement.prototype.getBoundingClientRect = function getRect() {
    return { x: 0, y: 0, top: 0, left: 0, right: 1000, bottom: 600, width: 1000, height: 600, toJSON: () => '' };
  } as never;
  if (!('ResizeObserver' in globalThis)) {
    (globalThis as Record<string, unknown>).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

interface Line extends Record<string, unknown> {
  id: string;
  code: string;
  category: string;
  qty: number;
  price: number;
}

const ROWS: Line[] = [
  { id: 'r1', code: 'AAA', category: 'Alpha', qty: 3, price: 10.5 },
  { id: 'r2', code: 'BBB', category: 'Beta', qty: 1, price: 200 },
  { id: 'r3', code: 'CCC', category: 'Alpha', qty: 7, price: 45.25 },
];

const COLUMNS: DataGridColumn<Line>[] = [
  { key: 'code', label: 'Code', editable: true },
  { key: 'category', label: 'Category', groupable: true },
  { key: 'qty', label: 'Qty', dataType: 'integer', editable: true, summary: 'sum' },
  { key: 'price', label: 'Price', dataType: 'money', editable: true, summary: 'sum' },
];

type GridProps = Partial<React.ComponentProps<typeof DataGrid<Line>>>;

function grid(props: GridProps = {}) {
  return (
    <FluentProvider theme={webLightTheme}>
      <DataGrid<Line> data={ROWS} columns={COLUMNS} getRowId={(row) => row.id} {...props} />
    </FluentProvider>
  );
}

const renderGrid = (props: GridProps = {}) => render(grid(props));

function bannerTexts(): string[] {
  return Array.from(document.querySelectorAll<HTMLElement>('tr[data-group-depth]')).map(
    (tr) => (tr.textContent ?? '').replace(/[▾▸]/g, '').trim(),
  );
}

function footerCells(): HTMLTableCellElement[] {
  return Array.from(document.querySelectorAll<HTMLTableCellElement>('tfoot td'));
}

describe('getGroupSortValue', () => {
  it('orders the bands by the value it returns, over first appearance', () => {
    renderGrid({ groupBy: 'category' });
    expect(bannerTexts()).toEqual(['Alpha(2)', 'Beta(1)']);

    const order: Record<string, number> = { Beta: 1, Alpha: 2 };
    renderGrid({
      groupBy: 'category',
      getGroupSortValue: ({ value }) => order[String(value)],
    });
    expect(bannerTexts().slice(2)).toEqual(['Beta(1)', 'Alpha(2)']);
  });

  it('hands it the band’s rows', () => {
    const seen: Array<[unknown, string[]]> = [];
    renderGrid({
      groupBy: 'category',
      getGroupSortValue: ({ value, rows }) => {
        seen.push([value, rows.map((r) => r.id)]);
        return String(value);
      },
    });
    expect(seen).toContainEqual(['Alpha', ['r1', 'r3']]);
  });
});

describe('extraGroups', () => {
  it('shows a band no row holds, empty and placed by the group sort', () => {
    renderGrid({
      groupBy: 'category',
      extraGroups: [{ value: 'Aardvark' }],
      getGroupSortValue: ({ value }) => String(value),
      renderGroupHeader: (ctx) => `${String(ctx.value)}${ctx.empty ? ' (empty)' : ''}`,
    });
    expect(bannerTexts()).toEqual(['Aardvark (empty)', 'Alpha', 'Beta']);
  });

  it('goes after the others without a group sort', () => {
    renderGrid({ groupBy: 'category', extraGroups: [{ value: 'Aardvark' }] });
    expect(bannerTexts()).toEqual(['Alpha(2)', 'Beta(1)', 'Aardvark(0)']);
  });

  it('is not repeated where a real band has the value, or listed twice', () => {
    renderGrid({
      groupBy: 'category',
      extraGroups: [{ value: 'Beta' }, { value: 'New' }, { value: 'New' }],
    });
    expect(bannerTexts()).toEqual(['Alpha(2)', 'Beta(1)', 'New(0)']);
  });

  it('is hidden while the search is filtering', () => {
    renderGrid({ groupBy: 'category', extraGroups: [{ value: 'New' }], globalFilter: 'AAA' });
    expect(bannerTexts()).toEqual(['Alpha(1)']);
  });

  it('gets no subtotal and does not count towards the minimum', () => {
    const { container } = renderGrid({
      groupBy: 'category',
      extraGroups: [{ value: 'New' }],
      groupSubtotals: ['qty'],
      groupSubtotalsMinGroups: 2,
      renderSubtotalLabel: (ctx) => `Subtotal ${String(ctx.value)}`,
      footerSummary: false,
    });
    const labels = Array.from(container.querySelectorAll('tbody td')).map((td) => td.textContent);
    expect(labels).toContain('Subtotal Alpha');
    expect(labels).toContain('Subtotal Beta');
    expect(labels).not.toContain('Subtotal New');
  });

  it('ignores deeper entries, which are not supported yet', () => {
    renderGrid({
      groupBy: 'category',
      extraGroups: [{ value: 'X', path: [{ columnKey: 'category', value: 'Alpha' }] }],
    });
    expect(bannerTexts()).toEqual(['Alpha(2)', 'Beta(1)']);
  });
});

describe('subtotal and footer labels', () => {
  it('labels a subtotal with the group and count by default, across the untotalled columns', () => {
    const { container } = renderGrid({
      groupBy: 'category',
      groupSubtotals: ['price'],
      footerSummary: false,
    });
    // Category is hidden while grouped on, so the label covers Code and Qty.
    const label = Array.from(container.querySelectorAll<HTMLTableCellElement>('tbody td')).find(
      (td) => td.textContent === 'Alpha (2)',
    );
    expect(label?.colSpan).toBe(2);
  });

  it('uses renderSubtotalLabel, with a count that honours includeInSummary', () => {
    renderGrid({
      groupBy: 'category',
      groupSubtotals: ['qty'],
      includeInSummary: (_row, id) => id !== 'r1',
      renderSubtotalLabel: (ctx) => `Subtotal · ${String(ctx.value)} (${ctx.count})`,
      footerSummary: false,
    });
    expect(screen.getByText('Subtotal · Alpha (1)')).toBeInTheDocument();
  });

  it('leaves the footer unlabelled unless asked', () => {
    renderGrid();
    expect(footerCells()).toHaveLength(4);
    expect(footerCells().every((td) => td.colSpan === 1)).toBe(true);
  });

  it('labels the footer across the columns before the first total', () => {
    renderGrid({ renderFooterLabel: ({ count }) => `Total (${count})` });
    const cells = footerCells();
    expect(cells).toHaveLength(3);
    expect(cells[0].textContent).toBe('Total (3)');
    expect(cells[0].colSpan).toBe(2);
  });

  it('leaves no room for a label when the first column is totalled', () => {
    renderGrid({
      columns: [COLUMNS[2], COLUMNS[0]],
      renderFooterLabel: () => 'Total',
    });
    expect(screen.queryByText('Total')).toBeNull();
  });
});

describe('footerScope', () => {
  it('totals the filtered rows by default', () => {
    renderGrid({ globalFilter: 'AAA' });
    expect(footerCells()[2].textContent).toBe('3');
  });

  it('totals every row with footerScope all, whatever the filter', () => {
    renderGrid({ globalFilter: 'AAA', footerScope: 'all' });
    expect(footerCells()[2].textContent).toBe('11');
  });

  it('still leaves excluded rows out with footerScope all', () => {
    renderGrid({ globalFilter: 'AAA', footerScope: 'all', includeInSummary: (_r, id) => id !== 'r2' });
    expect(footerCells()[2].textContent).toBe('10');
  });

  it('includes rows inside collapsed groups', async () => {
    renderGrid({ groupBy: 'category' });
    const alpha = document.querySelector<HTMLElement>('tr[data-group-depth] td')!;
    fireEvent.click(alpha);
    await waitFor(() => expect(document.querySelector('tr[data-row-id="r1"]')).toBeNull());
    // Category is hidden while grouped on, so Qty is the second column.
    expect(footerCells()[1].textContent).toBe('11');
  });
});

describe('isRowReadOnly', () => {
  it('draws the row without editors, leaving the others editable', () => {
    renderGrid({ onCellChange: vi.fn(), isRowReadOnly: (_row, id) => id === 'r2' });
    expect(screen.getAllByLabelText('Code')).toHaveLength(2);
    expect(document.querySelector('tr[data-row-id="r2"]')?.textContent).toContain('BBB');
  });

  it('is skipped by Tab', async () => {
    renderGrid({ onCellChange: vi.fn(), isRowReadOnly: (_row, id) => id === 'r2' });
    const price = screen.getAllByLabelText('Price')[0];
    fireEvent.mouseDown(price);
    price.focus();
    fireEvent.keyDown(price, { key: 'Tab' });
    // r2 is read-only, so Tab from r1's last cell lands on r3's first.
    const r3Code = document.querySelector<HTMLElement>(
      'tr[data-row-id="r3"] td[data-column-key="code"] input',
    );
    await waitFor(() => expect(document.activeElement).toBe(r3Code));
  });

  it('still opens the row menu on a read-only row', () => {
    const onRowContextMenu = vi.fn();
    renderGrid({ onRowContextMenu, isRowReadOnly: () => true });
    fireEvent.contextMenu(document.querySelector('tr[data-row-id="r2"] td[data-column-key="code"]')!);
    expect(onRowContextMenu).toHaveBeenCalledWith(ROWS[1], 'r2', expect.anything());
  });

  it('marks the cell read-only for cellContextMenu', () => {
    const cellContextMenu = vi.fn(() => null);
    renderGrid({ onCellChange: vi.fn(), cellContextMenu, isRowReadOnly: (_row, id) => id === 'r2' });
    fireEvent.contextMenu(document.querySelector('tr[data-row-id="r2"] td[data-column-key="code"]')!);
    expect(cellContextMenu).toHaveBeenCalledWith(expect.objectContaining({ rowId: 'r2', readOnly: true }));
  });
});

describe('getGroupStyle', () => {
  it('colours each banner from what it returns, leaving the others alone', () => {
    renderGrid({
      groupBy: 'category',
      getGroupStyle: (ctx) =>
        ctx.value === 'Alpha' ? { background: 'rgb(1, 2, 3)', accent: 'rgb(4, 5, 6)', color: 'rgb(7, 8, 9)' } : null,
    });
    const [alpha, beta] = Array.from(
      document.querySelectorAll<HTMLTableCellElement>('tr[data-group-depth] td'),
    );
    expect(alpha.style.backgroundColor).toBe('rgb(1, 2, 3)');
    expect(alpha.style.borderLeftColor).toBe('rgb(4, 5, 6)');
    expect(alpha.style.color).toBe('rgb(7, 8, 9)');
    expect(beta.style.backgroundColor).toBe('');
  });

  it('can tell nested levels apart by depth', () => {
    renderGrid({
      groupBy: ['category', 'code'],
      getGroupStyle: (ctx) => (ctx.depth === 0 ? { background: 'rgb(9, 9, 9)' } : undefined),
    });
    const outer = document.querySelectorAll<HTMLTableCellElement>('tr[data-group-depth="0"] td');
    const inner = document.querySelectorAll<HTMLTableCellElement>('tr[data-group-depth="1"] td');
    expect(Array.from(outer).every((td) => td.style.backgroundColor === 'rgb(9, 9, 9)')).toBe(true);
    expect(Array.from(inner).every((td) => td.style.backgroundColor === '')).toBe(true);
  });
});

describe('reorderableGroups', () => {
  it('puts a grip on each band when enabled', () => {
    renderGrid({ groupBy: 'category', reorderableGroups: true, onGroupReorder: vi.fn() });
    expect(screen.getAllByLabelText('Reorder group')).toHaveLength(2);
  });

  it('needs onGroupReorder as well', () => {
    renderGrid({ groupBy: 'category', reorderableGroups: true });
    expect(screen.queryAllByLabelText('Reorder group')).toHaveLength(0);
  });

  it('enables levels by depth', () => {
    renderGrid({
      groupBy: ['category', 'code'],
      reorderableGroups: (depth) => depth === 1,
      onGroupReorder: vi.fn(),
    });
    // Two outer bands without grips, three inner bands with them.
    expect(screen.getAllByLabelText('Reorder group')).toHaveLength(3);
  });

  it('does not collapse the band when the grip is clicked', () => {
    renderGrid({ groupBy: 'category', reorderableGroups: true, onGroupReorder: vi.fn() });
    fireEvent.click(screen.getAllByLabelText('Reorder group')[0]);
    expect(document.querySelector('tr[data-row-id="r1"]')).not.toBeNull();
  });

  it('gives an empty band no grip, since it has nothing to move', () => {
    renderGrid({
      groupBy: 'category',
      extraGroups: [{ value: 'New' }],
      reorderableGroups: true,
      onGroupReorder: vi.fn(),
    });
    expect(screen.getAllByLabelText('Reorder group')).toHaveLength(2);
  });
});

describe('values from getCellValue', () => {
  it('regroups when getCellValue changes without the data changing', () => {
    // The app keeps where a row is grouped outside the row (a move not yet saved),
    // so only getCellValue changes. TanStack caches values per row; the grid
    // must not keep the row in its old group.
    const moved = (moves: Record<string, string>) =>
      (row: Line, key: string, _rowId: string, base: unknown) =>
        key === 'category' ? (moves[row.id] ?? base) : base;
    const { rerender } = render(grid({ groupBy: 'category', getCellValue: moved({}) }));
    expect(bannerTexts()).toEqual(['Alpha(2)', 'Beta(1)']);

    rerender(grid({ groupBy: 'category', getCellValue: moved({ r1: 'Beta' }) }));
    expect(bannerTexts()).toEqual(['Beta(2)', 'Alpha(1)']);
  });
});
