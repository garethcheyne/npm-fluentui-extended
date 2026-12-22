import * as React from 'react';
import {
  Spinner,
  Tooltip,
  mergeClasses,
  Portal,
  useId,
  Checkbox,
} from '@fluentui/react-components';
import { DismissRegular, ChevronDownRegular, ChevronRightRegular, SearchRegular } from '@fluentui/react-icons';
import { lookupClassNames, useLookupStyles } from './Lookup.styles';
import { DEFAULT_FIELD_APPEARANCE } from '../../types/appearance';
import { LookupHoverCard } from './Lookup.HoverCard';
import { buildHierarchy, expandedByDefault, flattenHierarchy } from './Lookup.hierarchy';
import type { HierarchyRow } from './Lookup.hierarchy';
import type { LookupProps, LookupOption } from './Lookup.types';

/** Indent per level of a hierarchical list, in px. */
const TREE_INDENT = 16;

/** Whether an option matches typed search text, already lower-cased. */
const matchesSearch = (opt: LookupOption, lowerSearch: string): boolean => {
  // Check primary text
  if (opt.text.toLowerCase().includes(lowerSearch)) {
    return true;
  }
  // Check searchFields (hidden searchable content)
  if (opt.searchFields && opt.searchFields.toLowerCase().includes(lowerSearch)) {
    return true;
  }
  // Check secondaryText only if it's a string
  if (typeof opt.secondaryText === 'string') {
    return opt.secondaryText.toLowerCase().includes(lowerSearch);
  }
  return false;
};

export { lookupClassNames };

/**
 * Bold each part of a string that matches the search, as a native Dynamics lookup does.
 * Anything other than a non-empty string is returned unchanged.
 */
function highlightText(text: React.ReactNode, search: string, className?: string): React.ReactNode {
  const query = search.trim().toLowerCase();
  if (typeof text !== 'string' || !query) return text;
  const lower = text.toLowerCase();
  const parts: React.ReactNode[] = [];
  let start = 0;
  let index = lower.indexOf(query);
  while (index !== -1) {
    if (index > start) parts.push(text.slice(start, index));
    parts.push(<strong key={index} className={className}>{text.slice(index, index + query.length)}</strong>);
    start = index + query.length;
    index = lower.indexOf(query, start);
  }
  if (parts.length === 0) return text;
  if (start < text.length) parts.push(text.slice(start));
  return parts;
}

type XrmNavigation = {
  openForm?: (options: { entityName: string; entityId: string; openInNewWindow?: boolean }) => unknown;
  navigateTo?: (pageInput: object, navigationOptions?: object) => unknown;
};

/** `Xrm` of this window, or of the parent when the control runs in a web resource frame. */
function findXrmNavigation(): XrmNavigation | undefined {
  const lookIn = (w: Window | null | undefined) => {
    try {
      return (w as (Window & { Xrm?: { Navigation?: XrmNavigation } }) | null | undefined)?.Xrm?.Navigation;
    } catch {
      return undefined; // a parent on another origin
    }
  };
  return lookIn(window) ?? (window.parent !== window ? lookIn(window.parent) : undefined);
}

/**
 * Open a Dynamics record: in this window (as a native lookup), in a Dynamics dialog over the page,
 * or in a new tab. Without `Xrm` it builds the `main.aspx` link itself, and a dialog becomes a tab.
 */
function openDynamicsRecord(
  entityName: string,
  recordId: string,
  target: 'sameWindow' | 'dialog' | 'newTab',
): void {
  const navigation = findXrmNavigation();
  if (target === 'dialog' && navigation?.navigateTo) {
    void navigation.navigateTo(
      { pageType: 'entityrecord', entityName, entityId: recordId },
      { target: 2, position: 1, width: { value: 80, unit: '%' }, height: { value: 80, unit: '%' } },
    );
    return;
  }
  if (navigation?.openForm) {
    void navigation.openForm({ entityName, entityId: recordId, openInNewWindow: target !== 'sameWindow' });
    return;
  }
  const url = new URL('/main.aspx', window.location.origin);
  url.searchParams.set('pagetype', 'entityrecord');
  url.searchParams.set('etn', entityName);
  url.searchParams.set('id', recordId);
  if (target === 'sameWindow') window.location.assign(url.toString());
  else window.open(url.toString(), '_blank', 'noopener');
}

export const Lookup: React.FC<LookupProps> = ({
  id,
  options = [],
  selectedKey,
  selectedOption: selectedOptionProp,
  onOptionSelect,
  onSearchChange,
  placeholder = 'Search...',
  restPlaceholder,
  onBrowse,
  loading = false,
  noResultsMessage = 'No records found.',
  highlightMatch = true,
  clearable = true,
  readOnly = false,
  inline = false,
  searchIcon = 'always',
  minSearchLength = 0,
  searchDebounceMs = 300,
  matchInputWidth = true,
  disabled,
  header,
  footer,
  open: controlledOpen,
  onOpenChange,
  disableClientFilter = false,
  editSelectionOnBackspace = false,
  // Dynamics 365 renders fields filled rather than outlined, so that is the default here
  appearance = DEFAULT_FIELD_APPEARANCE,
  entityIcon,
  entityImage,
  recordLinkAppearance = true,
  onRecordClick,
  openRecordOn = 'doubleClick',
  openRecordTarget = 'sameWindow',
  // Size prop for matching other FluentUI controls (small = 24px, medium = 32px)
  size = 'medium',
  // Multi-select props
  showHoverCard = false,
  hoverCardColumns,
  renderHoverCard,
  hoverCardTarget = 'both',
  hoverCardDelayMs = 400,
  hoverCardActions,
  mountNode,
  multiSelect = false,
  maxSelection,
  selectedKeys: selectedKeysProp,
  selectedOptions: selectedOptionsProp,
  onOptionsSelect,
  hierarchical = false,
  defaultExpanded = 'all',
  onLoadChildren,
  selectableParents = true,
  showPath = false,
  pathSeparator = ' › ',
  className,
  ...inputProps
}) => {
  const styles = useLookupStyles();
  const ariaLabel = inputProps['aria-label'];
  const ariaLabelledBy = inputProps['aria-labelledby'];

  // Generate unique ID for accessibility - use provided id or auto-generate
  const autoId = useId('lookup-');
  const lookupId = id ?? autoId;

  const [internalOpen, setInternalOpen] = React.useState(false);

  // Controlled vs uncontrolled open state
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const setIsOpen = React.useCallback(
    (value: boolean | ((prev: boolean) => boolean)) => {
      const nextValue = typeof value === 'function' ? value(isOpen) : value;
      if (!isControlled) {
        setInternalOpen(nextValue);
      }
      onOpenChange?.(nextValue);
    },
    [isControlled, isOpen, onOpenChange]
  );
  const [searchText, setSearchText] = React.useState('');
  const [highlightedIndex, setHighlightedIndex] = React.useState(-1);
  // The selected value is in the search box being edited, so its badge is hidden
  const [editingSelection, setEditingSelection] = React.useState(false);
  const [expandedKeys, setExpandedKeys] = React.useState<Set<string>>(new Set());
  const [internalSelectedOption, setInternalSelectedOption] = React.useState<LookupOption | null>(null);
  // Multi-select internal state
  const [internalSelectedOptions, setInternalSelectedOptions] = React.useState<LookupOption[]>([]);
  // Hierarchy: nodes opened or closed by hand, over the `defaultExpanded` setting
  const [treeToggles, setTreeToggles] = React.useState<Map<string, boolean>>(new Map());
  // Children fetched through onLoadChildren, kept beside the options handed in
  const [loadedChildren, setLoadedChildren] = React.useState<LookupOption[]>([]);
  const [loadingKeys, setLoadingKeys] = React.useState<Set<string>>(new Set());
  // Nodes whose load has finished, so a node that came back empty loses its chevron
  const [exhaustedKeys, setExhaustedKeys] = React.useState<Set<string>>(new Set());

  const inputRef = React.useRef<HTMLInputElement>(null);
  const inputWrapperRef = React.useRef<HTMLDivElement>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const debounceRef = React.useRef<ReturnType<typeof setTimeout>>();
  const justSelectedRef = React.useRef(false);
  /**
   * The list's rendered height, so a flipped dropdown can be placed by its
   * bottom edge. Measured after it opens; the first frame uses the cap, which
   * is why the portal stays hidden until a position has been calculated.
   */
  const dropdownHeightRef = React.useRef(0);
  const [dropdownPosition, setDropdownPosition] = React.useState<{
    top: number;
    left: number;
    width: number;
    /** Room the list has to fill, once it knows which way it opened. */
    maxHeight: number;
  }>({ top: 0, left: 0, width: 0, maxHeight: 0 });
  // Track whether position has been calculated to prevent flash at 0,0
  const [dropdownPositionReady, setDropdownPositionReady] = React.useState(false);

  // The options handed in, plus any children loaded on expand that are not among them
  const allOptions = React.useMemo(() => {
    if (!hierarchical || loadedChildren.length === 0) return options;
    const given = new Set(options.map((opt) => opt.key));
    return [...options, ...loadedChildren.filter((opt) => !given.has(opt.key))];
  }, [hierarchical, options, loadedChildren]);

  const tree = React.useMemo(
    () => (hierarchical ? buildHierarchy(allOptions, (opt) => opt.key, (opt) => opt.parentKey) : null),
    [hierarchical, allOptions],
  );

  /**
   * Every option this Lookup has been shown, by key, for the path of a chosen
   * value. A server-side search replaces the options with each keystroke, and
   * the chosen value's ancestors go with them - a path read only from the
   * current options would shrink back to the bare name.
   */
  const knownOptionsRef = React.useRef(new Map<string, LookupOption>());
  if (hierarchical && showPath) {
    for (const opt of allOptions) knownOptionsRef.current.set(opt.key, opt);
  }

  // Find the selected option - prefer props, fallback to internal state
  const selectedOption = React.useMemo(
    () => selectedOptionProp ?? allOptions.find((opt) => opt.key === selectedKey) ?? internalSelectedOption,
    [selectedOptionProp, allOptions, selectedKey, internalSelectedOption]
  );

  // Multi-select: find all selected options - prefer props, fallback to internal state
  const selectedOptions = React.useMemo<LookupOption[]>(() => {
    if (selectedOptionsProp) return selectedOptionsProp;
    if (selectedKeysProp) {
      return allOptions.filter((opt) => selectedKeysProp.includes(opt.key));
    }
    return internalSelectedOptions;
  }, [selectedOptionsProp, selectedKeysProp, allOptions, internalSelectedOptions]);

  // Check if an option is selected (for multi-select mode)
  const isOptionSelected = React.useCallback(
    (optionKey: string) => selectedOptions.some((opt) => opt.key === optionKey),
    [selectedOptions]
  );

  // Check if max selection reached
  const isMaxSelectionReached = React.useMemo(
    () => multiSelect && maxSelection !== undefined && maxSelection > 0 && selectedOptions.length >= maxSelection,
    [multiSelect, maxSelection, selectedOptions.length]
  );

  const isSearching = Boolean(searchText) && searchText.length >= minSearchLength;

  /**
   * The visible rows of a hierarchical list, depth first.
   *
   * While searching the tree is opened to show every match and can't be
   * folded: a match tucked under a node the user once closed is a match they
   * never see. A server-side search hands back its own matches with their
   * ancestors, so then the whole of what came back is opened.
   */
  const treeRows = React.useMemo<HierarchyRow<LookupOption>[] | null>(() => {
    if (!tree) return null;
    const lowerSearch = searchText.toLowerCase();
    const matches =
      isSearching && !disableClientFilter
        ? new Set(allOptions.filter((opt) => matchesSearch(opt, lowerSearch)).map((opt) => opt.key))
        : null;
    return flattenHierarchy(tree, {
      matches,
      isExpanded: (key, depth) =>
        isSearching ? true : treeToggles.get(key) ?? expandedByDefault(defaultExpanded, depth),
      hasMore: (opt) => Boolean(opt.hasChildren) && !exhaustedKeys.has(opt.key),
    });
  }, [tree, allOptions, searchText, isSearching, disableClientFilter, treeToggles, defaultExpanded, exhaustedKeys]);

  // Filter options based on search text (skip if disableClientFilter is true)
  const filteredOptions = React.useMemo(() => {
    if (treeRows) {
      return treeRows.map((row) => row.item);
    }
    // When server-side filtering is used, skip client-side filter
    if (disableClientFilter) {
      return options;
    }
    if (!isSearching) {
      return options;
    }
    const lowerSearch = searchText.toLowerCase();
    return options.filter((opt) => matchesSearch(opt, lowerSearch));
  }, [treeRows, options, searchText, isSearching, disableClientFilter]);

  /** A parent that only opens and closes, because `selectableParents` is off. */
  const isGroupOnly = React.useCallback(
    (row: HierarchyRow<LookupOption> | undefined) => Boolean(row && !selectableParents && row.hasChildren),
    [selectableParents],
  );

  /** Open or close a node, loading its children the first time if it has more to come. */
  const setNodeExpanded = React.useCallback(
    (row: HierarchyRow<LookupOption>, expanded: boolean) => {
      if (isSearching || !row.hasChildren) return;
      setTreeToggles((prev) => new Map(prev).set(row.key, expanded));

      const hasLoadedChildren = (tree?.childrenOf.get(row.key)?.length ?? 0) > 0;
      if (!expanded || hasLoadedChildren || !onLoadChildren || !row.item.hasChildren) return;
      if (loadingKeys.has(row.key) || exhaustedKeys.has(row.key)) return;

      setLoadingKeys((prev) => new Set(prev).add(row.key));
      Promise.resolve(onLoadChildren(row.item))
        .then((children) => {
          // Returning nothing means the caller adds the children to `options`
          if (!children) return;
          setLoadedChildren((prev) => {
            const next = new Map(prev.map((opt) => [opt.key, opt]));
            for (const child of children) next.set(child.key, { ...child, parentKey: child.parentKey ?? row.key });
            return [...next.values()];
          });
          setExhaustedKeys((prev) => new Set(prev).add(row.key));
        })
        .catch(() => {
          // Closed again so a second expand retries, rather than an open node with nothing under it
          setTreeToggles((prev) => new Map(prev).set(row.key, false));
        })
        .finally(() => {
          setLoadingKeys((prev) => {
            const next = new Set(prev);
            next.delete(row.key);
            return next;
          });
        });
    },
    [isSearching, tree, onLoadChildren, loadingKeys, exhaustedKeys],
  );

  /** What a chosen value reads as: its name, or with `showPath` its ancestors too. */
  const displayTextOf = React.useCallback(
    (opt: LookupOption): string => {
      if (!hierarchical || !showPath) return opt.text;
      const known = knownOptionsRef.current;
      const parts = [opt.text];
      const seen = new Set([opt.key]);
      let parent = opt.parentKey ? known.get(opt.parentKey) : undefined;
      while (parent && !seen.has(parent.key)) {
        parts.unshift(parent.text);
        seen.add(parent.key);
        parent = parent.parentKey ? known.get(parent.parentKey) : undefined;
      }
      return parts.join(pathSeparator);
    },
    [hierarchical, showPath, pathSeparator],
  );

  const highlightedOptionId = React.useMemo(() => {
    if (!isOpen || highlightedIndex < 0 || highlightedIndex >= filteredOptions.length) {
      return undefined;
    }

    return `${lookupId}-option-${filteredOptions[highlightedIndex].key}`;
  }, [filteredOptions, highlightedIndex, isOpen, lookupId]);


  /**
   * Wrap a row or badge in its hover card when one is configured for that surface.
   * Returns the element untouched otherwise, so the card is entirely opt-in and adds
   * no wrapper to the DOM when it is off.
   */
  const withHoverCard = React.useCallback(
    (option: LookupOption, element: React.ReactElement, surface: 'list' | 'rest'): React.ReactElement => {
      if (!showHoverCard) return element;
      if (hoverCardTarget !== 'both' && hoverCardTarget !== surface) return element;

      return (
        <LookupHoverCard
          // The wrapper becomes the element returned from .map(), so the key has to
          // live here - one on the child inside is invisible to React
          key={option.key}
          option={option}
          renderHoverCard={renderHoverCard}
          columns={hoverCardColumns}
          delayMs={hoverCardDelayMs}
          actions={hoverCardActions}
        >
          {element}
        </LookupHoverCard>
      );
    },
    [showHoverCard, hoverCardTarget, renderHoverCard, hoverCardColumns, hoverCardDelayMs, hoverCardActions],
  );

  // ─── Open / close helpers ────────────────────────────────────────
  const openDropdown = React.useCallback(() => {
    if (disabled) return;
    setIsOpen(true);
  }, [disabled]);

  const closeDropdown = React.useCallback(() => {
    setIsOpen(false);
    setSearchText('');
    setHighlightedIndex(-1);
    // An edit abandoned without a new choice leaves the original selection
    setEditingSelection(false);
  }, []);

  // Handle search text change with debounce
  const handleSearchChange = React.useCallback(
    (value: string) => {
      setSearchText(value);
      setHighlightedIndex(-1);

      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      if (onSearchChange && value.length >= minSearchLength) {
        debounceRef.current = setTimeout(() => {
          onSearchChange(value);
        }, searchDebounceMs);
      }
    },
    [onSearchChange, minSearchLength, searchDebounceMs]
  );

  // Handle input change
  const handleInputChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      handleSearchChange(value);
      if (!isOpen) {
        openDropdown();
      }
    },
    [handleSearchChange, isOpen, openDropdown]
  );

  // Handle option selection
  const handleSelectOption = React.useCallback(
    (option: LookupOption) => {
      if (option.disabled) return;

      if (multiSelect) {
        // Multi-select mode: toggle selection
        const alreadySelected = isOptionSelected(option.key);
        
        let newSelections: LookupOption[];
        if (alreadySelected) {
          // Remove from selection
          newSelections = selectedOptions.filter((opt) => opt.key !== option.key);
        } else {
          // Add to selection (if not at max)
          if (isMaxSelectionReached) return;
          newSelections = [...selectedOptions, option];
        }
        
        setInternalSelectedOptions(newSelections);
        onOptionsSelect?.(newSelections);
        // Keep dropdown open in multi-select mode
        setSearchText('');
        inputRef.current?.focus();
      } else {
        // Single-select mode
        justSelectedRef.current = true;
        setInternalSelectedOption(option);
        onOptionSelect?.(option);
        setSearchText('');
        setEditingSelection(false);
        setIsOpen(false);
        setHighlightedIndex(-1);
        inputRef.current?.focus();
      }
    },
    [multiSelect, isOptionSelected, selectedOptions, isMaxSelectionReached, onOptionsSelect, onOptionSelect]
  );

  // Handle keyboard navigation
  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (disabled) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          if (!isOpen) {
            openDropdown();
          } else {
            setHighlightedIndex((prev) =>
              prev < filteredOptions.length - 1 ? prev + 1 : 0
            );
          }
          break;

        case 'ArrowUp':
          e.preventDefault();
          if (isOpen) {
            setHighlightedIndex((prev) =>
              prev > 0 ? prev - 1 : filteredOptions.length - 1
            );
          }
          break;

        case 'Enter':
          e.preventDefault();
          if (isOpen && highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
            const row = treeRows?.[highlightedIndex];
            if (row && isGroupOnly(row)) {
              setNodeExpanded(row, !row.expanded);
            } else {
              handleSelectOption(filteredOptions[highlightedIndex]);
            }
          } else if (onBrowse && !readOnly) {
            // Nothing to pick: Enter asks the host for the full list, as a native lookup
            if (!isOpen) openDropdown();
            onBrowse();
          }
          break;

        // Tree keys, once a row is highlighted - before that the caret owns them
        case 'ArrowRight': {
          const row = isOpen ? treeRows?.[highlightedIndex] : undefined;
          if (!row || !row.hasChildren) break;
          e.preventDefault();
          if (!row.expanded) {
            setNodeExpanded(row, true);
          } else if ((treeRows?.[highlightedIndex + 1]?.depth ?? -1) > row.depth) {
            setHighlightedIndex(highlightedIndex + 1);
          }
          break;
        }

        case 'ArrowLeft': {
          const row = isOpen ? treeRows?.[highlightedIndex] : undefined;
          if (!row) break;
          if (row.expanded && !isSearching) {
            e.preventDefault();
            setNodeExpanded(row, false);
            break;
          }
          const parentKey = tree?.parentOf.get(row.key);
          const parentIndex = parentKey ? treeRows!.findIndex((r) => r.key === parentKey) : -1;
          if (parentIndex >= 0) {
            e.preventDefault();
            setHighlightedIndex(parentIndex);
          }
          break;
        }

        case 'Escape':
          e.preventDefault();
          closeDropdown();
          break;

        case 'Tab':
          closeDropdown();
          break;

        case 'Backspace':
          if (
            editSelectionOnBackspace &&
            !multiSelect &&
            !readOnly &&
            selectedOption &&
            !editingSelection &&
            searchText === ''
          ) {
            // The whole value comes back to edit; the browser deleting a
            // character as well would make the first press lose one
            e.preventDefault();
            setEditingSelection(true);
            handleSearchChange(selectedOption.text);
            openDropdown();
          }
          break;
      }
    },
    [
      disabled,
      isOpen,
      highlightedIndex,
      filteredOptions,
      treeRows,
      tree,
      isSearching,
      isGroupOnly,
      setNodeExpanded,
      handleSelectOption,
      openDropdown,
      closeDropdown,
      editSelectionOnBackspace,
      multiSelect,
      readOnly,
      selectedOption,
      editingSelection,
      searchText,
      handleSearchChange,
      onBrowse,
    ]
  );

  /**
   * Whether the pointer or focus is on the field, for `restPlaceholder`.
   * Focus is tracked on the wrapper, so moving between the input and its badges
   * does not count as leaving.
   */
  const [isHovered, setIsHovered] = React.useState(false);
  const [hasFocusWithin, setHasFocusWithin] = React.useState(false);
  const handleWrapperBlur = React.useCallback((e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHasFocusWithin(false);
  }, []);
  const isIdle = disabled || readOnly || (!isHovered && !hasFocusWithin);
  const shownPlaceholder = restPlaceholder !== undefined && isIdle ? restPlaceholder : placeholder;

  // Handle input focus — open the dropdown
  const handleFocus = React.useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      if (!disabled) {
        // Don't reopen if we just selected an option
        if (justSelectedRef.current) {
          justSelectedRef.current = false;
          return;
        }
        openDropdown();
      }
      // Forward to consumer's onFocus if provided
      inputProps.onFocus?.(e);
    },
    [disabled, openDropdown, inputProps.onFocus]
  );

  // Handle click on the wrapper — also opens (in case focus doesn't fire
  // because the input is already focused, e.g. clicking the chevron area)
  const handleWrapperClick = React.useCallback(() => {
    if (!disabled && !readOnly && !isOpen) {
      openDropdown();
      inputRef.current?.focus();
    }
  }, [disabled, readOnly, isOpen, openDropdown]);

  // Cleanup debounce on unmount
  React.useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  // Scroll highlighted option into view
  React.useEffect(() => {
    if (highlightedIndex >= 0 && dropdownRef.current) {
      const option = dropdownRef.current.querySelector(
        `[data-index="${highlightedIndex}"]`
      );
      option?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex]);

  // ─── Position the dropdown below the input ─────────────────────
  React.useEffect(() => {
    if (!isOpen) {
      // Reset position ready state when dropdown closes
      setDropdownPositionReady(false);
      return;
    }

    const updatePosition = () => {
      const rect = inputWrapperRef.current?.getBoundingClientRect();
      if (!rect) return;

      const ownerWin = inputWrapperRef.current?.ownerDocument?.defaultView ?? window;

      /**
       * Which way the list opens.
       *
       * Below the field is the natural place, and where it stays whenever
       * there is room. Near the foot of the viewport — the last row of a
       * grid, a field low in a dialog — there is not, and a list that opens
       * downward anyway runs off the bottom of the screen with its options
       * unreachable. So it flips above the field, and either way it is told
       * how much room it actually has rather than assuming.
       */
      // A native lookup's flyout sits 1px off its field
      const GAP = 1;
      // Keeps the list clear of the very edge of the window.
      const MARGIN = 8;
      const spaceBelow = ownerWin.innerHeight - rect.bottom - GAP - MARGIN;
      const spaceAbove = rect.top - GAP - MARGIN;
      // Only give up on opening downward when above is genuinely roomier;
      // a flip that gains nothing just moves the problem.
      const openUp = spaceBelow < 200 && spaceAbove > spaceBelow;
      const available = Math.max(openUp ? spaceAbove : spaceBelow, 120);

      /**
       * The field's own viewport rect, used as-is.
       *
       * That is the whole calculation: the portal is `position: fixed`, so it
       * is measured from the same viewport `getBoundingClientRect` reports in.
       * No scroll offsets, no container origin, no frame translation — every
       * one of those was compensating for a list positioned somewhere other
       * than the field it belongs to.
       */
      const top = openUp
        ? rect.top - GAP - Math.min(dropdownHeightRef.current, available)
        : rect.bottom + GAP;
      const left = rect.left;
      const width = matchInputWidth ? rect.width : 0;

      // Unmoved means unchanged: this runs every frame while the list is open,
      // and handing back a new object each time would re-render it sixty times
      // a second for a field sitting perfectly still.
      setDropdownPosition((prev) =>
        prev.top === top &&
        prev.left === left &&
        prev.width === width &&
        prev.maxHeight === available
          ? prev
          : { top, left, width, maxHeight: available },
      );
      // Mark position as ready after first calculation
      setDropdownPositionReady(true);
    };

    updatePosition();

    /**
     * Follow the field for as long as the list is open.
     *
     * Measuring once is measuring too early. The field is routinely still on
     * its way somewhere when the list opens — a dialog playing its entrance
     * animation is the ordinary case, since opening one focuses the first field
     * and that opens this — and a single reading leaves the list where the
     * field *was*. That is why it used to snap into place the moment anything
     * was scrolled: the scroll handler took a second reading.
     *
     * Re-reading each frame makes it self-correcting, and subsumes the window
     * listeners and the resize observer this used to need — scrolling, resizing
     * and animating are all just the field having moved. A rect read per frame
     * is cheap, and `updatePosition` returns the same state object when nothing
     * has changed, so a stationary field causes no renders at all.
     *
     * The height is captured on the way past: a list that opens upward is
     * placed by its bottom edge, so it cannot be positioned until it has
     * rendered and can be measured.
     */
    let frame = requestAnimationFrame(function track() {
      const height = dropdownRef.current?.offsetHeight ?? 0;
      if (height > 0) dropdownHeightRef.current = height;
      updatePosition();
      frame = requestAnimationFrame(track);
    });

    return () => cancelAnimationFrame(frame);
  }, [isOpen, matchInputWidth]);

  // ─── Close when clicking outside ───────────────────────────────
  React.useEffect(() => {
    if (!isOpen) return;

    const handlePointerDownOutside = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      const insideInput = inputWrapperRef.current?.contains(target);
      const insideDropdown = dropdownRef.current?.contains(target);
      if (!insideInput && !insideDropdown) {
        closeDropdown();
      }
    };

    // Use ownerDocument instead of the global `document`.
    // In cross-document scenarios (e.g., D365 iframes where React renders
    // into the top window's document), the global `document` refers to the
    // iframe's document, but mousedown events fire on the top document
    // where the actual DOM elements live. Using ownerDocument ensures the
    // listener is on the correct document.
    //
    // Uses capture phase (true) so that stopPropagation() calls by host
    // applications (e.g., Dynamics 365) cannot prevent the handler from firing.
    const ownerDoc = inputWrapperRef.current?.ownerDocument ?? document;
    ownerDoc.addEventListener('mousedown', handlePointerDownOutside, true);

    return () => {
      ownerDoc.removeEventListener('mousedown', handlePointerDownOutside, true);
    };
  }, [isOpen, closeDropdown]);

  const showDropdown = isOpen && !disabled && !readOnly;

  // Determine which items to show as badges (both single and multi-select)
  // When maxSelection is set, show only up to maxSelection badges and indicate overflow
  const visibleBadgeCount = maxSelection && maxSelection > 0 ? Math.min(maxSelection, 3) : undefined;
  const allBadgeItems: LookupOption[] = multiSelect
    ? selectedOptions
    : selectedOption && !editingSelection
    ? [selectedOption]
    : [];
  const badgeItems = visibleBadgeCount !== undefined && allBadgeItems.length > visibleBadgeCount
    ? allBadgeItems.slice(0, visibleBadgeCount)
    : allBadgeItems;
  const overflowCount = allBadgeItems.length - badgeItems.length;

  // Should we show the input field? In single-select at-rest, we might hide the text input
  // In multi-select or when searching, always show. Read-only never shows one:
  // a caret in a field that cannot take a value is an invitation to type into it.
  const showTextInput = !readOnly && (multiSelect || isOpen || !selectedOption);
  const isSingleSelectAtRest = !multiSelect && !showTextInput;
  const canAutoNavigateRecord = React.useCallback(
    (option: LookupOption) => Boolean(option.entityName && (option.recordId ?? option.key)),
    [],
  );
  const handleRecordActivate = React.useCallback(
    (option: LookupOption) => {
      if (onRecordClick) {
        onRecordClick(option);
        return;
      }
      const entityName = option.entityName;
      const recordId = option.recordId ?? option.key;
      if (!entityName || !recordId || typeof window === 'undefined') return;
      openDynamicsRecord(entityName, recordId, openRecordTarget);
    },
    [onRecordClick, openRecordTarget],
  );
  /**
   * Props that make a selected value open its record: on click or double-click (`openRecordOn`),
   * and on Enter when focused. With double-click a single click is swallowed, so the first click
   * of the pair does not open the dropdown and replace the value with the search box.
   */
  const recordLinkProps = (option: LookupOption): React.HTMLAttributes<HTMLSpanElement> => {
    if (openRecordOn === 'none' || !(onRecordClick || canAutoNavigateRecord(option))) return {};
    const open = (event: React.SyntheticEvent) => {
      event.preventDefault();
      event.stopPropagation();
      handleRecordActivate(option);
    };
    return {
      role: 'link',
      tabIndex: 0,
      onClick: openRecordOn === 'click' ? open : (event) => event.stopPropagation(),
      onDoubleClick: openRecordOn === 'doubleClick' ? open : undefined,
      onKeyDown: (event) => {
        if (event.key === 'Enter' || event.key === ' ') open(event);
      },
    };
  };
  const hasRestHoverCard = React.useCallback(
    (option: LookupOption) => {
      if (!showHoverCard) return false;
      if (hoverCardTarget !== 'both' && hoverCardTarget !== 'rest') return false;
      if (renderHoverCard) return true;

      const recordId = option.recordId ?? option.key;
      return Boolean(option.entityName && recordId);
    },
    [showHoverCard, hoverCardTarget, renderHoverCard],
  );

  // Helper to remove a badge (works for both single and multi)
  const handleBadgeDismiss = React.useCallback(
    (optionKey: string, e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (multiSelect) {
        const newSelections = selectedOptions.filter((opt) => opt.key !== optionKey);
        setInternalSelectedOptions(newSelections);
        onOptionsSelect?.(newSelections);
      } else {
        setInternalSelectedOption(null);
        onOptionSelect?.(null);
      }
      inputRef.current?.focus();
    },
    [multiSelect, selectedOptions, onOptionsSelect, onOptionSelect]
  );

  const isFilled = appearance === 'filled-darker' || appearance === 'filled-lighter';

  return (
    <div className={mergeClasses(styles.root, inline && styles.inline, className)}>
      <div
        className={mergeClasses(
          lookupClassNames.field,
          styles.tagInputWrapper,
          isFilled ? styles.tagInputWrapperFilled : undefined,
          size === 'small' ? styles.tagInputWrapperSmall : undefined,
          disabled ? styles.tagInputWrapperDisabled : undefined,
          // A locked field on a Dynamics form keeps its fill: only the means to change it go
          (disabled || readOnly) && isFilled ? styles.tagInputWrapperFilledLocked : undefined
        )}
        ref={inputWrapperRef}
        onClick={handleWrapperClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setHasFocusWithin(true)}
        onBlur={handleWrapperBlur}
      >
        {/* Badges area - contains selected items as badges */}
        <div className={mergeClasses(styles.tagInputBadgesArea, size === 'small' && styles.tagInputBadgesAreaSmall)}>
          {badgeItems.map((opt) => withHoverCard(
            opt,
            <span
              key={opt.key}
              className={mergeClasses(
                styles.inlineBadge,
                isSingleSelectAtRest && styles.inlineBadgeSingle,
              )}
            >
              {/* Entity icon/image */}
              {(entityImage || entityIcon || opt.icon) && (
                <span className={styles.inlineBadgeIcon}>
                  {entityImage ? (
                    <img
                      src={entityImage}
                      alt=""
                      style={{ width: '16px', height: '16px', borderRadius: '2px', objectFit: 'cover' }}
                    />
                  ) : (
                    entityIcon ?? opt.icon
                  )}
                </span>
              )}
              {hasRestHoverCard(opt) ? (
                <span
                  className={mergeClasses(
                    styles.inlineBadgeText,
                    recordLinkAppearance === false && styles.inlineBadgeTextPlain,
                  )}
                  // Clicking a resolved record opens it, the way a Dynamics lookup does.
                  // Without a handler the click falls through to the wrapper and opens
                  // the dropdown, so the link styling is never a dead end.
                  {...recordLinkProps(opt)}
                >
                  {displayTextOf(opt)}
                </span>
              ) : (
                <Tooltip content={displayTextOf(opt)} relationship="label" withArrow>
                  <span
                    className={mergeClasses(
                      styles.inlineBadgeText,
                      recordLinkAppearance === false && styles.inlineBadgeTextPlain,
                    )}
                    // Clicking a resolved record opens it, the way a Dynamics lookup does.
                    // Without a handler the click falls through to the wrapper and opens
                    // the dropdown, so the link styling is never a dead end.
                    {...recordLinkProps(opt)}
                  >
                    {displayTextOf(opt)}
                  </span>
                </Tooltip>
              )}
              {/* Read-only loses the dismiss too: removing the value is changing it */}
              {!disabled && !readOnly && clearable && (
                <button
                  type="button"
                  className={styles.inlineBadgeDismiss}
                  onClick={(e) => handleBadgeDismiss(opt.key, e)}
                  aria-label={`Remove ${opt.text}`}
                >
                  <DismissRegular fontSize={10} />
                </button>
              )}
            </span>,
            'rest',
          ))}

          {/* Overflow indicator when maxSelection limits visible badges */}
          {overflowCount > 0 && (
            <span className={styles.overflowBadge} title={`${overflowCount} more selected`}>
              +{overflowCount}
            </span>
          )}

          {/* A read-only field with no value shows the resting text, as a native locked field */}
          {readOnly && badgeItems.length === 0 && restPlaceholder !== undefined && (
            <span className={styles.restText}>{restPlaceholder}</span>
          )}

          {/* Text input for searching */}
          {(showTextInput || (badgeItems.length === 0 && !readOnly)) && (
            <input
              id={lookupId}
              ref={inputRef}
              type="text"
              className={styles.tagInputField}
              value={searchText}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onFocus={handleFocus}
              placeholder={badgeItems.length > 0 ? '' : shownPlaceholder}
              disabled={disabled}
              aria-expanded={isOpen}
              aria-haspopup={hierarchical ? 'tree' : 'listbox'}
              aria-controls={isOpen ? `${lookupId}-listbox` : undefined}
              aria-autocomplete="list"
              aria-activedescendant={highlightedOptionId}
              aria-label={ariaLabelledBy ? undefined : ariaLabel ?? placeholder ?? 'Lookup'}
            />
          )}
        </div>

        {/* Icons on the right. Suppressed when read-only: a search glyph beside a
            value nobody can change reads as a control that is simply broken. */}
        {!readOnly && !disabled && (loading || searchIcon === 'always' || isOpen || badgeItems.length === 0) && (
          <span className={mergeClasses(styles.tagInputIcons, size === 'small' && styles.tagInputIconsSmall)}>
            {loading ? (
              <Spinner size="tiny" />
            ) : (
              <span className={styles.chevronIcon}>
                <SearchRegular />
              </span>
            )}
          </span>
        )}
      </div>

      {showDropdown && (
        <Portal mountNode={mountNode}>
          <div
            className={styles.dropdownPortal}
            style={{
              top: dropdownPosition.top,
              left: dropdownPosition.left,
              // Hide until position is calculated to prevent flash at 0,0
              visibility: dropdownPositionReady ? 'visible' : 'hidden',
              // Whatever room the chosen side actually had. Without it the list
              // keeps its own height and simply overflows the window.
              maxHeight: dropdownPosition.maxHeight || undefined,
              ...(matchInputWidth && dropdownPosition.width > 0
                ? { width: dropdownPosition.width }
                : { minWidth: 220 }),
            }}
          >
            <div
              id={`${lookupId}-listbox`}
              className={styles.dropdownContent}
              ref={dropdownRef}
              role={hierarchical ? 'tree' : 'listbox'}
              aria-labelledby={lookupId}
            >
              {/* A native lookup heads its results only: "No records found." stands alone */}
              {header && (loading || filteredOptions.length > 0) && (
                <div className={styles.headerWrapper}>
                  <div className={styles.header}>{header}</div>
                </div>
              )}
              {loading ? (
                <div className={styles.loadingContainer}>
                  <Spinner size="small" label="Loading..." />
                </div>
              ) : filteredOptions.length === 0 ? (
                <div className={styles.noResults}>{noResultsMessage}</div>
              ) : (
                <div className={styles.optionsContainer}>
                  <div className={mergeClasses(styles.optionsList, !header && styles.optionsListNoHeader)}>
                    {filteredOptions.map((option, index) => {
                      const isExpanded = expandedKeys.has(option.key);
                      const hasDetails = option.details && option.details.length > 0;
                      const isSelected = multiSelect
                        ? isOptionSelected(option.key)
                        : option.key === selectedOption?.key;
                      // In multiSelect mode, disable option if max reached and not already selected
                      const isDisabledByMax = multiSelect && isMaxSelectionReached && !isSelected;
                      const row = treeRows?.[index];
                      const groupOnly = isGroupOnly(row);
                      const isLoadingChildren = Boolean(row && loadingKeys.has(row.key));

                      const handleToggleClick = (e: React.MouseEvent) => {
                        e.stopPropagation();
                        if (row) setNodeExpanded(row, !row.expanded);
                      };

                      const handleExpandClick = (e: React.MouseEvent) => {
                        e.stopPropagation();
                        setExpandedKeys((prev) => {
                          const next = new Set(prev);
                          if (next.has(option.key)) {
                            next.delete(option.key);
                          } else {
                            next.add(option.key);
                          }
                          return next;
                        });
                      };

                      return withHoverCard(
                        option,
                        <div
                          key={option.key}
                          id={`${lookupId}-option-${option.key}`}
                          role={row ? 'treeitem' : 'option'}
                          data-index={index}
                          aria-selected={groupOnly ? undefined : isSelected}
                          aria-disabled={option.disabled || isDisabledByMax || undefined}
                          aria-level={row ? row.depth + 1 : undefined}
                          aria-expanded={row?.hasChildren ? row.expanded : undefined}
                          aria-busy={isLoadingChildren || undefined}
                          className={mergeClasses(
                            styles.option,
                            !!option.icon && styles.optionWithIcon,
                            index === highlightedIndex && styles.optionHighlighted,
                            isSelected && styles.optionSelected,
                            (option.disabled || isDisabledByMax) && styles.optionDisabled
                          )}
                          onClick={() => (groupOnly && row ? setNodeExpanded(row, !row.expanded) : handleSelectOption(option))}
                          onMouseEnter={() => setHighlightedIndex(index)}
                        >
                          {/* Tree indent and chevron. A leaf keeps the chevron's room, so names at one level line up */}
                          {row && (
                            <span
                              className={mergeClasses(
                                styles.treeToggle,
                                !!option.secondaryText && styles.treeToggleWithSecondary,
                                row.expanded && styles.treeToggleExpanded,
                                isSearching && styles.treeToggleFixed
                              )}
                              style={{ marginLeft: row.depth * TREE_INDENT }}
                              onClick={row.hasChildren ? handleToggleClick : undefined}
                              aria-hidden
                            >
                              {isLoadingChildren ? (
                                <Spinner size="extra-tiny" />
                              ) : (
                                row.hasChildren && <ChevronRightRegular />
                              )}
                            </span>
                          )}
                          {/* Show checkbox in multiSelect mode */}
                          {multiSelect && !groupOnly && (
                            <span className={mergeClasses(
                              styles.optionCheckbox,
                              !!option.secondaryText && styles.optionCheckboxWithSecondary
                            )}>
                              <Checkbox
                                checked={isSelected}
                                disabled={option.disabled || isDisabledByMax}
                                onChange={() => {/* handled by parent onClick */}}
                                tabIndex={-1}
                              />
                            </span>
                          )}
                          {option.icon && (
                            <span className={mergeClasses(
                              styles.optionIcon,
                              !!option.secondaryText && styles.optionIconWithSecondary
                            )}>{option.icon}</span>
                          )}
                          <span className={styles.optionContent}>
                            <span className={mergeClasses(
                              styles.optionText,
                              row?.isContext && styles.optionTextContext,
                              groupOnly && styles.optionTextGroup
                            )}>{highlightMatch ? highlightText(option.text, searchText, styles.optionMatch) : option.text}</span>
                            {option.secondaryText && (
                              <span className={styles.optionSecondaryText}>
                                {highlightMatch ? highlightText(option.secondaryText, searchText, styles.optionMatch) : option.secondaryText}
                              </span>
                            )}
                            {isExpanded && hasDetails && (
                              <div className={styles.optionDetails}>
                                {option.details!.map((detail, detailIndex) => (
                                  <div key={detailIndex} className={styles.optionDetailRow}>
                                    {detail.label && (
                                      <span className={styles.optionDetailLabel}>
                                        {detail.label}:
                                      </span>
                                    )}
                                    <span className={styles.optionDetailValue}>
                                      {detail.value}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </span>
                          {hasDetails && (
                            <span
                              role="button"
                              tabIndex={-1}
                              className={mergeClasses(
                                styles.optionExpandButton,
                                !!option.secondaryText && styles.optionExpandButtonWithSecondary,
                                isExpanded && styles.optionExpandButtonExpanded
                              )}
                              onClick={handleExpandClick}
                              aria-label={isExpanded ? 'Collapse details' : 'Expand details'}
                            >
                              <ChevronDownRegular />
                            </span>
                          )}
                        </div>,
                        'list',
                      );
                    })}
                  </div>
                </div>
              )}
              {footer && (
                <div className={styles.footerWrapper}>
                  <div className={styles.footer}>{footer}</div>
                </div>
              )}
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
};

Lookup.displayName = 'Lookup';
