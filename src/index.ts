// Shared appearance handling - every field component defaults to filled-darker
export { DEFAULT_FIELD_APPEARANCE, toListboxAppearance, toTextareaAppearance } from './types/appearance';
export type { FieldAppearance, ListboxAppearance, TextareaAppearance } from './types/appearance';

// Utilities
export { ParentPortal, useParentPortalMount } from './components/ParentPortal';
export type { ParentPortalProps, UseParentPortalMountOptions } from './components/ParentPortal';

// Web resource layout - fits an app to whatever D365 chrome is hosting its iframe
export {
	FluentShell,
	FLUENT_SHELL_VERSION,
	SURFACE_RULES,
	detectHostSurface,
	useHostSurface,
	useShellSurface,
	useShellBleed,
	measureAlignment,
	readAlignmentAgainst,
	collectHostChain,
	collectShellDiagnostics,
	logShellDiagnostics,
	isShellDebugEnabled,
} from './components/FluentShell';
export type {
	FluentShellProps,
	HostSurface,
	HostSurfaceInfo,
	HostAncestor,
	HostChain,
	ChainStop,
	ShellDensity,
	ShellSpacing,
	SpacingBasis,
	SpacingStrategy,
	AlignmentReading,
	ShellDiagnostics,
	ShellDebugApi,
	EdgeComparison,
	PaintedCard,
} from './components/FluentShell';

export { D365TestHarness, HARNESS_GEOMETRY } from './components/D365TestHarness';
export type { D365TestHarnessProps, D365NavGroup, D365NavItem } from './components/D365TestHarness';

export { FluentContainer, SHADOW_REACH } from './components/FluentContainer';
export type {
	FluentContainerProps,
	FluentContainerScroll,
	FluentContainerPadding,
} from './components/FluentContainer';

// Components
export { Lookup } from './components/Lookup';
export type { LookupProps, LookupOption, LookupOptionDetail } from './components/Lookup';

export { CommandBar } from './components/CommandBar';
export type { CommandBarProps, CommandBarItem, CommandBarItemAppearance } from './components/CommandBar';

export { EntityGrid } from './components/EntityGrid';
export type {
	EntityGridProps,
	EntityGridColumn,
	EntityGridSort,
	EntityGridSortDirection,
} from './components/EntityGrid';

// Virtualised spreadsheet-style grid. Bring your own rows - the grid handles
// virtualisation, column layout, grouping, editing and persistence.
export {
	DataGrid,
	useDataGrid,
	useRowSelection,
	useFillHandle,
	isFillable,
	useDataGridStyles,
	DataGridCell,
	DataGridHeaderCell,
	DataGridBodyRow,
	DataGridGroupRow,
	DataGridSubtotalRow,
	DataGridColumnMenu,
	DataGridColumnPicker,
	DataGridContextMenu,
	DataGridToolbar,
	cellStateProps,
	RESERVED_COLUMN_IDS,
	DENSITY_METRICS,
	SELECT_COLUMN_ID,
	DRAG_COLUMN_ID,
	ROW_STYLE_TOKENS,
	CELL_STYLE_TOKENS,
	BUILTIN_ROW_STATES,
	BUILTIN_CELL_STATES,
	resolveRowStateStyle,
	resolveCellStateStyle,
	groupPaths,
	readPath,
	readColumnValue,
	columnAlign,
	formatCellValue,
	parseEditorValue,
	isSameCellValue,
	toImageSrc,
	aggregate,
	layoutStorageKey,
	mergeColumnOrder,
	useEntityColumns,
	columnFromAttribute,
	attributeToDataType,
	attributeChoices,
	attributeValueKey,
	isSystemAttribute,
	dataverseCellValue,
	dataverseFormattedValue,
	SYSTEM_ATTRIBUTES,
	FORMATTED_VALUE,
	LOOKUP_LOGICAL_NAME,
	INCLUDE_ANNOTATIONS,
} from './components/DataGrid';
export type {
	DataGridProps,
	DataGridColumn,
	DataGridRow,
	DataGridDataType,
	DataGridAlign,
	DataGridSummary,
	DataGridSummaryFn,
	DataGridSummaryContext,
	DataGridDensity,
	DataGridDensityMetrics,
	DataGridChoice,
	DataGridRowState,
	DataGridRowStateStyle,
	DataGridCellState,
	DataGridCellStateStyle,
	DataGridGroupContext,
	DataGridLayout,
	DataGridCellContext,
	DataGridComputed,
	DataGridComputeContext,
	DataGridPersistence,
	DataGridRowMove,
	DataGridGroupMove,
	DataGridGroupPath,
	DataGridGroupSortContext,
	DataGridExtraGroup,
	DataGridSummaryLabelContext,
	DataGridHandle,
	DataGridAffix,
	DataGridLookupValue,
	DataGridLookupOption,
	DataGridLookupSearch,
	DataGridSelectModifiers,
	DataGridCellRef,
	DataGridFill,
	UseDataGridOptions,
	UseDataGridResult,
	UseEntityColumnsOptions,
	UseEntityColumnsResult,
} from './components/DataGrid';

export { DateTimeField } from './components/DateTimeField';
export { DateTimeRangeField } from './components/DateTimeField';
export type { DateTimeFieldProps, DateTimeRangeFieldProps, DateTimeRangeFieldChange, DateTimeRangeValue, DateTimeBehavior } from './components/DateTimeField';
export { parseStoredValue, formatStoredValue, parseFreeFormDateTime, isDayFirst } from './components/DateTimeField';

export { OptionSetField } from './components/OptionSetField';
export type { OptionSetFieldProps, OptionSetOption } from './components/OptionSetField';
export { formatMultiSelectValue, parseSelectedValues } from './components/OptionSetField';

export { SystemUserPersona, SystemUserCard } from './components/SystemUserPersona';
export type {
	SystemUserPersonaProps,
	SystemUserPersonaSize,
	SystemUserContactItem,
	SystemUserCardProps,
} from './components/SystemUserPersona';

export { OwnerLookup } from './components/OwnerLookup';
export type { OwnerLookupProps } from './components/OwnerLookup';

// Google Places address picker - a preconfigured Lookup with a map on its hover card
export { AddressLookup, AddressMapCard, placeKind, placeKindLabel, placeTypeIcon } from './components/AddressLookup';
export type { AddressLookupProps, AddressMapCardProps, PlaceKind } from './components/AddressLookup';

export { RecordHoverCard } from './components/RecordHoverCard';
export type {
	RecordHoverCardProps,
	RecordHoverCardRecord,
	RecordHoverCardDetail,
} from './components/RecordHoverCard';

// Dynamics 365 Web API client shared by the metadata-aware components
export {
	webApiGet,
	setWebApiFetch,
	setWebApiBaseUrl,
	getWebApiBaseUrl,
	WebApiError,
	getEntityDefinition,
	getEntityAttributes,
	getEntityOptionSets,
	getEntityLookupNavigation,
	getAttributeOptions,
	entityImageUrl,
	clearMetadataCache,
	getSystemUser,
	clearSystemUserCache,
	searchSystemUsers,
	systemUserImageUrl,
	initialsOf,
	searchOwners,
	searchTeams,
	getOwner,
	ownerFromUser,
	getHierarchyRelationship,
	getHierarchyChildren,
	searchHierarchy,
	clearHierarchyCache,
} from './api';
export type {
	AttributeMetadata,
	EntityDefinition,
	OptionSetValue,
	WebApiCollection,
	LookupNavigation,
	SystemUserRecord,
	SearchSystemUsersOptions,
	OwnerRecord,
	OwnerType,
	SearchOwnersOptions,
	HierarchyRelationship,
	HierarchyRecord,
	HierarchyQueryOptions,
} from './api';

// Google Places client behind AddressLookup - usable on its own for geocoding
export {
	loadGoogleMaps,
	isGoogleMapsReady,
	searchPlacePredictions,
	getPlaceDetails,
	parsePlaceAddress,
	placeMapUrl,
	clearPlacesCache,
	formatPlaceAddress,
	geocodeAddress,
	reverseGeocode,
	placeFromAddress,
	resolvePlace,
} from './api';
export type {
	PlaceAddress,
	PlaceAddressComponent,
	PlaceAddressOptions,
	PlaceDetail,
	PlacePrediction,
	PlaceSearchOptions,
} from './api';
export {
	QueryBuilder,
	serializeQueryBuilderState,
	// Documented under Programmatic API, so they belong on the package root
	parseFetchXmlToState,
	validateQueryBuilderState,
	validateFetchXmlSyntax,
} from './components/QueryBuilder';
export type {
	QueryBuilderProps,
	QueryBuilderField,
	QueryBuilderOption,
	QueryBuilderOperator,
	QueryBuilderCondition,
	QueryBuilderGroup,
	QueryBuilderState,
	QueryBuilderQueryOptions,
	QueryBuilderApplyResult,
	QueryBuilderRelatedEntity,
	QueryBuilderDataType,
} from './components/QueryBuilder';
export { useHoverDelay } from './hooks/useHoverDelay';
export type { UseHoverDelayResult } from './hooks/useHoverDelay';
// A Lookup over a Dataverse table's own hierarchy - account → parent account and the like
export { useHierarchyLookup } from './hooks/useHierarchyLookup';
export type { UseHierarchyLookupOptions, HierarchyLookupProps } from './hooks/useHierarchyLookup';