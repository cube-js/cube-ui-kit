import { BaseProps, mergeStyles, tasty } from '@tenphi/tasty';
import {
  ComponentProps,
  forwardRef,
  HTMLAttributes,
  ReactNode,
  RefObject,
} from 'react';

import { CheckIcon } from '../../icons/CheckIcon';
import { LoadingIcon } from '../../icons/LoadingIcon';
import { useItemActionContext } from '../../providers/ItemActionContext';
import {
  CURRENT_CLEAR_STYLES,
  CURRENT_OUTLINE_STYLES,
  CURRENT_PRIMARY_STYLES,
  DANGER_CLEAR_STYLES,
  DANGER_OUTLINE_STYLES,
  DANGER_PRIMARY_STYLES,
  DEFAULT_CLEAR_STYLES,
  DEFAULT_OUTLINE_STYLES,
  DEFAULT_PRIMARY_STYLES,
  ITEM_ACTION_BASE_STYLES,
  SPECIAL_CLEAR_STYLES,
  SPECIAL_OUTLINE_STYLES,
  SPECIAL_PRIMARY_STYLES,
  SUCCESS_CLEAR_STYLES,
  SUCCESS_OUTLINE_STYLES,
  SUCCESS_PRIMARY_STYLES,
} from '../../themes/item-themes';
import { mergeTooltipFocusProps } from '../Tooltip/split-trigger-props';
import { TooltipProvider } from '../Tooltip/TooltipProvider';

export interface CubeItemBadgeProps extends BaseProps {
  icon?: ReactNode | 'checkmark';
  children?: ReactNode;
  isLoading?: boolean;
  isSelected?: boolean;
  type?: 'primary' | 'outline' | 'clear' | (string & {});
  theme?:
    'current' | 'default' | 'danger' | 'success' | 'special' | (string & {});
  tooltip?:
    | string
    | (Omit<ComponentProps<typeof TooltipProvider>, 'children'> & {
        title?: ReactNode;
      });
}

type ItemBadgeVariant =
  // Inherited-color theme — see the CURRENT THEME section of `item-themes`.
  | 'current.primary'
  | 'current.outline'
  | 'current.clear'
  | 'default.primary'
  | 'default.outline'
  | 'default.clear'
  | 'danger.primary'
  | 'danger.outline'
  | 'danger.clear'
  | 'success.primary'
  | 'success.outline'
  | 'success.clear'
  | 'special.primary'
  | 'special.outline'
  | 'special.clear';

const ItemBadgeElement = tasty({
  qa: 'ItemBadge',
  styles: mergeStyles(ITEM_ACTION_BASE_STYLES, {
    cursor: 'default',
    border: {
      // extend
      'type=primary': '#clear',
    },
  }),
  variants: {
    // Current theme — colors mixed from the inherited `currentcolor`. The
    // default `clear` flavour is borderless, so a badge does not put a resting
    // chip on every row.
    'current.primary': CURRENT_PRIMARY_STYLES,
    'current.outline': CURRENT_OUTLINE_STYLES,
    'current.clear': CURRENT_CLEAR_STYLES,

    // Default theme
    'default.primary': DEFAULT_PRIMARY_STYLES,
    'default.outline': DEFAULT_OUTLINE_STYLES,
    'default.clear': DEFAULT_CLEAR_STYLES,

    // Danger theme
    'danger.primary': DANGER_PRIMARY_STYLES,
    'danger.outline': DANGER_OUTLINE_STYLES,
    'danger.clear': DANGER_CLEAR_STYLES,

    // Success theme
    'success.primary': SUCCESS_PRIMARY_STYLES,
    'success.outline': SUCCESS_OUTLINE_STYLES,
    'success.clear': SUCCESS_CLEAR_STYLES,

    // Special theme
    'special.primary': SPECIAL_PRIMARY_STYLES,
    'special.outline': SPECIAL_OUTLINE_STYLES,
    'special.clear': SPECIAL_CLEAR_STYLES,
  },
});

export const ItemBadge = forwardRef<HTMLDivElement, CubeItemBadgeProps>(
  function ItemBadge(allProps, ref) {
    // `contextType` is read for its presence only — it marks "inside a row",
    // which drives the `context` mod below. It does not pick the variant any
    // more.
    const { type: contextType } = useItemActionContext();

    const {
      // See `ItemAction` for the full rationale: the `current` theme tracks the
      // host through `currentcolor`, so neither the row's `type` nor its `theme`
      // has to be mirrored from context, and a badge that names a theme is
      // asking to paint itself rather than match its host.
      type = 'clear',
      theme = 'current',
      icon,
      children,
      isLoading = false,
      isSelected = false,
      tooltip,
      mods,
      ...rest
    } = allProps;

    // Determine if we should show a checkmark
    const hasCheckmark = icon === 'checkmark';

    // Determine final icon (loading takes precedence)
    const finalIcon = isLoading ? (
      <LoadingIcon />
    ) : hasCheckmark ? (
      <CheckIcon />
    ) : (
      icon
    );

    // Determine if we should show tooltip (icon-only badges)
    const showTooltip = !children && tooltip;

    // Extract tooltip content and props
    const tooltipContent =
      typeof tooltip === 'string'
        ? tooltip
        : typeof tooltip === 'object' && tooltip.title
          ? tooltip.title
          : undefined;

    // Build modifiers. A badge with no tooltip takes no pointer in an actions
    // run, so a press on it reaches the row (see `ItemActionsWrapper`); one
    // with a tooltip keeps the pointer, which its tooltip needs for hover.
    const finalMods = {
      'pointer-transparent': !(showTooltip && tooltipContent),
      checkmark: hasCheckmark,
      selected: isSelected,
      loading: isLoading,
      'has-label': !!children,
      context: !!contextType,
      ...mods,
    };

    // An explicit label always wins; a tooltip only fills in the accessible
    // name when there isn't one. Rich tooltip content can't serve as a name, so
    // only plain strings are used here.
    const ariaLabel =
      rest['aria-label'] ||
      (typeof tooltip === 'string'
        ? tooltip
        : typeof tooltip === 'object' && typeof tooltip.title === 'string'
          ? tooltip.title
          : undefined);

    const { title: _title, ...tooltipProps } =
      typeof tooltip === 'object' ? tooltip : {};

    // A badge is never interactive, and screen readers ignore a name on an
    // element without a role. An icon-only badge with a name is exposed as an
    // image; a badge with a visible label reads as that label.
    const role = rest.role ?? (ariaLabel && !children ? 'img' : undefined);

    // The badge takes no focus of its own, so its tooltip opens on hover (a
    // plain `InfoBadge` adds a Tab stop). When the tooltip text is not already
    // the name, it describes the badge instead, so screen reader users get it
    // without a Tab stop on every badge. Rich tooltip content has no plain text
    // to put here.
    const ariaDescription =
      rest['aria-description'] ??
      (showTooltip &&
      typeof tooltipContent === 'string' &&
      tooltipContent !== ariaLabel
        ? tooltipContent
        : undefined);

    const finalType = type;

    // Render function that accepts tooltip trigger props and ref
    const renderBadge = (
      tooltipTriggerProps?: HTMLAttributes<HTMLElement>,
      tooltipRef?: RefObject<HTMLElement>,
    ) => {
      // Merge tooltip ref with component ref if provided
      const handleRef = (element: HTMLDivElement | null) => {
        // Set the component ref
        if (typeof ref === 'function') {
          ref(element);
        } else if (ref) {
          (ref as any).current = element;
        }
        // Set the tooltip ref
        if (tooltipRef) {
          (tooltipRef as any).current = element;
        }
      };

      return (
        <ItemBadgeElement
          ref={handleRef}
          variant={`${theme}.${finalType}` as ItemBadgeVariant}
          data-theme={theme}
          data-type={finalType}
          aria-label={ariaLabel}
          role={role}
          aria-description={ariaDescription}
          mods={finalMods}
          // The tooltip joins the badge's own description rather than
          // replacing it while open.
          {...mergeTooltipFocusProps(rest, tooltipTriggerProps)}
        >
          {finalIcon && <div data-element="Icon">{finalIcon}</div>}
          {children}
        </ItemBadgeElement>
      );
    };

    // Wrap with tooltip if needed
    if (showTooltip && tooltipContent) {
      return (
        <TooltipProvider title={tooltipContent} {...tooltipProps}>
          {(triggerProps, tooltipRef) => renderBadge(triggerProps, tooltipRef)}
        </TooltipProvider>
      );
    }

    return renderBadge();
  },
);

export type { CubeItemBadgeProps as ItemBadgeProps };
