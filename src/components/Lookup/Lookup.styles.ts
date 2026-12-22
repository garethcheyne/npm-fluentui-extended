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
      // Focus thickens the underline to 2px; kept at 1 the text does not shift
      borderBottomWidth: '1px',
      paddingLeft: '0',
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

  /** Outer wrapper that looks like an input field */
  tagInputWrapper: {
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    minHeight: '32px',
    paddingLeft: '8px',
    paddingRight: '4px',
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    boxSizing: 'border-box',
    cursor: 'text',
    gap: '4px',

    ':hover': {
      border: `1px solid ${tokens.colorNeutralStroke1Hover}`,
    },

    // Bottom accent only, matching the filled variant and native Dynamics
    ':focus-within': {
      borderBottomColor: tokens.colorCompoundBrandStroke,
      borderBottomWidth: '2px',
      outline: 'none',
    },
  },

  tagInputWrapperFilled: {
    backgroundColor: tokens.colorNeutralBackground3,
    border: `1px solid transparent`,

    /**
     * Focus is signalled by the bottom accent alone, which is how a native Dynamics
     * field behaves: the fill stays put and there is no full brand box. Swapping the
     * background to white or ringing the control in blue both make it look like it
     * changed type mid-interaction.
     */
    ':focus-within': {
      borderBottomColor: tokens.colorCompoundBrandStroke,
      borderBottomWidth: '2px',
    },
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
    },
  },

  tagInputWrapperDisabled: {
    backgroundColor: tokens.colorNeutralBackgroundDisabled,
    border: `1px solid ${tokens.colorNeutralStrokeDisabled}`,
    cursor: 'not-allowed',
    ':hover': {
      border: `1px solid ${tokens.colorNeutralStrokeDisabled}`,
    },
  },

  /** Inner container for badges - allows wrapping */
  tagInputBadgesArea: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '4px',
    flex: '1 1 auto',
    minWidth: 0,
    paddingTop: '2px',
    paddingBottom: '2px',
  },

  /** The actual text input inside the tag input */
  tagInputField: {
    flex: '1 1 60px',
    minWidth: '60px',
    border: 'none',
    outline: 'none',
    backgroundColor: 'transparent',
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    color: tokens.colorNeutralForeground1,
    padding: 0,
    margin: 0,

    '::placeholder': {
      color: tokens.colorNeutralForeground4,
    },

    ':disabled': {
      cursor: 'not-allowed',
      color: tokens.colorNeutralForegroundDisabled,
    },
  },

  /** Icons container on the right side of tag input */
  tagInputIcons: {
    display: 'flex',
    alignItems: 'center',
    gap: '2px',
    flexShrink: 0,
    marginLeft: 'auto',
  },

  /** Badge rendered inside the tag-input (Dynamics style) */
  inlineBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '2px 4px 2px 4px',
    backgroundColor: tokens.colorBrandBackground2,
    borderRadius: tokens.borderRadiusMedium,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    maxWidth: '180px',
    flexShrink: 0,
  },

  /** Single-select rest state should consume the available field width before truncating. */
  inlineBadgeSingle: {
    maxWidth: '100%',
    flexShrink: 1,
  },

  /** Entity icon inside the inline badge */
  inlineBadgeIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '16px',
    height: '16px',
    flexShrink: 0,
    fontSize: '14px',
    color: tokens.colorBrandForeground1,
  },

  /** Badge text - shown in link color */
  inlineBadgeText: {
    color: tokens.colorBrandForeground1,
    cursor: 'pointer',
    flex: '1 1 auto',
    minWidth: 0,
    ':hover': {
      textDecorationLine: 'underline',
    },
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontWeight: tokens.fontWeightRegular,
  },

  /** Opt-out of the link treatment via recordLinkAppearance={false} */
  inlineBadgeTextPlain: {
    color: tokens.colorNeutralForeground1,
    cursor: 'default',
    ':hover': {
      textDecorationLine: 'none',
    },
  },

  /** Dismiss button inside the inline badge */
  inlineBadgeDismiss: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '16px',
    height: '16px',
    padding: 0,
    border: 'none',
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: 'transparent',
    cursor: 'pointer',
    color: tokens.colorBrandForeground1,
    flexShrink: 0,

    ':hover': {
      backgroundColor: tokens.colorNeutralBackground1Hover,
      color: tokens.colorBrandForeground1,
    },
  },

  /**
   * At rest with a record selected, Dynamics renders the value as a link rather than
   * plain input text - it doubles as the affordance for opening the record.
   */
  inputSelectedText: {
    color: tokens.colorBrandForeground1,
    cursor: 'pointer',
    ':hover': {
      textDecorationLine: 'underline',
    },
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
    boxShadow: tokens.shadow2,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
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

  optionsList: {
    display: 'flex',
    flexDirection: 'column',
    padding: '4px',
    gap: '2px',
  },

  option: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'flex-start',
    boxSizing: 'border-box',
    paddingTop: '6px',
    paddingBottom: '6px',
    paddingLeft: '12px',
    paddingRight: '8px',
    cursor: 'pointer',
    borderRadius: tokens.borderRadiusNone,
    backgroundColor: 'transparent',
    border: 'none',
    width: '100%',
    overflow: 'hidden',
    textAlign: 'left',
    gap: '10px',
    minHeight: '40px',

    '&:hover': {
      backgroundColor: tokens.colorNeutralBackground1Hover,
    },

    '&:focus': {
      backgroundColor: tokens.colorNeutralBackground1Hover,
      outline: `2px solid ${tokens.colorBrandStroke1}`,
      outlineOffset: '-2px',
    },
  },

  optionIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '24px',
    height: '24px',
    fontSize: '20px',
    flexShrink: 0,
    color: tokens.colorNeutralForeground1,
    marginTop: '0px', // Centered on single text row
  },

  optionIconWithSecondary: {
    marginTop: '6px', // Centered between text + secondaryText rows
  },

  optionContent: {
    display: 'flex',
    flexDirection: 'column',
    flex: '1 1 auto',
    minWidth: 0,
    gap: '2px',
  },

  optionExpandButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '24px',
    height: '24px',
    marginLeft: 'auto',
    marginTop: '2px',
    flexShrink: 0,
    cursor: 'pointer',
    borderRadius: tokens.borderRadiusSmall,
    backgroundColor: 'transparent',
    border: 'none',
    color: tokens.colorNeutralForeground3,
    transition: 'transform 0.2s ease',

    '&:hover': {
      backgroundColor: tokens.colorNeutralBackground1Hover,
      color: tokens.colorNeutralForeground1,
    },
  },

  optionExpandButtonExpanded: {
    transform: 'rotate(180deg)',
  },

  /** Chevron and indent of a hierarchical row; the indent itself is an inline margin. */
  treeToggle: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '20px',
    height: '20px',
    flexShrink: 0,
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
    backgroundColor: tokens.colorNeutralBackground1Hover,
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
    color: tokens.colorNeutralForeground2,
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

  // Left-aligned body text, as a native Dynamics lookup's "No records found."
  noResults: {
    padding: '12px',
    color: tokens.colorNeutralForeground1,
    fontSize: tokens.fontSizeBase300,
  },

  headerWrapper: {
    padding: '2px',
    backgroundColor: tokens.colorNeutralBackground1,
  },

  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: tokens.borderRadiusMedium,
    padding: '6px 12px',
    minHeight: '24px',
    // Plain grey, as the "Results from:" bar of a native Dynamics lookup
    backgroundColor: tokens.colorNeutralBackground3,
    gap: '8px',
  },

  // The divider runs the full width of the dropdown, as in a native Dynamics lookup
  footerWrapper: {
    backgroundColor: tokens.colorNeutralBackground1,
  },

  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '4px 8px',
    minHeight: '32px',
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    fontSize: tokens.fontSizeBase300,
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
