import { makeStyles, tokens } from '@fluentui/react-components';

/**
 * Stable class names on the Lookup's parts, for a host that has to restyle
 * them. Griffel's own classes are hashed, so they cannot be targeted.
 */
export const lookupClassNames = {
  /** The box that looks like an input: fill, border and badges. */
  field: 'fue-Lookup__field',
} as const;

const field = `.${lookupClassNames.field}`;

export const useLookupStyles = makeStyles({
  /**
   * `inline`: the value without the field box, in every state.
   *
   * Named on the field's hover and focus states as well as its rest: those
   * rules of the field's own are inserted after plain ones, so an override of
   * the resting state alone loses to them the moment the control is used.
   */
  inline: {
    [`& ${field}, & ${field}:hover, & ${field}:focus-within`]: {
      backgroundColor: 'transparent',
      borderTopColor: 'transparent',
      borderRightColor: 'transparent',
      borderBottomColor: 'transparent',
      borderLeftColor: 'transparent',
      paddingLeft: '0',
    },
    // No focus bar either: an inline value has no field for it to underline
    [`& ${field}::after`]: {
      display: 'none',
    },
  },

  root: {
    position: 'relative',
    display: 'inline-flex',
    flexDirection: 'column',
    width: '100%',
  },

  inputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    width: '100%',
  },

  input: {
    width: '100%',
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // TAG-INPUT STYLES (Dynamics 365 native lookup style)
  // Selected badges appear INSIDE the input field, inline with the search input
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Outer wrapper that looks like an input field.
   *
   * Measured against a native Dynamics lookup: 32px high, no inner padding of
   * its own (the badges area and the search button carry the spacing), and the
   * search button flush with the right edge.
   */
  tagInputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    minHeight: '32px',
    paddingLeft: '0',
    paddingRight: '0',
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    boxSizing: 'border-box',
    cursor: 'text',
    gap: '0',

    ':hover': {
      border: `1px solid ${tokens.colorNeutralStroke1Hover}`,
    },

    /**
     * The focus underline, drawn the way Fluent's Input and the native lookup draw it.
     *
     * A bar under the field that grows out from the middle, instead of a thicker
     * bottom border: changing the border's width moves the text by a pixel the
     * moment the field takes focus. The box is as tall as the corner radius and
     * clipped to its last 2px, so the bar follows the rounded corners.
     */
    '::after': {
      content: '""',
      position: 'absolute',
      left: '-1px',
      right: '-1px',
      bottom: '-1px',
      height: `max(2px, ${tokens.borderRadiusMedium})`,
      boxSizing: 'border-box',
      borderBottom: `2px solid ${tokens.colorCompoundBrandStroke}`,
      borderBottomLeftRadius: tokens.borderRadiusMedium,
      borderBottomRightRadius: tokens.borderRadiusMedium,
      clipPath: 'inset(calc(100% - 2px) 0 0 0)',
      transform: 'scaleX(0)',
      // One 200ms ease each way, as the native field (Fluent's Input differs)
      transitionProperty: 'transform',
      transitionDuration: tokens.durationNormal,
      transitionTimingFunction: 'ease',
      pointerEvents: 'none',
    },

    ':focus-within': {
      outline: 'none',
    },

    ':focus-within::after': {
      transform: 'scaleX(1)',
    },
  },

  /**
   * Filled, the way a field on a Dynamics form is drawn: a grey fill and no border.
   *
   * Focus is signalled by the underline alone. Swapping the fill to white or
   * ringing the control in blue both make it look like it changed type
   * mid-interaction, and hover changes nothing.
   */
  tagInputWrapperFilled: {
    backgroundColor: tokens.colorNeutralBackground3,
    border: 'none',

    ':hover': {
      border: 'none',
    },

    // No border to sit over, so the bar lines up with the fill itself
    '::after': {
      left: '0',
      right: '0',
      bottom: '0',
    },
  },

  /**
   * Disabled or read-only, filled: the native locked field keeps the same fill and
   * no border, and loses only the search button and the remove buttons.
   */
  tagInputWrapperFilledLocked: {
    backgroundColor: tokens.colorNeutralBackground3,
    border: 'none',
    cursor: 'default',
    ':hover': {
      border: 'none',
    },
    '::after': {
      display: 'none',
    },
  },

  /** The resting text (`---`) of an empty read-only field, where there is no input to hold it */
  restText: {
    paddingLeft: '8px',
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    color: tokens.colorNeutralForeground4,
  },

  /** Small size - 24px height to match FluentUI small controls */
  tagInputWrapperSmall: {
    minHeight: '24px',
    paddingLeft: '6px',
    paddingRight: '2px',

    /**
     * In a dense control the search box gives way to the value.
     *
     * The input's 60px floor is right on a form, where there is room for both.
     * In a grid cell it takes that width off the resolved badge first, so a long
     * record name is squeezed to nothing instead of truncating with an ellipsis.
     */
    '& input': {
      flexBasis: 0,
      minWidth: 0,
      paddingLeft: 0,
      paddingRight: 0,
    },
  },

  /** A dense control keeps its old, tighter spacing */
  tagInputBadgesAreaSmall: {
    paddingLeft: '0',
    paddingRight: '0',
  },

  tagInputIconsSmall: {
    width: 'auto',
    minHeight: 0,
  },

  tagInputWrapperDisabled: {
    backgroundColor: tokens.colorNeutralBackgroundDisabled,
    border: `1px solid ${tokens.colorNeutralStrokeDisabled}`,
    cursor: 'not-allowed',
    ':hover': {
      border: `1px solid ${tokens.colorNeutralStrokeDisabled}`,
    },
  },

  /**
   * Inner container for badges - allows wrapping.
   *
   * The 4px on the left is the badge's inset from the field's edge in a native
   * lookup; the search text adds its own 8px to that, for the native 12px.
   */
  tagInputBadgesArea: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '4px',
    flex: '1 1 auto',
    minWidth: 0,
    paddingTop: '2px',
    paddingBottom: '2px',
    paddingLeft: '4px',
    paddingRight: '4px',
  },

  /** The actual text input inside the tag input */
  tagInputField: {
    flex: '1 1 60px',
    minWidth: '60px',
    border: 'none',
    outline: 'none',
    backgroundColor: 'transparent',
    fontFamily: 'inherit',
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    color: tokens.colorNeutralForeground1,
    paddingTop: 0,
    paddingBottom: 0,
    paddingLeft: '8px',
    paddingRight: '8px',
    margin: 0,

    '::placeholder': {
      color: tokens.colorNeutralForeground4,
    },

    ':disabled': {
      cursor: 'not-allowed',
      color: tokens.colorNeutralForegroundDisabled,
    },
  },

  /** The search button's square at the right-hand end, as in a native lookup */
  tagInputIcons: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    width: '32px',
    minHeight: '30px',
    gap: '2px',
    flexShrink: 0,
    marginLeft: 'auto',
    color: tokens.colorNeutralForeground3,
  },

  /**
   * Badge rendered inside the tag-input (Dynamics style).
   *
   * Body-size text, as the native lookup's resolved record: the icon, name and
   * remove button carry their own padding, so the badge has none.
   */
  inlineBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0',
    height: '24px',
    padding: '0',
    boxSizing: 'border-box',
    backgroundColor: tokens.colorBrandBackground2,
    borderRadius: tokens.borderRadiusMedium,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    maxWidth: '180px',
    flexShrink: 0,
  },

  /** Single-select rest state should consume the available field width before truncating. */
  inlineBadgeSingle: {
    maxWidth: '100%',
    flexShrink: 1,
  },

  /** Entity icon inside the inline badge: 6px before it and 4px after, as native */
  inlineBadgeIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    // At least the glyph's 14px; an avatar or image a little larger still fits
    minWidth: '14px',
    minHeight: '14px',
    paddingLeft: '6px',
    paddingRight: '4px',
    flexShrink: 0,
    fontSize: '14px',
    color: tokens.colorBrandForegroundLink,
  },

  /** Badge text - a link, underlined at rest as a native lookup's resolved record */
  inlineBadgeText: {
    color: tokens.colorBrandForegroundLink,
    cursor: 'pointer',
    flex: '1 1 auto',
    minWidth: 0,
    paddingLeft: '4px',
    paddingRight: '4px',
    textDecorationLine: 'underline',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontWeight: tokens.fontWeightRegular,
  },

  /** Opt-out of the link treatment via recordLinkAppearance={false} */
  inlineBadgeTextPlain: {
    color: tokens.colorNeutralForeground1,
    cursor: 'default',
    textDecorationLine: 'none',
  },

  /** Dismiss button inside the inline badge: 22 by 24, the glyph off-centre to the left */
  inlineBadgeDismiss: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '22px',
    height: '24px',
    boxSizing: 'border-box',
    padding: '0 8px 0 4px',
    border: 'none',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: 'transparent',
    cursor: 'pointer',
    color: tokens.colorBrandForegroundLink,
    flexShrink: 0,

    ':hover': {
      backgroundColor: tokens.colorBrandBackground2Hover,
      color: tokens.colorBrandForegroundLinkHover,
    },
  },

  /**
   * At rest with a record selected, Dynamics renders the value as a link rather than
   * plain input text - it doubles as the affordance for opening the record.
   */
  inputSelectedText: {
    color: tokens.colorBrandForegroundLink,
    cursor: 'pointer',
    textDecorationLine: 'underline',
  },

  /** Entity icon shown before the value, matching the Dynamics lookup rest state */
  entityIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: '16px',
    height: '16px',
    color: tokens.colorBrandForeground1,
    fontSize: '16px',
  },

  /** Entity image, when the table has one configured. Square to match Dynamics. */
  entityImage: {
    flexShrink: 0,
    width: '16px',
    height: '16px',
    borderRadius: tokens.borderRadiusSmall,
    objectFit: 'cover',
  },

  iconContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '2px',
  },

  iconButton: {
    minWidth: '20px',
    minHeight: '20px',
    padding: '0',
  },

  chevronIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '20px',
    height: '20px',
  },

  dropdownPortal: {
    /**
     * Fixed, not absolute.
     *
     * The list is portalled, so an absolute position is resolved against
     * whichever ancestor the portal happened to land inside — the document when
     * it mounts on `body`, a viewport-anchored host when it mounts into a
     * dialog's. The same coordinates then mean two different places, which is
     * what kept detaching the list from its field. Fixed is measured from the
     * viewport wherever it mounts, which is exactly what a field's rect already
     * gives us.
     */
    position: 'fixed',
    padding: 0,
    minWidth: '220px',
    zIndex: 1000000,
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusMedium,
    // A native lookup's flyout: lifted by its shadow alone, with no border
    boxShadow: tokens.shadow16,
    boxSizing: 'border-box',
    overflow: 'hidden',
  },

  dropdownContent: {
    // The portal carries the real cap, worked out from the room on the side it
    // opened. This is the ceiling for the common case where there is plenty.
    maxHeight: 'inherit',
    display: 'flex',
    flexDirection: 'column',
    // Scrolling belongs to `optionsContainer` below, so the header and footer stay
    // pinned while only the list moves
    overflow: 'hidden',
  },

  /** Rows run edge to edge inside a 4px gutter, with no gap between them, as native */
  optionsList: {
    display: 'flex',
    flexDirection: 'column',
    paddingTop: '0',
    paddingBottom: '0',
    paddingLeft: '4px',
    paddingRight: '4px',
    gap: '0',
  },

  /** Without a header above it the first row would touch the flyout's top edge */
  optionsListNoHeader: {
    paddingTop: '4px',
  },

  /**
   * A result row: 48px with a secondary line, 32px without, as native.
   *
   * The entity icon brings its own 32px column, so a row with one starts at the
   * edge (`optionWithIcon`); a row without keeps 12px to line its text up.
   */
  option: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'flex-start',
    boxSizing: 'border-box',
    paddingTop: '6px',
    paddingBottom: '6px',
    paddingLeft: '12px',
    paddingRight: '4px',
    cursor: 'pointer',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: 'transparent',
    border: 'none',
    width: '100%',
    overflow: 'hidden',
    textAlign: 'left',
    gap: '0',
    minHeight: '32px',

    // Native rows darken to #ebebeb, a step past the field's own grey
    '&:hover': {
      backgroundColor: tokens.colorNeutralBackground1Selected,
    },

    // Keyboard focus is a black ring just inside the row, with no fill
    '&:focus': {
      outline: 'none',
    },
    '&:focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '-2px',
    },
  },

  optionWithIcon: {
    paddingLeft: '0',
  },

  /** The entity icon's 32px column, level with the name line */
  optionIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '20px',
    // The native glyph's size; a Fluent icon (1em) follows it
    fontSize: '14px',
    flexShrink: 0,
    color: tokens.colorNeutralForeground1,
    marginTop: '0px',
  },

  optionIconWithSecondary: {
    marginTop: '8px', // Centred on the name and secondary lines together
  },

  optionContent: {
    display: 'flex',
    flexDirection: 'column',
    flex: '1 1 auto',
    minWidth: 0,
    gap: '0',
  },

  /**
   * The details chevron: a 30px square around a 14px glyph, centred on the row
   * (the negative margin lifts it over the row's 6px padding on a one-line row).
   */
  optionExpandButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '30px',
    height: '30px',
    marginLeft: 'auto',
    marginTop: '-5px',
    flexShrink: 0,
    cursor: 'pointer',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: 'transparent',
    border: 'none',
    fontSize: '14px',
    color: tokens.colorNeutralForeground1,
    transition: 'transform 0.2s ease',

    '&:hover': {
      backgroundColor: 'transparent',
      color: tokens.colorBrandForeground1,
    },
    '&:active': {
      color: tokens.colorBrandForegroundLink,
    },
  },

  optionExpandButtonExpanded: {
    transform: 'rotate(180deg)',
  },

  optionExpandButtonWithSecondary: {
    marginTop: '3px', // Centred on the 48px two-line row
  },

  /** Chevron and indent of a hierarchical row; the indent itself is an inline margin. */
  treeToggle: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '20px',
    height: '20px',
    flexShrink: 0,
    marginRight: '4px',
    color: tokens.colorNeutralForeground3,
    borderRadius: tokens.borderRadiusSmall,
    transition: 'transform 0.15s ease',

    '&:hover': {
      color: tokens.colorNeutralForeground1,
    },
  },

  treeToggleWithSecondary: {
    marginTop: '8px', // Centered between text + secondaryText rows
  },

  treeToggleExpanded: {
    transform: 'rotate(90deg)',
  },

  /** Opened to show search matches, so it does not fold */
  treeToggleFixed: {
    cursor: 'default',
  },

  optionHighlighted: {
    backgroundColor: tokens.colorNeutralBackground1Selected,
  },

  optionSelected: {
    backgroundColor: tokens.colorBrandBackground2,
    '&:hover': {
      backgroundColor: tokens.colorBrandBackground2Hover,
    },
  },

  optionDisabled: {
    cursor: 'not-allowed',
    opacity: 0.5,
    '&:hover': {
      backgroundColor: 'transparent',
    },
  },

  // Dynamics shows record names in regular weight, with the searched text in bold
  optionText: {
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightRegular,
    color: tokens.colorNeutralForeground1,
    lineHeight: tokens.lineHeightBase300,
  },

  /** An ancestor shown only to place a search match */
  optionTextContext: {
    fontWeight: tokens.fontWeightRegular,
    color: tokens.colorNeutralForeground3,
  },

  /** A parent that opens and closes but cannot be chosen */
  optionTextGroup: {
    color: tokens.colorNeutralForeground2,
  },

  optionSecondaryText: {
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightRegular,
    color: tokens.colorNeutralForeground3,
    lineHeight: tokens.lineHeightBase200,
  },

  optionDetails: {
    display: 'flex',
    flexDirection: 'column',
    marginTop: '4px',
    paddingTop: '4px',
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    gap: '2px',
  },

  optionDetailRow: {
    display: 'flex',
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
    gap: '4px',
  },

  optionDetailLabel: {
    color: tokens.colorNeutralForeground4,
  },

  optionDetailValue: {
    color: tokens.colorNeutralForeground3,
  },

  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
  },

  /** The part of a name or secondary text that matches the search */
  optionMatch: {
    fontWeight: tokens.fontWeightSemibold,
  },

  /**
   * Left-aligned body text, as a native lookup's "No records found." and its
   * "Type to search or press Enter to browse": 48px, the text on a 32px line.
   */
  noResults: {
    marginTop: '4px',
    padding: '8px',
    color: tokens.colorNeutralForeground1,
    fontSize: tokens.fontSizeBase300,
    lineHeight: '32px',
  },

  headerWrapper: {
    padding: '4px',
    backgroundColor: tokens.colorNeutralBackground1,
  },

  /** The table-name bar of a native lookup: 32px, the lightest grey, text 8px in */
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    boxSizing: 'border-box',
    borderRadius: tokens.borderRadiusMedium,
    padding: '0 8px',
    minHeight: '32px',
    backgroundColor: tokens.colorNeutralBackground2,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground1,
    gap: '8px',
  },

  // The divider runs the full width of the dropdown, as in a native Dynamics lookup
  footerWrapper: {
    backgroundColor: tokens.colorNeutralBackground1,
  },

  /** Small-text actions ("New", "Advanced lookup") under a full-width rule */
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    boxSizing: 'border-box',
    padding: '8px 10px',
    minHeight: '41px',
    borderTop: `1px solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: tokens.colorNeutralBackground1,
    fontSize: tokens.fontSizeBase200,
    lineHeight: '24px',
    color: tokens.colorNeutralForeground1,
    gap: '8px',
  },

  /**
   * The scrolling part of the list.
   *
   * `flex: 1` with a zero basis rather than a fixed cap, so the header and
   * footer keep their height and the options take whatever the portal's
   * computed `max-height` leaves — which is what stops a dropdown near the
   * bottom of the window running off it.
   */
  optionsContainer: {
    /**
     * Sized by its content, then capped — not stretched to a share of the box.
     *
     * `flex-basis: 0` asks for a share of the container's height, and the
     * container has no definite height of its own: only a maximum. The share
     * resolves to nothing, and the list collapses to zero while the header
     * above it still draws — a dropdown that looks empty whatever it holds.
     * `auto` lets the options size themselves, `maxHeight` is what stops a long
     * list, and the scrollbar takes over from there.
     */
    flexGrow: 0,
    flexShrink: 1,
    flexBasis: 'auto',
    minHeight: 0,
    maxHeight: '250px',
    overflowY: 'auto',
    overflowX: 'hidden',
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // MULTI-SELECT BADGE STYLES
  // ─────────────────────────────────────────────────────────────────────────────

  /** Container for selected badges in multiSelect mode - sits above the input */
  selectedBadgesContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '4px',
    marginBottom: '4px',
  },

  /** Individual selected item badge - pale blue with dismiss button */
  selectedBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '2px 6px 2px 8px',
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorNeutralForeground1,
    borderRadius: tokens.borderRadiusMedium,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    maxWidth: '200px',
  },

  /** Badge text - truncates if too long */
  selectedBadgeText: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },

  /** Dismiss button on the badge */
  selectedBadgeDismiss: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '14px',
    height: '14px',
    padding: 0,
    border: 'none',
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: 'transparent',
    cursor: 'pointer',
    color: tokens.colorNeutralForeground2,
    flexShrink: 0,

    ':hover': {
      backgroundColor: tokens.colorNeutralBackground1Hover,
      color: tokens.colorNeutralForeground1,
    },
  },

  /** Checkbox shown on options in multiSelect mode - aligned with icon */
  optionCheckbox: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '24px',
    height: '24px',
    flexShrink: 0,
    marginRight: '8px',
  },

  optionCheckboxWithSecondary: {
    marginTop: '6px', // Match icon alignment when secondary text present
  },

  /** Overflow counter badge (e.g., "+2 more") */
  overflowBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '2px 6px',
    backgroundColor: tokens.colorNeutralBackground4,
    borderRadius: tokens.borderRadiusMedium,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2,
    fontWeight: tokens.fontWeightRegular,
    flexShrink: 0,
    cursor: 'default',
  },
});
