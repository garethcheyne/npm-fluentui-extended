import * as React from 'react';
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { Lookup } from './Lookup';
import type { LookupOption } from './Lookup.types';

/**
 * The Lookup's first tests.
 *
 * Deliberately nothing about *where* the list appears: jsdom answers every
 * measurement with the same stubbed rectangle, so a positioning assertion here
 * would check the stub rather than the layout and would pass while the list sat
 * in the wrong place on screen. What is worth pinning is that the list renders
 * what it was handed, says so when it has nothing, and reports what was picked.
 */

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 1000 });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => 200 });
  HTMLElement.prototype.getBoundingClientRect = function getRect() {
    return { x: 0, y: 0, top: 0, left: 0, right: 300, bottom: 32, width: 300, height: 32, toJSON: () => '' };
  } as never;
  if (!('ResizeObserver' in globalThis)) {
    (globalThis as Record<string, unknown>).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

const OPTIONS: LookupOption[] = [
  { key: 'p1', text: 'Tap, Chrome', secondaryText: '(TAP-001)' },
  { key: 'p2', text: 'Sink, Steel', secondaryText: '(SNK-002)' },
];

/** Held open, so the tests do not depend on focus behaviour to see the list. */
function renderLookup(props: Partial<React.ComponentProps<typeof Lookup>> = {}) {
  return render(
    <FluentProvider theme={webLightTheme}>
      <Lookup open options={OPTIONS} aria-label="Product" {...props} />
    </FluentProvider>,
  );
}

describe('the list a Lookup shows', () => {
  it('renders every option it was given', () => {
    renderLookup();

    expect(screen.getByText('Tap, Chrome')).toBeInTheDocument();
    expect(screen.getByText('Sink, Steel')).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(2);
  });

  it('says when it has nothing to show', () => {
    renderLookup({ options: [], noResultsMessage: 'No matches' });

    expect(screen.getByText('No matches')).toBeInTheDocument();
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('renders a heading above the options when given one', () => {
    renderLookup({ header: <span>Products</span> });

    expect(screen.getByText('Products')).toBeInTheDocument();
  });

  it('shows an option’s secondary line', () => {
    renderLookup();

    expect(screen.getByText('(TAP-001)')).toBeInTheDocument();
  });

  it('reports what was typed, for a caller that searches server-side', async () => {
    // Every async lookup in this library is driven this way: the caller runs the
    // query and hands back options, rather than the list filtering what it has.
    const onSearchChange = vi.fn();
    renderLookup({ onSearchChange, searchDebounceMs: 0, disableClientFilter: true });

    fireEvent.change(screen.getByLabelText('Product'), { target: { value: 'sink' } });

    await waitFor(() => expect(onSearchChange).toHaveBeenCalledWith('sink'));
  });

  it('reports the option that was picked', () => {
    const onOptionSelect = vi.fn();
    renderLookup({ onOptionSelect });

    fireEvent.click(screen.getByText('Sink, Steel'));

    expect(onOptionSelect).toHaveBeenCalledTimes(1);
    expect(onOptionSelect.mock.calls[0][0]).toMatchObject({ key: 'p2', text: 'Sink, Steel' });
  });

  it('bolds the searched text in names and secondary lines, as Dynamics does', async () => {
    renderLookup({ disableClientFilter: true, searchDebounceMs: 0 });

    fireEvent.change(screen.getByLabelText('Product'), { target: { value: 'ta' } });

    const bold = await screen.findAllByText(/^ta$/i, { selector: 'strong' });
    expect(bold.map((b) => b.textContent)).toEqual(['Ta', 'TA']);
  });

  it('can leave the searched text plain', () => {
    renderLookup({ disableClientFilter: true, searchDebounceMs: 0, highlightMatch: false });

    fireEvent.change(screen.getByLabelText('Product'), { target: { value: 'ta' } });

    expect(screen.queryAllByText(/^ta$/i, { selector: 'strong' })).toHaveLength(0);
    expect(screen.getByText('Tap, Chrome')).toBeInTheDocument();
  });

  it('says "No records found." by default, as Dynamics does', () => {
    renderLookup({ options: [] });

    expect(screen.getByText('No records found.')).toBeInTheDocument();
  });

  it('shows a spinner instead of an empty list while loading', () => {
    // Without this a search still in flight reads as a search that found
    // nothing, which is what sent people looking for a bug that was not there.
    renderLookup({ options: [], loading: true, noResultsMessage: 'No matches' });

    expect(screen.queryByText('No matches')).not.toBeInTheDocument();
  });
});

describe('editSelectionOnBackspace', () => {
  // Not held open: the badge and the edit both depend on the list opening and closing
  const renderSelected = (props: Partial<React.ComponentProps<typeof Lookup>> = {}) => {
    const onSearchChange = vi.fn();
    const onOptionSelect = vi.fn();
    render(
      <FluentProvider theme={webLightTheme}>
        <Lookup
          options={OPTIONS}
          selectedOption={OPTIONS[0]}
          onSearchChange={onSearchChange}
          onOptionSelect={onOptionSelect}
          searchDebounceMs={0}
          editSelectionOnBackspace
          {...props}
        />
      </FluentProvider>,
    );
    return { onSearchChange, onOptionSelect };
  };

  const openInput = () => {
    fireEvent.click(screen.getByText('Tap, Chrome'));
    return screen.getByRole('textbox') as HTMLInputElement;
  };

  it('hands the selected value back as search text on Backspace', async () => {
    const { onSearchChange, onOptionSelect } = renderSelected();
    const input = openInput();

    fireEvent.keyDown(input, { key: 'Backspace' });

    expect(input.value).toBe('Tap, Chrome');
    await waitFor(() => expect(onSearchChange).toHaveBeenCalledWith('Tap, Chrome'));
    // Editing is not clearing - the record keeps its value until a new choice
    expect(onOptionSelect).not.toHaveBeenCalled();
  });

  it('puts the badge back when the edit is abandoned', () => {
    renderSelected();
    const input = openInput();

    fireEvent.keyDown(input, { key: 'Backspace' });
    fireEvent.keyDown(input, { key: 'Escape' });

    expect(screen.getByText('Tap, Chrome')).toBeInTheDocument();
  });

  it('leaves Backspace alone when the option is off', () => {
    renderSelected({ editSelectionOnBackspace: false });
    const input = openInput();

    fireEvent.keyDown(input, { key: 'Backspace' });

    expect(input.value).toBe('');
  });
});

describe('native resting text and browsing', () => {
  function renderField(props: Partial<React.ComponentProps<typeof Lookup>> = {}) {
    return render(
      <FluentProvider theme={webLightTheme}>
        <Lookup options={OPTIONS} placeholder="Look for Account" restPlaceholder="---" {...props} />
      </FluentProvider>
    );
  }

  it('shows the resting text until the pointer or focus reaches the field', () => {
    renderField();
    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.placeholder).toBe('---');

    fireEvent.mouseEnter(input.parentElement!.parentElement!);
    expect(input.placeholder).toBe('Look for Account');

    fireEvent.mouseLeave(input.parentElement!.parentElement!);
    expect(input.placeholder).toBe('---');

    fireEvent.focus(input);
    expect(input.placeholder).toBe('Look for Account');
  });

  it('keeps the prompt all the time when no resting text is given', () => {
    renderField({ restPlaceholder: undefined });
    expect((screen.getByRole('textbox') as HTMLInputElement).placeholder).toBe('Look for Account');
  });

  it('shows the resting text in an empty read-only field, which has no input', () => {
    renderField({ readOnly: true });
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText('---')).toBeTruthy();
  });

  it('asks the host to browse on Enter when no result is highlighted', () => {
    const onBrowse = vi.fn();
    const onOptionSelect = vi.fn();
    renderField({ options: [], onBrowse, onOptionSelect });
    const input = screen.getByRole('textbox');
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onBrowse).toHaveBeenCalledTimes(1);
    expect(onOptionSelect).not.toHaveBeenCalled();
  });

  it('does not browse from a read-only field', () => {
    const onBrowse = vi.fn();
    renderField({ readOnly: true, selectedOption: OPTIONS[0], onBrowse });
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(onBrowse).not.toHaveBeenCalled();
  });
});

describe('the heading', () => {
  it('stands over results only, not over the empty message', () => {
    renderLookup({ options: [], header: 'Accounts', noResultsMessage: 'No records found.' });
    expect(screen.getByText('No records found.')).toBeInTheDocument();
    expect(screen.queryByText('Accounts')).toBeNull();
  });
});

describe('opening the selected record', () => {
  const RECORD: LookupOption = { key: 'a1', text: 'Contoso', entityName: 'account', recordId: 'a1' };

  function renderSelected(props: Partial<React.ComponentProps<typeof Lookup>> = {}) {
    return render(
      <FluentProvider theme={webLightTheme}>
        <Lookup options={[RECORD]} selectedOption={RECORD} {...props} />
      </FluentProvider>,
    );
  }

  it('opens on double-click by default, and a single click does nothing', () => {
    const onRecordClick = vi.fn();
    renderSelected({ onRecordClick });
    const value = screen.getByRole('link', { name: 'Contoso' });

    fireEvent.click(value);
    expect(onRecordClick).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.doubleClick(value);
    expect(onRecordClick).toHaveBeenCalledWith(RECORD);
  });

  it('opens on a single click when asked', () => {
    const onRecordClick = vi.fn();
    renderSelected({ onRecordClick, openRecordOn: 'click' });
    fireEvent.click(screen.getByRole('link', { name: 'Contoso' }));
    expect(onRecordClick).toHaveBeenCalledTimes(1);
  });

  it('opens on Enter', () => {
    const onRecordClick = vi.fn();
    renderSelected({ onRecordClick });
    fireEvent.keyDown(screen.getByRole('link', { name: 'Contoso' }), { key: 'Enter' });
    expect(onRecordClick).toHaveBeenCalledTimes(1);
  });

  it('can be turned off', () => {
    const onRecordClick = vi.fn();
    renderSelected({ onRecordClick, openRecordOn: 'none' });
    expect(screen.queryByRole('link')).toBeNull();
    fireEvent.doubleClick(screen.getByText('Contoso'));
    expect(onRecordClick).not.toHaveBeenCalled();
  });

  describe('built-in navigation', () => {
    const win = window as unknown as { Xrm?: unknown };
    afterEach(() => {
      delete win.Xrm;
      vi.restoreAllMocks();
    });

    it('opens a Dynamics dialog for target dialog', () => {
      const navigateTo = vi.fn();
      win.Xrm = { Navigation: { navigateTo, openForm: vi.fn() } };
      renderSelected({ openRecordTarget: 'dialog' });
      fireEvent.doubleClick(screen.getByRole('link', { name: 'Contoso' }));
      expect(navigateTo).toHaveBeenCalledWith(
        { pageType: 'entityrecord', entityName: 'account', entityId: 'a1' },
        expect.objectContaining({ target: 2 }),
      );
    });

    it('opens the form in a new window for target newTab', () => {
      const openForm = vi.fn();
      win.Xrm = { Navigation: { openForm } };
      renderSelected({ openRecordTarget: 'newTab' });
      fireEvent.doubleClick(screen.getByRole('link', { name: 'Contoso' }));
      expect(openForm).toHaveBeenCalledWith({ entityName: 'account', entityId: 'a1', openInNewWindow: true });
    });

    it('opens the form in this window by default', () => {
      const openForm = vi.fn();
      win.Xrm = { Navigation: { openForm } };
      renderSelected();
      fireEvent.doubleClick(screen.getByRole('link', { name: 'Contoso' }));
      expect(openForm).toHaveBeenCalledWith({ entityName: 'account', entityId: 'a1', openInNewWindow: false });
    });

    it('opens a new tab without Xrm for target newTab', () => {
      const open = vi.spyOn(window, 'open').mockImplementation(() => null);
      renderSelected({ openRecordTarget: 'newTab' });
      fireEvent.doubleClick(screen.getByRole('link', { name: 'Contoso' }));
      expect(open).toHaveBeenCalledWith(expect.stringContaining('etn=account'), '_blank', 'noopener');
    });
  });
});
