# Changelog

> Version format: `YYYY.M.DD` (e.g., `2026.8.30` = August 30, 2026)

## Unreleased

## 2026.12.25

**Opening the selected record**

- ✨ `openRecordOn`: what opens a Lookup's selected record from its value: `'doubleClick'` (default),
  `'click'`, or `'none'`. Enter on the focused value opens it too. With `'doubleClick'` a single click on
  the value does nothing, so the first click no longer opens the dropdown.
- ✨ `openRecordTarget`: where the built-in navigation opens it: `'sameWindow'` (default), `'dialog'`
  (`Xrm.Navigation.navigateTo` as a modal) or `'newTab'`. `Xrm` is also found on the parent window, for a
  control in a web resource frame.
- ⚠️ A Lookup's selected record used to open on a single click; it now opens on a double-click. Pass
  `openRecordOn="click"` for the old behaviour. DataGrid lookup cells and OwnerLookup keep a single click.

## 2026.12.24

**Lookup measured against the native Dynamics lookup**

- 🎨 Filled field: no border, text 12px in, the search button in a 32px square flush right, and the search
  icon in `colorNeutralForeground3`. Hovering a filled field no longer draws a border.
- 🎨 Focus draws Fluent's underline (a 2px `colorCompoundBrandStroke` bar that grows from the middle)
  instead of thickening the bottom border, so the text no longer moves a pixel on focus.
- 🎨 Selected record: a 24px badge with body-size text in `colorBrandForegroundLink`, underlined at rest;
  the icon has 6px before it and 4px after; the remove button is 22 by 24 with a 10px glyph.
- 🎨 Dropdown: 1px below the field, `shadow16` and no border; the header is a 32px
  `colorNeutralBackground2` bar; rows run with no gap, 48px with a secondary line, with a 4px radius and a
  32px icon column; secondary text is `colorNeutralForeground3`; the footer has `8px 10px` padding,
  12px text and a `colorNeutralStroke1` divider.
- 🎨 Rows hover and highlight in `colorNeutralBackground1Selected`; keyboard focus is a 2px
  `colorStrokeFocus2` ring just inside the row, on `:focus-visible` only. The details chevron is a 30px
  square centred on the row, `colorBrandForeground1` on hover.
- 🎨 The focus underline takes 200ms with `ease` both ways, as the native field.
- 🎨 "No records found." is a 48px line (8px padding, 32px line height) and has no header above it.
- 🎨 A disabled or read-only filled field keeps its fill and loses only the search and remove buttons.
- ✨ `restPlaceholder`: text shown while the field is empty and idle (not hovered or focused, or not
  editable), as the native `---`; `placeholder` shows on hover and focus. An empty read-only field
  shows it too.
- ✨ `onBrowse`: called when Enter is pressed with no result highlighted, so a host can list nothing until
  the user types or asks to browse, as the native lookup.
- Size `small` keeps its earlier, tighter spacing.

## 2026.12.23

**Lookup looks like the native Dynamics dropdown**

- 🎨 The typed text is **bold** in each name and string `secondaryText`, as in Dynamics. Names are now
  regular weight, not semibold. `highlightMatch={false}` turns the bolding off.
- 🎨 The empty message is left-aligned body text, and the default is now `No records found.`
  (was `No results found`).
- 🎨 The `header` is a plain grey bar (the hatched pattern is gone), and the `footer` divider runs the
  full width, with body-size text. Docs and skill: a single-table lookup has no header; the footer
  holds **+ New** and **Advanced**.

**Packaging: unused components are dropped from consumers' bundles**

- 📦 `"sideEffects": false`, and the ESM build is one file per component with shared chunks (was one
  file). A bundler now keeps only the components an app imports: an app that uses Lookup and
  QueryBuilder dropped about 310 KB (minified). CommonJS is unchanged: one file per entry.

**DataGrid groups** (enhancements F1–F6, so DataGrid can replace an app's own two-level Task → Group grid)

- ✨ **`getGroupSortValue(ctx)`** orders the bands at every level by a value per band (a stored
  task number at depth 0, the group name at depth 1), whatever the rows are sorted by. Numbers
  compare as numbers, text through the collator, null last. It takes precedence over a sort on the
  grouping column.
- ✨ **Drag group banners.** `reorderableGroups` (`true`, or per depth) puts a grip on each banner.
  The drop goes to `onGroupReorder` with `fromIndex`/`toIndex`, the neighbouring bands' values
  (`before`/`after`, for a midpoint sort number) and, when an inner band is dropped into another
  outer band, `toParentPath`. Dropping on a banner one level up moves into it, including a collapsed
  or empty one. The grid reorders nothing itself.
- ✨ **`extraGroups`** shows outermost bands that no row holds yet, such as a task just added. They
  are placed by `getGroupSortValue` (otherwise last), take row drops, are hidden while filtering,
  get no subtotal, and are flagged `ctx.empty` in the group hooks.
- ✨ **Total labels.** Subtotal rows are now labelled `{group} ({count})` by default, spanning the
  leading columns up to the first subtotalled one; `renderSubtotalLabel(ctx)` replaces the label
  (return null for none). `renderFooterLabel` does the same for the footer, which stays unlabelled
  by default.
- ✨ **`footerScope: 'all'`** totals every row whatever the filters, for a footer that is the
  document's total. The default, `filtered`, is unchanged.
- ✨ **`isRowReadOnly(row, rowId)`** locks a whole row: its editors, Tab, the fill handle and
  `cellContextMenu`'s `readOnly`. The row still takes clicks and right-clicks, so a deleted row can
  be restored from its menu.
- ✨ **`getGroupStyle(ctx)`** colours a group banner (`background`, `accent`, `color`, `opacity`),
  by level or per group, e.g. task banners in one colour and the groups inside them in another.
- A group checkbox keeps selecting every row in its band, collapsed or not (decided, F12).

**DataGrid fixes**

- 🐛 A row now moves to its new group, and re-sorts and re-filters, as soon as `getCellValue`
  changes, not only when `data` does. TanStack caches each cell's value on the row, so a value
  layered on by `getCellValue` (an unsaved edit, or a group the row was just moved to) stayed on
  the old value until the next data change. The grid now rebuilds its rows whenever
  `getCellValue` changes, so keep it stable (`useCallback`) between renders.
- 🐛 Tabbing out of a cell that recalculates the next one (GP % → Sell) no longer leaves the next
  cell on its old value, nor writes that old value back when the cell is left untouched. A focused
  text or number cell now follows its value until something is typed, commits only if something
  was, and keeps its value selected when reached by keyboard.
- 🐛 The fill handle sits on the corner of the active cell's outline. It was 1px above it, inside the
  cell's bottom gridline.

## 2026.11.12

**DataGrid fill handle**

- ✨ **Double-click the fill handle to fill all rows below.** Copies the active cell's value into
  every row below it, overwriting what is there, as the drag does. Only the rows shown are filled,
  so a filter limits it. Nothing happens from an empty cell, so a stray double-click cannot clear
  a column. Unlike Excel it does not stop at the next value: a checkbox or choice column is never
  empty, so that rule would fill nothing in the columns most often set in bulk.
- ✨ **Dragging the fill handle scrolls the grid.** Holding the pointer near the top or bottom edge,
  or past it, scrolls the grid, faster the further past the edge, so a fill can reach rows that
  were off screen when the drag began. A pointer outside the grid extends the fill to the edge row.

**DataGrid lookups**

- ✨ **`lookupMinSearch`** on a lookup column sets how many characters are typed before
  `searchLookup` runs (default 2). `0` lists options as soon as the dropdown opens, for a short list
  the row already narrows; the search runs only while that cell's dropdown is open.

## 2026.11.4

**Hierarchies**

- ✨ **Hierarchical Lookup.** `hierarchical` shows options as a tree from each option's
  `parentKey`; the level is worked out, not passed. Search keeps each match with its ancestors,
  dimmed. `defaultExpanded`, `onLoadChildren` (with `hasChildren`) for trees loaded on demand,
  `selectableParents`, `showPath` / `pathSeparator`. ← / → open and close nodes; the popup is an
  ARIA tree.
- ✨ **`useHierarchyLookup(table)`** wires a Lookup to a Dataverse table's own hierarchy (account →
  parent account, business unit, custom tables), reading the parent column from metadata. Built on
  the new `getHierarchyRelationship`, `getHierarchyChildren` and `searchHierarchy`.
- ✨ **Hierarchical OptionSetField**: `hierarchical`, `parentValue`, `getParentValue` for options
  loaded from metadata, `selectableParents`, `showPath`.

**Fields inside a cell**

- ✨ **`inline`** on `Lookup`, `OptionSetField` and `DateTimeField` draws the value with no field
  box in any state, for a host that draws its own focus ring - a grid cell, a list row.
- 💄 **DataGrid editors no longer draw a box inside the cell.** Lookup, choice and date editors use
  `inline`; number and text inputs drop their own fill; the active cell itself turns white inside
  its ring, as in a Dynamics editable grid. A date cell's clear and calendar buttons show on hover
  and focus only. Unit affixes (`$`, `%`) are plain text, not grey chips.
- ✨ **DataGrid lookup header and footer.** `lookupHeader` / `lookupFooter` on a lookup column, each a
  node or a function of the cell and the search in progress (`DataGridLookupSearch`).
- 🐛 Checkboxes sit centred in their cell.
- 🐛 Numbers edit at the decimal places they display, and opening a cell without typing writes
  nothing back. `percent` defaults to 2 places, like money and decimal, and does not repeat its
  `%` when the column has a `suffix`. A value too wide for its column ends in an ellipsis rather
  than losing its last digits.

**Fixes**

- 🐛 **DateTimeField: clearing works.** Clicking × left the field "focused" for good, so the old
  date stayed on screen and was written back the next time the field lost focus.
- 🐛 **DateTimeField: the popup stays on screen** near the right or bottom edge of the page.
- 🐛 **QueryBuilder uses the shared Web API client**, so `setWebApiBaseUrl` / `setWebApiFetch`
  apply to it. It keeps an imported query's `top` and `no-lock` through edits, and no longer offers
  attributes hidden from Advanced Find.
- 🐛 **EntityGrid** shows lookup columns named by logical name (`primarycontactid`), requesting them
  as `_primarycontactid_value`.
- 🐛 **SystemUserPersona** given only a `userId` loads straight away instead of reading "Unnamed
  user", and users are cached by id, so a column of personas requests each person once
  (`clearSystemUserCache` is exported). With neither `userId` nor `user` it renders nothing.
- 🐛 **RecordHoverCard** shows lookup and choice columns by name and label (it now asks for formatted
  values), and no longer retries in a loop after a failure while open.
- 🐛 A `readOnly` Lookup no longer offers to clear its value.
- 🐛 **ParentPortal** inherits the app's theme instead of forcing light, removes its container from
  the host page when the last portal unmounts, and drops mirrored styles the app has removed.
- 🐛 FluentShell's debug report describes the frame the shell measured.

**Tooling and docs**

- 🔧 The repo builds and publishes with **pnpm**.
- 📝 An **agent skill** ships in `skills/fluentui-extended/` - which component to use, how to keep the
  native Dynamics look, Dataverse rules, and a reference for every component.
- 📝 The README fits npm's 64 KB limit: the QueryBuilder guide and the Lookup examples moved to
  `docs/`.
- ✅ Tests for every component.

## 2026.11.3

DataGrid work driven by a 38,000-row price list.

**Filtering**

- ✨ **Filter by panel.** The column menu's Filter by now opens a panel under the column, as
  Dynamics' own grid does: an operator suited to the column type (Equals, Contains, Begins with,
  Greater than, On or after, Contains data, …), a value, and Apply / Clear. A filtered column shows
  a solid filter icon beside its label, and its menu gains **Clear filter**. `matchesFilter`,
  `filterOperatorsFor`, `FILTER_OPERATOR_LABELS` and the `DataGridFilterValue` type are exported.
- 🐛 **Lookups filter, search and sort on their name.** A lookup stores its record's id, so typing
  part of a name in the filter row or the toolbar search found nothing, and sorting ordered by
  guid. All three now use the text the cell shows (via `getLookupValue`).
- ✨ **The filter row applies once typing pauses** (200 ms, or Enter), instead of re-filtering the
  whole grid on every keystroke, and is drawn as Fluent filled fields.

**Appearance** — closer to Fluent's DataGrid. These change the defaults for every grid.

- 💄 The header and group rows are as tall as the data rows at each density.
- 💄 The header sits on the row surface with a bottom border, instead of a grey fill.
- 💄 No vertical column lines; cells have 8px padding either side.
- 💄 `striped` now defaults to **`false`**. Pass `striped` to keep alternate row shading.
- 💄 Selected rows use the neutral selected fill instead of a brand tint and left bar.
- 💄 Lookup cells show just their value at rest; the field's fill and border come back on hover
  and focus, as choice cells already did. Lookup gains `lookupClassNames.field` for hosts that
  restyle it.
- 🐛 The fill handle sits inside the active cell's corner, so a faded row below can no longer clip it.
- 🐛 The column-width editor in the column menu is no longer cut off.

**Performance on large grids**

- ⚡ Scrolling no longer re-measures every row: the virtualiser's `estimateSize` and `getItemKey`
  keep their identity between renders.
- ⚡ Text columns sort with a shared `Intl.Collator` instead of TanStack's regex-based
  `alphanumeric` comparer; number and boolean columns sort with `basic`.
- ⚡ Number formatting reuses one `Intl.NumberFormat` per precision.
- ⚡ Group banners compute their leaf rows once per data change, not on every render, and skip the
  selection count when nothing is selected.
- ⚡ Row drag-and-drop bookkeeping is skipped when rows cannot be reordered.
- ⚡ Select-all compares counts before checking each row.

## 2026.10.28

- 🐛 **DateTimeField reads typed dates in the user's day/month order.** With `allowFreeType`,
  numeric dates were always read month first, so in en-AU or en-GB "6/8/2026" became June 8, and
  a date the field displayed itself (via `toLocaleDateString`) swapped day and month when the field
  lost focus. The order now comes from `displayFormat` when set, otherwise from the user's locale.
  `.` and `-` work as separators too ("06.08.26").
- 🐛 **Dates that don't exist are refused** ("31/02/2026" used to roll over to 3 March); the field
  reverts to its value, as for any text it can't read.
- ✨ **`isDayFirst(displayFormat?, locale?)`** is exported, and `parseFreeFormDateTime` takes an
  optional `dayFirst` argument.

## 2026.10.27

- ✨ **QueryBuilder `title`** — the heading is no longer fixed. "Query Builder: {entityDisplayName}"
  is now only the default: pass any text or element to replace it, or `false` to leave it out when
  the builder sits in a panel or dialog that already has its own heading.

## 2026.10.17

- 🐛 **AddressLookup finds addresses typed with a unit or level.** Google Autocomplete rarely
  matches "Level 5/135 Coronation Dr", so a leading unit ("Level 5/", "Unit 3B,", "Suite 2",
  "5/135") is taken off before the search and put back on the chosen address.
- ✨ **`unitPlacement`** (`'building'` | `'street'`, default `'building'`) — where that unit goes:
  the building column, or the street line as "Level 5/135 Coronation Drive".
- 🐛 **"Use as typed" is always offered, and first.** It only appeared when Google found nothing,
  so a list of near misses hid it; below five suggestions it also scrolled out of sight.
- 🐛 **The map card shows a typed address as typed.** An address with no place id or coordinates
  is no longer geocoded — "125 John Street" landed in Toronto, or failed with `ZERO_RESULTS`. The
  card shows the stored address with no map, and falls back to it whenever a lookup fails.
- ✨ **Lookup `editSelectionOnBackspace`** — Backspace in the empty search box hands a single
  selected value back as text to edit. Closing the list without a new choice restores it.
  AddressLookup turns it on.

- 🐛 **DataGrid: keys typed in the filter row no longer move the active cell.** The key handler ran
  for anything inside the scroll container, so an arrow, Enter or Tab pressed while filtering
  jumped the selection into the body and took the focus with it.
- 🐛 **A collapsed group no longer changes the footer totals or the row count**, and **select-all no
  longer skips the rows inside one.** All three read the rendered list, which holds only what is on
  screen; they now read the filtered rows. Shift-ranges and the fill handle still work down the
  screen, where visual order is the point.
- 🐛 **Arrow keys work as soon as the grid has focus.** The active cell was only set on mousedown,
  so a grid reached by Tab ignored the keyboard until it was clicked.
- ✨ **`groupSubtotalLevels`** (`'all'` | `'innermost'`, default `'all'`) — a nested grid put a
  subtotal under every level, repeating the same figures at each depth. `'innermost'` puts one only
  under the bands that hold rows.
- ✨ **`isSameCellValue`** — the test for whether an edit actually changes a cell. `null`,
  `undefined` and `''` all mean blank, so clearing an empty cell is not a change while clearing a
  filled one is. Consumers were reaching for `Object.is`, which stages a phantom edit, or for
  `String(a) === String(b)`, which throws a clear away and leaves a clear button that does nothing.
- 🐛 **A choice badge lines up with the text beside it in a grid.** `OptionSetField` positions its
  badge overlay at a form field's input padding; that offset is now the `--fue-optionset-badge-inset`
  variable, and DataGrid sets it to 2px for cells. Forms are unchanged.
- 🐛 **A resolved lookup truncates with an ellipsis in a narrow cell.** The search input inside a
  `small` Lookup held a 60px floor, taking that width off the value first, so a long record name was
  squeezed away instead of truncating.

- ✨ **[DataGrid](docs/DataGrid.md)** — a virtualised, editable grid on TanStack Table and TanStack
  Virtual. Two production apps had each grown their own copy of the same machinery — row
  virtualisation, column drag and resize, grouping with subtotals, a filter row, density, inline
  editors and layout persistence — and the copies had begun to drift. This is that machinery,
  extracted: fetching, saving and the toolbar stay with the consumer.

  Notable behaviour: `getCellValue` layers unsaved edits over the stored record, and sorting,
  filtering, grouping and the footer totals all read through it — so the grid orders by what is on
  screen rather than by what the server last returned. Column layout restores during the first
  render rather than in an effect, so the grid paints its saved layout instead of reflowing a frame
  later, and the storage key includes the origin so dev, test and production orgs in one browser do
  not share one layout. Sorting ascends first whatever the data type, unlike TanStack's default.

  Also exports `useDataGrid`, the headless state machine, plus the chrome components and style hook,
  so a bespoke render does not have to fork the component.

  Hooks added so the grid can replace the two hand-built project grids (tracked in
  `enhancements/DataGrid-replace-project-grids.md`):
  - **States:** custom and restyled cell and row states (`cellStates`, `rowStates`), layered row
    states from `getRowState`, and built-in `deleted` and `placeholder` states.
  - **Cells:** `getCellTooltip`.
  - **Groups:** banner hooks (`renderGroupHeader`, `groupContextMenu`, `onGroupDoubleClick`,
    `groupSelection`), and row drops that report `toGroup`.
  - **Keyboard:** spreadsheet keys — Tab, F2, type-over, and caret-aware arrows.
  - **Totals:** function summaries, `includeInSummary` and `groupSubtotalsMinGroups`.
  - **Visibility and views:** controlled visibility, `forceHiddenColumns`, `columnGroup`, and
    `getLayout` / `applyLayout`.
  - **Row chrome and toolbar:** `renderRowIndicator`, `showEditableHints`, `highlightRow`, and
    `renderToolbarSearch`.

  Fixes in the same pass:
  - Changing `persist.scope` while mounted now loads that scope's layout. It used to overwrite it
    with the current one.
  - Nested group subtotals and counts now come from leaf rows rather than inner banners.
  - Hiding a column while grouped no longer saves the grouped column as hidden.
  - Keys pressed inside a cell's popup no longer move the active cell.

  `cellStateClass` is replaced by `cellStateProps`.

- 📦 `@tanstack/react-table`, `@tanstack/react-virtual` and the three `@dnd-kit` packages are
  **optional** peer dependencies. Nothing outside `DataGrid` imports them, so consumers using only
  the field components ship none of it.

## 2026.9.6

- ✨ **`size` on [OptionSetField](README.md#optionsetfield)**, forwarded to the underlying Combobox.
  Without it the control could not be used in a dense grid: a default-height control inside a
  virtualised row makes every row taller, so callers had to keep a hand-rolled Dropdown just to
  pass `size="small"`.

## 2026.9.5

- 🐛 Widened the `@fluentui/react-calendar-compat` peer range to `^0.3.0 || ^0.4.0`. It was pinned
  to `^0.3.0`, so any consumer already on 0.4.x — which current Fluent installs pull in — hit an
  `ERESOLVE` failure and could not install this package at all. Only `Calendar` is imported from it
  and that export is unchanged; the library typechecks, tests and builds against 0.4.6.

## 2026.9.4

> Published first as `2026.8.72`, which carried the wrong month. Same contents; use this one.

- ✨ **[FluentShell](docs/FluentShell.md)** — the outermost element of a Dynamics 365 web resource,
  sizing the app to whatever chrome hosts its iframe. The correct gutter is not a constant: it depends
  on what the host already pads and on where the form's content column sits, and both move with the
  window and the D365 release. The shell walks its own iframe's ancestors for the padding already
  applied, lines its edges up with the form column, and adds only the difference. Ships a console API
  (`__fluentShell`) for measuring and tuning a deployed web resource without a rebuild.
- ✨ **[FluentContainer](docs/FluentContainer.md)** — a card matching the surface D365 draws on a
  model-driven form, measured from a live form rather than approximated: `shadow4`, an 8px radius, and
  a *transparent* hairline border. Clipping is opt-in via `scrolls`, because a shadow paints outside
  the border box and any ancestor clipping at the card's own bounds erases it — a bug that reads as
  "the card looks slightly flat" rather than as anything obviously wrong. In development the container
  warns when its nearest clipping ancestor is too tight; the check compiles out of production.
- ✨ **[D365TestHarness](docs/D365TestHarness.md)** — a local stand-in for the Dynamics 365 form that
  hosts a web resource. On a bare dev server there is no chrome to measure, so `FluentShell` falls
  back to its standalone behaviour and the layout being developed is not the one that ships. The
  harness hosts the app in a genuine same-origin iframe and reproduces the geometry a live form
  measures, so the same gutters resolve locally as in the org. Content is rendered into the frame
  with Fluent's own cross-document support — a Griffel renderer bound to the frame's document —
  rather than by copying stylesheets across. Inactive outside a local host, so the wrapper ships to
  Dynamics as a no-op.
- 🔧 **The test harness is now a simulated Dynamics form.** Every example renders inside a
  `D365TestHarness`, so components are judged at the width and against the chrome they will really
  have, and the component list is the sitemap rather than a tab strip. Each page opens with when to
  reach for the component and when to reach for something else, and each example carries a "Show
  code" panel.
- 🔧 **`npm run gen:samples`** generates those snippets. Per-section samples are the library elements
  lifted from the example files' own source, so the code shown is the code running; per-page samples
  come from the README, whose blocks `verify:readme` compiles. The script also inserts the panels, so
  a new example gets one by being written. Idempotent, and it fails loudly if a source heading moves.
- 🔧 A **Documentation** tab gathers the guidance and every snippet into one reference, assembled
  from the same sources the pages use — so it cannot fall out of step with them.
- 🐛 The ParentPortal harness example imported `../../src/components/ParentPortal`, one level short,
  so it failed to resolve and was never wired to a tab. `tsconfig.json` covers `src/**/*` only, so
  `npm run typecheck` does not see the harness and could not catch it.
- 📝 Component documentation moved to `docs/`, with the README carrying a short showcase and a
  "read more" link. The README is close to the ~64KB cap npm applies to the package page, and two
  components' full reference would have pushed it past — `docs/` is not in `files`, so it costs
  nothing in the published tarball.

- ✨ **[ParentPortal](README.md#parentportal)** — new component that renders Fluent UI content in the
  parent document, escaping iframe boundaries with full Griffel styling and theme token sync. Designed
  for Dynamics 365 web resources where dialogs must float above the D365 page without causing iframe
  resize or scrollbars.
- ✨ **[CommandBar tooltips](README.md#tooltips)** — commands take Fluent tooltips in three forms:
  `title` for a plain line, `title` + `description` for the Fluent 2 rich tooltip, and `tooltip` for
  a fully custom element. `description` accepts markup, so it can carry its own emphasis.
- 🐛 A tooltip on a command with a visible label now appears on hover. Previously tooltips were
  rendered only for icon-only commands, so `title` on a labelled command did nothing.
- 🐛 Fixed tooltips on commands with `subItems`. The tooltip wrapped the `Menu` rather than the
  button inside it, so the ref and hover handlers landed on a component that could not use them and
  the tooltip never opened.
- ♿ The tooltip's `relationship` is now derived from whether the command has a visible label:
  `label` for icon-only commands, `description` otherwise, so a labelled command no longer risks
  announcing its explanation in place of its name.
- 📝 Release history moved out of the README into this file. The README had grown past the ~64KB
  cap npm applies to the readme shown on the package page, so it was being truncated mid-sentence
  and the page rendered without it.

Seven new Dynamics 365 components, plus the shared Web API client they sit on.

- ✨ **[SystemUserPersona](README.md#systemuserpersona)** — a `systemuser` persona with the contact card a
  persona shows on a model-driven form. Loads lazily on hover intent; the record photo is addressed
  by URL rather than selected inline, since `entityimage` is binary and bloats every response.
- ✨ **[OwnerLookup](README.md#ownerlookup)** — a preconfigured `Lookup` for `ownerid`, which is polymorphic:
  an owner is a systemuser *or* a team. Both are searched in parallel, results render as personas or
  team glyphs, selections show as the usual Lookup badges, and multi-select comes from Lookup.
- ✨ **[Lookup hover cards](README.md#hover-cards)** — `showHoverCard` adds a lazy record card to the dropdown
  rows, the resolved badge, or both. Supply `hoverCardColumns` to have it fetched from the Web API,
  or `renderHoverCard` to build the body yourself. Nothing loads until a pointer settles.
- 🔧 **[Generated documentation screenshots](README.md#documentation-screenshots).** `npm run shots` captures
  each component in isolation via `?shot=<id>`, populated from fixtures rather than a live org.
- ✨ `open` on `OptionSetField` and `RecordHoverCard` for rendering an expanded state without
  driving a pointer — used by the captures, and useful in tests.

- 💄 **`filled-darker` is now the default appearance** across every field component — Lookup,
  QueryBuilder, DateTimeField and OptionSetField — matching native Dynamics 365. Fluent's default is
  `outline`. **Breaking for anyone relying on the previous outline look**; pass
  `appearance="outline"` to restore it. See [Appearance](README.md#appearance).
- 💄 **Resolved lookups now render like Dynamics at rest**: table icon or entity image, the record
  name as a link, and a magnifier in place of the chevron. New `entityIcon`, `entityImage`,
  `recordLinkAppearance` and `onRecordClick` props.
- 🐛 **Attribute metadata requests failed against live environments.** `Format` was included in the
  `$select` against the base `Attributes` collection, but it is declared on derived types — Dynamics
  rejects the whole request with *"Could not find a property named 'Format' on type
  'Microsoft.Dynamics.CRM.AttributeMetadata'"*. `Format` and `DateTimeBehavior` are now fetched
  through cast segments and merged in, which also means `DateTimeField`'s metadata auto-load works
  (it could never have resolved a behavior before).

- ✨ **[CommandBar](README.md#commandbar)** — commands that no longer fit collapse into a "More commands" menu
  instead of wrapping or being clipped. Widths are measured from the DOM rather than estimated.
- ✨ **[EntityGrid](README.md#entitygrid)** — a subgrid with columns named from entity metadata, server-side
  paging via `Prefer: odata.maxpagesize` and `@odata.nextLink`, server-side sorting, and lookups
  rendered from their formatted-value annotations rather than as GUIDs.
- ✨ **[DateTimeField](README.md#datetimefield)** — respects the attribute's `DateTimeBehavior`, so `DateOnly`
  and `TimeZoneIndependent` values never pass through UTC and cannot drift a day.
- ✨ **[OptionSetField](README.md#optionsetfield)** — optionset and multi-select picklist field that reads
  global option sets as well as local ones, and round-trips multi-selects as the comma-separated
  string Dynamics stores.
- ✨ **[RecordHoverCard](README.md#recordhovercard)** — lazy record loading gated on hover intent, so dragging
  a pointer across a grid column does not fire a request per row.
- ✨ **[Web API client](README.md#web-api-client)** — one client with a process-wide metadata cache shared by
  the new components. Promises are cached rather than values, so components mounting in the same tick
  share a round trip; failures are not cached. Lookup and QueryBuilder are not yet migrated onto it.
- 🔧 Test harness split into one tab per component.

## 2026.8.40

QueryBuilder layout and query options.

- 🐛 **Toolbar was crushed when the query grew.** In a height-constrained parent the header and
  toolbar were the only flex items able to shrink, so they were compressed and clipped instead of
  the filter list scrolling. Header and toolbar are now pinned, and the filter groups plus previews
  scroll together as one region. See [Layout and Scrolling](README.md#layout-and-scrolling).
- ✨ **Root `<fetch>` query options.** Generated FetchXML now carries `mapping`, `no-lock` and
  `distinct`, matching what the Dynamics advanced-find editor emits. `distinct` defaults to `true`.
  New `distinct`, `noLock` and `top` props override per instance, and options on an imported query
  are preserved through a serialize round-trip rather than silently dropped.
- ✨ Preview cards grow to fit their content instead of scrolling internally.
- 💄 Component header now reads "Query Builder: {entity}" rather than "Edit filters: {entity}".
- 🔧 Test harness split into **Lookup** and **Query Builder** tabs.

## 2026.8.36

QueryBuilder field-type and FetchXML correctness pass.

- 🐛 **Every field resolved as `string`.** `dataTypeFromAttribute` compared `AttributeTypeName.Value`
  (which is suffixed — `MoneyType`, `PicklistType`, `BooleanType`) against unsuffixed names, so only
  lookups were typed correctly. Money fields offered "Contains", optionsets rendered a text box, and
  booleans never reached their branch.
- 🐛 **Optionset and boolean options were never loaded** for main-entity fields. The component's field
  loader fetched attributes and lookup targets but no option metadata.
- 🐛 **Global option sets returned no options** — only `OptionSet` was expanded, never `GlobalOptionSet`.
- 🐛 **Boolean fields** now use their Dynamics labels ("Allowed" / "Not Allowed") instead of hardcoded
  Yes/No, and match on truthiness so a saved `value="1"` no longer displays as "No".
- 🐛 **"Does Not Contain" produced invalid FetchXML** (`operator="not-contain"`, which does not exist).
  Now serialized as `not-like` with `%` wildcards.
- 🐛 **Date picker shifted the day** in UTC+ timezones — `toISOString()` converted local midnight to
  the previous UTC day.
- 🐛 **`IsValidForAdvancedFind` was never requested**, so the filter meant to hide non-filterable
  attributes did nothing.
- 🐛 **"Has Value" left the value box enabled**; no-value operators now disable it correctly.
- 🐛 **"Last X Days" rendered a date picker** instead of a number input.
- 🐛 **`not-between` and fiscal period-and-year operators had no second value input.**
- 🐛 **`link-entity` guessed `from="<entity>id"`**, which is wrong for activity entities
  (`email`, `task`, `appointment` all use `activityid`). Now uses `PrimaryIdAttribute`.
- 🐛 **Invalid OData output.** Untranslatable operators were emitted as a `/* comment */` in the filter
  string; nested related-entity conditions were silently coerced to `eq`. Both are now omitted.
- ✨ **Edit FetchXML** toolbar button — opens the current query as editable FetchXML to tweak or paste
  over (`showEditFetchXmlButton`).
- ✨ **Show/Hide OData and FetchXML** toolbar toggles (`showPreviewToggleButtons`).
- ✨ `QueryBuilderApplyResult.odataUnsupported` reports conditions OData cannot express, surfaced as a
  warning in the OData preview. New `isOperatorConvertibleToOData` helper.
- ✨ Option metadata is fetched once per attribute type rather than once per field.
- 💄 Softer, more rounded containers matching other Dynamics surfaces.
- ⚠️ **Breaking:** `odataUnsupported` is a required field on `QueryBuilderApplyResult`. Consumers only
  reading the result are unaffected; anyone constructing the type will need to add it.

## 2026.8.30

- ✨ Added multi-entity filter pattern with drill-down header ("← All" back button) in test harness
- ✨ Added "Details Only (No Secondary Text)" example to test harness
- ✨ Support for React elements in `secondaryText` and `details[].value` (Badges, icons, styled text)
- ♻️ Improved `aria-selected`/`aria-disabled` attribute handling
- 📝 Documentation overhaul with complete API reference and examples

## 2026.6.12

- ✨ Added React 19 support to peerDependencies
- 📝 Updated README with cross-document support documentation

## 2026.2.19

- 🐛 Fixed cross-document dismiss in Dynamics 365 iframes using `ownerDocument`

## 2026.2.17

- 🐛 Removed `requestAnimationFrame` — handler registers immediately
- 🐛 Switched to capture phase for dismiss handler to prevent D365 DOM interference

## 2026.2.15

- ✨ Added controlled `open` and `onOpenChange` props for programmatic dropdown control
- 🐛 Removed `requestAnimationFrame` from dismiss handler

## 2026.2.13

- ♻️ Rebuilt popup from scratch using custom element (Fluent UI Popover had unexpected behavior)

## 2026.2.11

- 🐛 Added `onOpenChange` callback to sync internal state with Popover dismiss events (outside click, Escape, focus loss)

## 2026.2.10

- 🐛 Fixed Lookup not allowing space character in search input

## 2026.2.8

- ✨ **QueryBuilder**: Native API integration for field metadata
- ✨ **QueryBuilder**: Lookup field support with related entity validation

## 2026.2.7

- ♻️ Removed `Xrm` global dependency — now uses native `/api/data/v9.2/` fetch calls

## 2026.2.6

- ♻️ **QueryBuilder**: Refactored to reuse shared components and styles

## 2026.2.5

- ✨ **QueryBuilder**: Initial release (beta) — Advanced Find-style query builder
- ♻️ **Lookup**: Changed from options-only to popup-based rendering

## 2026.2.3

- ✨ Added `id` prop — auto-generated if not provided

## 2026.2.2

- 🐛 Fixed classic JSX transform for React 16 compatibility
- ✨ Added React 16.8+ support

## 2026.2.1

- 🎉 Initial release
- ✨ Lookup component with async search, expandable details, header/footer
