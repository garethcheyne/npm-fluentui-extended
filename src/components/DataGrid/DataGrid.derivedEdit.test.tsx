import * as React from 'react';
import { describe, it, expect, vi, beforeAll } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { DataGrid } from './DataGrid';
import type { DataGridColumn } from './DataGrid.types';

/*
 * One edit changing the next cell along: GP % recalculates Sell. Tab commits GP
 * and focuses Sell in the same update, so Sell's editor opens on the old price.
 * It used to keep showing it, and to write it back over the new one on leaving.
 */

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
  cost: number;
  gp: number;
  sell: number;
  qty: number;
}

const COLUMNS: DataGridColumn<Line>[] = [
  { key: 'gp', label: 'GP', dataType: 'decimal', precision: 2, editable: true },
  { key: 'sell', label: 'Sell', dataType: 'money', precision: 2, editable: true },
  { key: 'qty', label: 'Qty', dataType: 'integer', editable: true },
];

/** Reprices a line as a quote grid does: GP sets Sell, and Sell sets GP. */
function PricedGrid({ cost, onEdit }: { cost: number; onEdit: (key: string, value: unknown) => void }) {
  const [rows, setRows] = React.useState<Line[]>([{ id: 'r1', cost, gp: 10, sell: cost / 0.9, qty: 1 }]);
  const handleCellChange = React.useCallback(
    (_row: Line, key: string, value: unknown) => {
      onEdit(key, value);
      setRows((prev) =>
        prev.map((row) => {
          const next = { ...row, [key]: value } as Line;
          if (key === 'gp') next.sell = next.cost / (1 - next.gp / 100);
          if (key === 'sell') next.gp = ((next.sell - next.cost) / next.sell) * 100;
          return next;
        }),
      );
    },
    [onEdit],
  );
  return (
    <FluentProvider theme={webLightTheme}>
      <DataGrid<Line> data={rows} columns={COLUMNS} getRowId={(r) => r.id} onCellChange={handleCellChange} />
    </FluentProvider>
  );
}

const field = (label: string) => screen.getAllByLabelText(label)[0] as HTMLInputElement;

async function editGpThenTab(cost: number) {
  const onEdit = vi.fn();
  render(<PricedGrid cost={cost} onEdit={onEdit} />);
  fireEvent.mouseDown(field('GP'));
  act(() => field('GP').focus());
  fireEvent.change(field('GP'), { target: { value: '50' } });
  fireEvent.keyDown(field('GP'), { key: 'Tab' });
  await waitFor(() => expect(document.activeElement).toBe(field('Sell')));
  return onEdit;
}

describe('a cell whose value changes as it is focused', () => {
  it('shows the new value', async () => {
    await editGpThenTab(442);
    await waitFor(() => expect(field('Sell').value).toBe('884.00'));
  });

  it('writes nothing back when left untouched', async () => {
    const onEdit = await editGpThenTab(442);
    fireEvent.keyDown(field('Sell'), { key: 'Tab' });
    await waitFor(() => expect(document.activeElement).toBe(field('Qty')));
    expect(onEdit.mock.calls).toEqual([['gp', 50]]);
    expect(field('Sell').value).toBe('884.00');
    expect(field('GP').value).toBe('50.00');
  });

  // Over a thousand, so the grouping comma also goes as the cell takes focus.
  it('keeps the value selected, so typing replaces it', async () => {
    await editGpThenTab(1442);
    await waitFor(() => expect(field('Sell').value).toBe('2884.00'));
    expect(field('Sell').selectionStart).toBe(0);
    expect(field('Sell').selectionEnd).toBe('2884.00'.length);
  });

  it('keeps what is being typed when the value changes underneath', () => {
    const grid = (sell: number) => (
      <FluentProvider theme={webLightTheme}>
        <DataGrid<Line>
          data={[{ id: 'r1', cost: 442, gp: 10, sell, qty: 1 }]}
          columns={COLUMNS}
          getRowId={(r) => r.id}
          onCellChange={onCellChange}
        />
      </FluentProvider>
    );
    const onCellChange = vi.fn();
    const { rerender } = render(grid(486));
    act(() => field('Sell').focus());
    fireEvent.change(field('Sell'), { target: { value: '900' } });
    rerender(grid(884));
    expect(field('Sell').value).toBe('900');
    act(() => field('Sell').blur());
    expect(onCellChange.mock.calls.map((c) => [c[1], c[2]])).toEqual([['sell', 900]]);
  });
});
