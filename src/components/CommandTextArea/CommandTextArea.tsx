import {
  KeyboardEvent as AriaKeyboardEvent,
  Collection,
  Key,
  Node,
} from '@react-types/shared';
import React, {
  ForwardedRef,
  forwardRef,
  ReactElement,
  ReactNode,
  RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AriaTextFieldProps, useFilter, useTextField } from 'react-aria';
import { Section as BaseSection, useListState } from 'react-stately';

import { useCombinedRefs } from '../../hooks/use-combined-refs';
import { useEvent } from '../../hooks/use-event';
import { chain } from '../../utils/chain';
import { isItemDisabled } from '../../utils/disabled-behavior';
import { mergeProps } from '../../utils/merge-props';
import {
  castNullableStringValue,
  WithNullableValue,
} from '../../utils/nullable-value';
import {
  isComposingKey,
  withOverlayKeys,
} from '../../utils/overlay-key-propagation';
import { generateRandomId } from '../../utils/random';
import { CollectionItem as Item } from '../CollectionItem/CollectionItem';
import { useFieldProps } from '../Form/use-field/use-field-props';
import { getListBoxOptionId } from '../ListBox/option-id';
import {
  collectVisibleKeys,
  filterCollectionNodes,
  getEdgeVisibleKey,
  getFirstSelectableKey,
  getNextVisibleKey,
  ListStateLike,
  markKeyboardFocus,
  TextFilterFn,
} from '../ListBoxPopover/list-navigation';
import { ListBoxPopover } from '../ListBoxPopover/ListBoxPopover';
import { useCompositeFocus } from '../ListBoxPopover/use-composite-focus';
import {
  CubeTextInputBaseProps,
  TextInputBase,
} from '../TextInput/TextInputBase';
import { useAutoSizeTextArea } from '../TextInput/use-auto-size-text-area';

import { useCaretAnchor } from './use-caret-anchor';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** A single trigger character with optional placement constraint. */
export interface CommandTrigger {
  /** The character that opens the autocomplete (e.g. `/` or `@`). */
  char: string;
  /**
   * When true, the trigger token must start at the beginning of the line the
   * caret is on (right after a newline, or at the very start of the input) —
   * i.e. line-scoped slash commands. When false, the token may appear after
   * any whitespace, anywhere in the text (Slack/Notion-style).
   */
  atLineStart?: boolean;
}

/** Result of scanning the textarea for an active trigger token. */
export interface ActiveToken {
  /** The matched trigger descriptor. */
  trigger: CommandTrigger;
  /** The active token text, INCLUDING the trigger char (e.g. `/cle`). */
  token: string;
  /** Inclusive start index of the token in the textarea value. */
  start: number;
  /** Exclusive end index of the token (caret position while typing). */
  end: number;
}

export type CommandTextAreaFilterFn = TextFilterFn;

export interface CubeCommandTextAreaProps<T> extends Omit<
  CubeTextInputBaseProps,
  'children' | 'multiLine' | 'onFocus' | 'onBlur' | 'validate'
> {
  onFocus?: () => void;
  onBlur?: Parameters<typeof useCompositeFocus>[0]['onBlur'];
  validate?: AriaTextFieldProps<HTMLTextAreaElement>['validate'];
  /** Whether the textarea should resize to fit its content. */
  autoSize?: boolean;
  /** Max visible rows when `autoSize` is true. Defaults to 10. */
  maxRows?: number;
  /** Number of visible rows. Defaults to 3. */
  rows?: number;

  /** Command/option source (alternative to JSX children). */
  items?: Iterable<T>;
  /** Static items or a render function (same shape as ComboBox/ListBox). */
  children?: ReactNode | ((item: T) => ReactElement);
  /**
   * Triggers that open the autocomplete. Defaults to a single slash command
   * that must start at the beginning of the input.
   */
  triggers?: CommandTrigger[];
  /**
   * Custom filter. Pass `false` to disable internal filtering (server-side).
   */
  filter?: CommandTextAreaFilterFn | false;
  /**
   * Fired when the user picks a command (Enter/Tab/click). The option's
   * `textValue` is also inserted into the textarea regardless.
   *
   * `start` / `end` locate that insertion in the value handed to `onChange`, so
   * a consumer can anchor its own record to the picked item rather than
   * re-deriving the offset by searching the new value for the inserted text —
   * a search that cannot tell two occurrences apart when one option's text is a
   * prefix of another's.
   */
  onCommand?: (
    key: Key,
    item: {
      textValue: string;
      /** Index in the new value where the inserted text starts. */
      start: number;
      /** Index where it ends, excluding any inserted trailing space. */
      end: number;
      [k: string]: any;
    },
  ) => void;
  /**
   * Fired when the command popover opens or closes. Lets a consumer with its own
   * `Enter` behaviour tell "pick the focused option" from "submit" without
   * reading `aria-expanded` off the DOM.
   */
  onOpenChange?: (isOpen: boolean) => void;
  /**
   * Fired when the active trigger token changes, with the component's own
   * caret-aware scan result — `null` once the caret leaves a token. Saves a
   * consumer running a second, approximate scan of the same value.
   */
  onActiveTokenChange?: (token: ActiveToken | null) => void;
  /** Insert a trailing space after the chosen command. Defaults to true. */
  insertSpaceAfter?: boolean;
  /** Keys of disabled options. */
  disabledKeys?: Iterable<Key>;
  /** Popover placement. Chat inputs usually want `top`. Defaults to `top`. */
  direction?: 'bottom' | 'top';
  /** Whether the popover should flip when overflowing. Defaults to true. */
  shouldFlip?: boolean;
  /** Offset between the textarea and the popover. */
  overlayOffset?: number;
  /** Padding between the popover and the viewport edge. */
  containerPadding?: number;

  // Refs
  /** Ref for the textarea element. */
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  /** Ref for the wrapper element (popover anchor). */
  wrapperRef?: RefObject<HTMLDivElement>;
  /** Ref for the popover overlay element. */
  popoverRef?: RefObject<HTMLDivElement>;
  /** Ref for the listbox element. */
  listBoxRef?: RefObject<HTMLDivElement>;
  /** Ref through which the internal list state is exposed. */
  listStateRef?: RefObject<ListStateLike | null>;

  // Style props
  overlayStyles?: any;
  listBoxStyles?: any;
  optionStyles?: any;
  sectionStyles?: any;
  headingStyles?: any;
  /** Space between options, in pixels. Defaults to a hairline (`$item-gap`, `1px`). */
  listGap?: number;
}

const DEFAULT_TRIGGERS: CommandTrigger[] = [{ char: '/', atLineStart: true }];

// ---------------------------------------------------------------------------
// Trigger parsing
// ---------------------------------------------------------------------------

/**
 * Inspect the textarea contents up to the caret and find the active trigger
 * token, if any. The token includes the trigger character and ends at the
 * caret (so it grows as the user types). A token ends at whitespace or the end
 * of the input.
 */
export function parseActiveToken(
  value: string,
  caret: number,
  triggers: CommandTrigger[],
): ActiveToken | null {
  if (!triggers.length) return null;
  const before = value.slice(0, caret);
  const after = value.slice(caret);

  for (const trigger of triggers) {
    const ch = trigger.char;
    if (trigger.atLineStart) {
      // Line-start command: the trigger char must sit at the start of the line
      // the caret is on (right after a newline, or at index 0), with no
      // whitespace between it and the caret. On a single-line input with no
      // newlines this is equivalent to "index 0 of the whole input".
      const lineStart = before.lastIndexOf('\n') + 1;
      const linePrefix = before.slice(lineStart);
      if (linePrefix[0] !== ch) continue;
      // No whitespace allowed within the token (after the trigger char).
      const wsIndex = linePrefix.slice(1).search(/\s/);
      if (wsIndex !== -1) continue;
      if (!linePrefix) continue;
      return { trigger, token: linePrefix, start: lineStart, end: caret };
    }

    // Caret-token mode: find the last trigger char that begins a token at or
    // after a line start / whitespace boundary, with no whitespace between it
    // and the caret.
    const match = /(?:^|\s)([\S]+)$/.exec(before);
    if (!match) continue;
    const candidate = match[1];
    if (candidate[0] !== ch) continue;
    // Ensure the token hasn't already been closed by whitespace after caret.
    // (If there's non-whitespace after the caret, the user is mid-token.)
    const start = caret - candidate.length;
    // If immediately after the caret there's whitespace (or end), the token is
    // "complete" — still offer completions as long as the caret sits on the
    // token. We accept it.
    void after;
    return { trigger, token: candidate, start, end: caret };
  }

  return null;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function CommandTextArea<T extends object>(
  props: WithNullableValue<CubeCommandTextAreaProps<T>>,
  ref: ForwardedRef<HTMLElement>,
) {
  props = castNullableStringValue(props);
  props = useFieldProps(props, {
    defaultValidationTrigger: 'onBlur',
    valuePropsMapper: ({ value, onChange }) => ({
      onChange,
      value: value?.toString() ?? '',
    }),
  });

  let {
    qa,
    autoSize = false,
    isDisabled = false,
    isReadOnly = false,
    isRequired = false,
    onChange,
    maxRows = 10,
    rows = 3,
    labelProps: userLabelProps,
    inputProps: userInputProps,
    inputRef: propsInputRef,
    value,
    defaultValue,
    placeholder,
    // command props
    items,
    children: renderChildren,
    triggers = DEFAULT_TRIGGERS,
    filter,
    onCommand,
    onOpenChange,
    onActiveTokenChange,
    insertSpaceAfter = true,
    disabledKeys,
    direction = 'top',
    shouldFlip = true,
    overlayOffset = 8,
    containerPadding = 8,
    overlayStyles,
    listBoxStyles,
    optionStyles,
    sectionStyles,
    headingStyles,
    listGap,
    wrapperRef: propsWrapperRef,
    popoverRef: propsPopoverRef,
    listBoxRef: propsListBoxRef,
    listStateRef: propsListStateRef,
    onKeyDown,
    onFocus,
    onBlur,
    // The form instance, not the DOM `form` id `useTextField` forwards.
    form,
    ...otherProps
  } = props;

  rows = Math.max(rows, 1);
  maxRows = Math.max(maxRows, rows);

  // ---- refs -------------------------------------------------------------
  const localInputRef = useRef<HTMLTextAreaElement>(null);
  const inputRef = (propsInputRef ??
    localInputRef) as RefObject<HTMLTextAreaElement>;
  const wrapperRef = useCombinedRefs<HTMLDivElement>(propsWrapperRef);
  const popoverRef = useCombinedRefs<HTMLDivElement>(propsPopoverRef);
  const listBoxRef = useCombinedRefs<HTMLDivElement>(propsListBoxRef);
  const localListStateRef = useRef<ListStateLike | null>(null);
  const listStateRef = (propsListStateRef ??
    localListStateRef) as RefObject<ListStateLike | null>;

  const commandTextAreaId = useMemo(() => generateRandomId(), []);

  // ---- controlled / uncontrolled value ----------------------------------
  // When no `value` is provided (standalone, no form), track the text
  // internally so trigger detection and commit still work.
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<string>(
    (value as string) ?? (defaultValue as string) ?? '',
  );
  const effectiveValue: string = isControlled
    ? (value as string)
    : internalValue;
  const handleChange = useEvent((next: string) => {
    if (!isControlled) setInternalValue(next);
    onChange?.(next);
  });

  // ---- children / items normalization -----------------------------------
  let children: ReactNode = renderChildren as ReactNode;
  const renderFn = renderChildren as unknown;
  if (items && typeof renderFn === 'function') {
    const itemsArray = Array.from(items as Iterable<any>);
    children = itemsArray.map((item, idx) => {
      const rendered = (renderFn as (it: any) => ReactNode)(item);
      if (
        React.isValidElement(rendered) &&
        (rendered as ReactElement).key == null
      ) {
        return React.cloneElement(rendered as ReactElement, {
          key: (rendered as any)?.key ?? item?.key ?? idx,
        });
      }
      return rendered as ReactNode;
    });
  }

  // ---- caret tracking ---------------------------------------------------
  // The caret drives trigger detection. We keep it in state so a caret move
  // (arrow keys without typing) re-renders and recomputes the active token.
  const [caret, setCaret] = useState(() => effectiveValue.length);
  const syncCaret = useEvent(() => {
    const el = inputRef.current;
    if (!el) return;
    setCaret(el.selectionStart ?? el.value.length);
  });

  // ---- trigger detection ------------------------------------------------
  const activeToken = useMemo(
    () =>
      parseActiveToken(
        effectiveValue,
        Math.min(caret, effectiveValue.length),
        triggers,
      ),
    [effectiveValue, caret, triggers],
  );

  // The active token includes the trigger char (e.g. `/co`). Strip it before
  // filtering so the query is matched against the meaningful text — this lets
  // options match by their label/description (which don't contain the trigger
  // char) as well as by their `textValue`.
  const term = useMemo(() => {
    if (!activeToken) return '';
    const { token, trigger } = activeToken;
    return token.startsWith(trigger.char)
      ? token.slice(trigger.char.length)
      : token;
  }, [activeToken]);

  // ---- filtering --------------------------------------------------------
  const { contains } = useFilter({ sensitivity: 'base' });
  const textFilterFn = useMemo<CommandTextAreaFilterFn>(
    () => (filter === false ? () => true : filter || contains),
    [filter, contains],
  );

  // Local collection used to read option textValues and to count matches.
  const localCollectionState = useListState({
    children: children as any,
    items: items as any,
    selectionMode: 'none',
  });

  const filterFn = useCallback(
    (nodes: Iterable<any>) =>
      filterCollectionNodes(nodes, term, textFilterFn, {
        matchExtraFields: true,
      }),
    [term, textFilterFn],
  );

  // Keys of the currently visible (filtered) options, in display order.
  // Derived from our own local collection + filter (rather than the ListBox's
  // exposed state ref) so it is always in sync with the current token — the
  // ListBox's `stateRef.collection` can momentarily lag by a render right after
  // the token narrows, which would otherwise leave virtual focus on (and commit)
  // an option that is no longer visible.
  // A disabled option is visible too: the list opens on it, and the arrow keys
  // reach it. `selectableKeys` are the ones a commit or the list's own
  // highlight can land on.
  const disabledKeySet = useMemo(
    () => new Set<Key>(disabledKeys ?? []),
    [disabledKeys],
  );
  const visibleFilteredKeys = useMemo<Key[]>(() => {
    if (!activeToken) return [];
    const keys: Key[] = [];
    collectVisibleKeys(filterFn(localCollectionState.collection), keys);
    return keys;
  }, [activeToken, filterFn, localCollectionState.collection]);
  const selectableKeys = useMemo<Key[]>(
    () =>
      visibleFilteredKeys.filter(
        (key) =>
          !isItemDisabled(
            {
              collection: localCollectionState.collection,
              disabledKeys: disabledKeySet,
            },
            key,
          ),
      ),
    [visibleFilteredKeys, localCollectionState.collection, disabledKeySet],
  );

  // ---- dismiss handling (Escape keeps the text but hides the popover) ---
  const [dismissedToken, setDismissedToken] = useState<string | null>(null);
  // Bumped whenever we move the virtual focus so the textarea's
  // `aria-activedescendant` (read from the ListBox's stateRef at render time)
  // stays in sync — the ListBox's own state update does not re-render us.
  const [, setFocusTick] = useState(0);
  const bumpFocus = useEvent(() => setFocusTick((t) => t + 1));
  // Reset dismissal whenever the active token changes (user typed/backspaced).
  useEffect(() => {
    setDismissedToken((prev) =>
      prev != null && activeToken?.token !== prev ? null : prev,
    );
  }, [activeToken?.token]);

  const isCommandMode = !!activeToken && activeToken.token !== dismissedToken;
  const shouldShowPopover = isCommandMode && visibleFilteredKeys.length > 0;

  // ---- reporting open state / active token to the consumer --------------
  // Both are already computed here; without these a consumer with its own
  // `Enter` handling has to read `aria-expanded` off the DOM and run a second,
  // approximate copy of the scan above — neither of which is a contract.
  // Seeded with the closed / no-token defaults so mounting in that state is not
  // reported as a change, while mounting with a `value` that already holds a
  // token is.
  const notifiedOpenRef = useRef(false);

  useEffect(() => {
    if (notifiedOpenRef.current === shouldShowPopover) return;

    notifiedOpenRef.current = shouldShowPopover;
    onOpenChange?.(shouldShowPopover);
  }, [shouldShowPopover, onOpenChange]);

  // `activeToken` is a fresh object on every value/caret change, so compare the
  // content rather than the identity — otherwise a consumer is re-notified for
  // a token that has not actually moved.
  const activeTokenSignature = activeToken
    ? `${activeToken.trigger.char}\u0000${activeToken.token}\u0000${activeToken.start}\u0000${activeToken.end}`
    : null;
  const notifiedTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (notifiedTokenRef.current === activeTokenSignature) return;

    notifiedTokenRef.current = activeTokenSignature;
    onActiveTokenChange?.(activeToken ?? null);
    // `activeToken` is intentionally not a dependency: the signature above is
    // its value-identity, and depending on the object would re-run this on every
    // keystroke that leaves the token unchanged.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- depends on the token signature, not the object, see above
  }, [activeTokenSignature, onActiveTokenChange]);

  // ---- caret-anchored popover ------------------------------------------
  // A zero-size element positioned at the caret (both axes) drives the
  // popover's geometry; the wrapper remains the dismiss/outside-click trigger.
  const { anchorRef: caretAnchorRef, positionApiRef } = useCaretAnchor({
    inputRef: inputRef as RefObject<HTMLTextAreaElement>,
    wrapperRef: wrapperRef as RefObject<HTMLElement>,
    caret,
    value: effectiveValue,
    isActive: shouldShowPopover,
  });

  // ---- height autosize (shared with TextArea) ---------------------------
  const adjustHeight = useAutoSizeTextArea({
    inputRef,
    autoSize,
    rows,
    maxRows,
    value: effectiveValue,
  });

  // ---- useTextField (ARIA wiring for the textarea) ----------------------
  let { labelProps, inputProps } = useTextField(
    {
      ...otherProps,
      value: effectiveValue,
      placeholder,
      isDisabled,
      isReadOnly,
      isRequired,
      onChange: chain(handleChange, adjustHeight),
      inputElementType: 'textarea',
    } as any,
    inputRef as any,
  );

  const mergedLabelProps = mergeProps(labelProps, userLabelProps);

  const useEnvironmentalEffect =
    typeof window !== 'undefined' ? useLayoutEffect : useEffect;

  // ---- caret restore after commit --------------------------------------
  const pendingCaretRef = useRef<number | null>(null);
  useEnvironmentalEffect(() => {
    const el = inputRef.current;
    if (!el) return;

    if (pendingCaretRef.current != null) {
      // Restore caret after we programmatically inserted a command.
      const pos = pendingCaretRef.current;
      pendingCaretRef.current = null;
      el.focus();
      el.setSelectionRange(pos, pos);
      setCaret(pos);
      return;
    }

    // The value changed without our own commit (controlled update from
    // outside, form reset, or defaultValue seeding). Resync the caret from
    // the DOM selection so trigger parsing works off a valid index instead of
    // a stale one. We intentionally do not steal focus here.
    const domCaret = el.selectionStart ?? el.value.length;
    setCaret((prev) => (prev === domCaret ? prev : domCaret));
  }, [effectiveValue]);

  // ---- helpers ----------------------------------------------------------
  const getItemTextValue = useCallback(
    (key: Key): string => {
      const item = localCollectionState?.collection?.getItem(key);
      return item?.textValue || String(key);
    },
    [localCollectionState?.collection],
  );

  // ---- commit (insert the chosen option's literal value) ---------------
  const commit = useEvent((key: Key) => {
    const listState = listStateRef.current;
    // A disabled option the arrow keys reached inserts nothing.
    if (visibleFilteredKeys.includes(key) && !selectableKeys.includes(key)) {
      return;
    }
    // Guard against committing a stale key that has been filtered out of the
    // visible list (e.g. the token was narrowed after focus landed on it).
    // Fall back to the first still-visible option so the inserted command
    // always matches what the user can see.
    if (selectableKeys.length > 0 && !selectableKeys.includes(key)) {
      key = selectableKeys[0];
    }
    const textValue = getItemTextValue(key);
    const token = activeToken;
    const el = inputRef.current;

    // Where the inserted text lands in the new value. Both branches below
    // already compute this to place the caret; it is reported through
    // `onCommand` instead of being thrown away. `end` excludes the trailing
    // space, which is padding around the insertion rather than part of it.
    let start = Math.min(caret, effectiveValue.length);

    if (token) {
      const next =
        effectiveValue.slice(0, token.start) +
        textValue +
        (insertSpaceAfter ? ' ' : '') +
        effectiveValue.slice(token.end);
      const caretPos =
        token.start + textValue.length + (insertSpaceAfter ? 1 : 0);
      start = token.start;
      pendingCaretRef.current = caretPos;
      handleChange(next);
      // If controlled, caret is restored by the effect above; if not, set now.
      if (el) {
        el.focus();
        try {
          el.setSelectionRange(caretPos, caretPos);
        } catch {
          /* noop */
        }
      }
    } else if (el) {
      // Fallback: insert at caret.
      const selectionStart = el.selectionStart ?? effectiveValue.length;
      const selectionEnd = el.selectionEnd ?? effectiveValue.length;
      const next =
        effectiveValue.slice(0, selectionStart) +
        textValue +
        (insertSpaceAfter ? ' ' : '') +
        effectiveValue.slice(selectionEnd);
      const caretPos =
        selectionStart + textValue.length + (insertSpaceAfter ? 1 : 0);
      start = selectionStart;
      pendingCaretRef.current = caretPos;
      handleChange(next);
    }

    setDismissedToken(null);
    onCommand?.(key, {
      textValue,
      ...((
        listState?.collection as Collection<Node<unknown>> | undefined
      )?.getItem(key)?.props ?? {}),
      // After the item's own props: the range is the component's measurement of
      // what it just did, so an item that happens to carry a `start`/`end` prop
      // must not shadow it.
      start,
      end: start + textValue.length,
    });
  });

  // ---- keyboard navigation (only while the popover is open) -------------
  const onKeyDownHandler = useCallback(
    (e: AriaKeyboardEvent) => {
      onKeyDown?.(e);
      if (e.defaultPrevented) return;
      // The text is unfinished while an IME composes: its keys are the IME's.
      if (isComposingKey(e)) return;

      if (!shouldShowPopover) {
        // While not in command mode, the textarea behaves normally; but clear
        // any dismissal when the user edits.
        return;
      }

      const listState = listStateRef.current;

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!listState) return;
        e.preventDefault();
        const nextKey = getNextVisibleKey(
          listState,
          e.key === 'ArrowDown' ? 1 : -1,
        );
        if (nextKey != null) {
          markKeyboardFocus(listState);
          listState.selectionManager.setFocusedKey(nextKey);
          listState.scrollToFocusedOption?.();
          bumpFocus();
        }
      } else if (e.key === 'Home' || e.key === 'End') {
        if (!listState) return;
        e.preventDefault();
        const edgeKey = getEdgeVisibleKey(
          listState,
          e.key === 'Home' ? 'first' : 'last',
        );
        if (edgeKey != null) {
          markKeyboardFocus(listState);
          listState.selectionManager.setFocusedKey(edgeKey);
          listState.scrollToFocusedOption?.();
          bumpFocus();
        }
      } else if (e.key === 'Enter' || e.key === 'Tab') {
        if (!listState) return;
        const focused = listState.selectionManager.focusedKey;
        if (focused != null) {
          e.preventDefault();
          commit(focused);
        }
        // Otherwise pass through (newline / form submit / tab navigation).
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (activeToken) {
          setDismissedToken(activeToken.token);
        }
      }
    },
    [shouldShowPopover, activeToken, commit, onKeyDown, listStateRef],
  );

  // ---- initial focus on the first option when the popover opens ---------
  const focusInitAttemptsRef = useRef(0);
  useLayoutEffect(() => {
    if (!shouldShowPopover) return;
    focusInitAttemptsRef.current = 0;

    const tick = () => {
      if (!shouldShowPopover) return;
      const listState = listStateRef.current;
      if (!listState) {
        focusInitAttemptsRef.current += 1;
        if (focusInitAttemptsRef.current < 8) {
          requestAnimationFrame(tick);
        }
        return;
      }
      if (listState.selectionManager.focusedKey == null) {
        const first = getFirstSelectableKey(listState);
        if (first != null) {
          markKeyboardFocus(listState);
          listState.selectionManager.setFocusedKey(first);
          bumpFocus();
        }
      }
    };

    requestAnimationFrame(() => requestAnimationFrame(tick));
  }, [shouldShowPopover]);

  // ---- keep virtual focus valid as the filtered list narrows -----------
  // When the user narrows the token, the previously focused option may drop
  // out of the filtered list. Move focus to the first still-visible option so
  // the highlight and any Enter/Tab commit stay in sync with what's shown.
  useLayoutEffect(() => {
    if (!shouldShowPopover) return;
    const listState = listStateRef.current;
    if (!listState) return;

    // With no option to insert, nothing is highlighted.
    const focused = listState.selectionManager.focusedKey;
    if (focused == null || !visibleFilteredKeys.includes(focused)) {
      markKeyboardFocus(listState);
      listState.selectionManager.setFocusedKey(selectableKeys[0] ?? null);
      bumpFocus();
    }
  }, [visibleFilteredKeys, selectableKeys, shouldShowPopover]);

  // ---- composite focus (wrapper + portaled popover) ---------------------
  const { compositeFocusProps } = useCompositeFocus({
    wrapperRef: wrapperRef as RefObject<HTMLElement>,
    popoverRef: popoverRef as RefObject<HTMLElement>,
    onFocus,
    onBlur,
    isDisabled,
  });

  // ---- aria-activedescendant -------------------------------------------
  const focusedKey = listStateRef.current?.selectionManager.focusedKey ?? null;
  const listBoxId = `CommandTextAreaListBox-${commandTextAreaId}`;

  // ---- assemble input props ---------------------------------------------
  const commandInputProps = mergeProps(
    inputProps,
    {
      role: 'combobox',
      'aria-autocomplete': 'list',
      'aria-expanded': shouldShowPopover,
      'aria-haspopup': 'listbox',
      'aria-controls': shouldShowPopover ? listBoxId : undefined,
      'aria-activedescendant':
        shouldShowPopover && focusedKey != null
          ? getListBoxOptionId(listBoxId, focusedKey)
          : undefined,
      // A `Tab` that picked an option, or an `Escape` that closed the list, is
      // prevented and stays here: a surrounding dialog would otherwise move
      // focus on the `Tab` anyway. Unprevented ones go on to it.
      onKeyDown: withOverlayKeys(onKeyDownHandler),
      onSelect: syncCaret,
      onKeyUp: syncCaret,
      onClick: syncCaret,
      'data-input-type': 'command-textarea',
    },
    userInputProps,
  );

  // ---- render -----------------------------------------------------------
  const field = (
    <TextInputBase
      ref={ref as any}
      {...otherProps}
      multiLine
      qa={qa}
      inputRef={inputRef}
      wrapperRef={wrapperRef}
      wrapperProps={compositeFocusProps}
      labelProps={mergedLabelProps}
      inputProps={commandInputProps}
      isDisabled={isDisabled}
      isReadOnly={isReadOnly}
      isRequired={isRequired}
      rows={rows}
    />
  );

  return (
    <>
      {field}
      <ListBoxPopover
        isOpen={shouldShowPopover}
        triggerRef={wrapperRef as RefObject<HTMLElement>}
        positionTargetRef={caretAnchorRef as RefObject<Element | null>}
        positionApiRef={positionApiRef}
        popoverRef={popoverRef}
        listBoxRef={listBoxRef}
        direction={direction}
        shouldFlip={shouldFlip}
        overlayOffset={overlayOffset}
        containerPadding={containerPadding}
        listBoxId={listBoxId}
        // Anchored to the caret, the popover passes no `comboBoxWidth`: it is
        // not sized to the textarea.
        overlayStyles={overlayStyles}
        listBoxStyles={listBoxStyles}
        optionStyles={optionStyles}
        optionHighlight={term}
        sectionStyles={sectionStyles}
        headingStyles={headingStyles}
        listGap={listGap}
        isDisabled={isDisabled}
        disabledKeys={disabledKeys}
        items={items as any}
        listStateRef={listStateRef}
        ariaLabel={
          (props as any)['aria-label'] ||
          (typeof otherProps.label === 'string' ? otherProps.label : 'Commands')
        }
        compositeFocusProps={compositeFocusProps}
        filter={filterFn}
        onClose={() => {
          if (activeToken) setDismissedToken(activeToken.token);
        }}
        onSelectionChange={(selection) => {
          const key = Array.isArray(selection) ? selection[0] : selection;
          if (key != null) commit(key);
        }}
      >
        {children as any}
      </ListBoxPopover>
    </>
  );
}

const _CommandTextArea = forwardRef(CommandTextArea) as unknown as (<T>(
  props: CubeCommandTextAreaProps<T> & {
    ref?: ForwardedRef<HTMLElement>;
  },
) => ReactElement) & {
  Item: typeof Item;
  Section: typeof BaseSection;
};

Object.assign(_CommandTextArea, {
  Item,
  Section: BaseSection,
  displayName: 'CommandTextArea',
});

Object.defineProperty(_CommandTextArea, 'cubeInputType', {
  value: 'CommandTextArea',
  enumerable: false,
  configurable: false,
});

export { _CommandTextArea as CommandTextArea };
