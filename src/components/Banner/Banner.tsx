import {
  IconAlertTriangle,
  IconCircleCheck,
  IconExclamationCircle,
  IconInfoCircle,
} from '@tabler/icons-react';
import { tasty } from '@tenphi/tasty';
import { ReactNode } from 'react';

import { useEvent } from '../../hooks/use-event';
import { useI18n } from '../../i18n/use-i18n';
import { Button, CubeButtonProps } from '../Button/Button';
import { CubeItemProps, Item } from '../Item/Item';
import { CubeItemActionProps } from '../ItemAction/ItemAction';

export type BannerTheme = 'danger' | 'warning' | 'note' | 'success';

// A banner's description always wraps, so it takes no `wrapDescription`, and
// its pinned zone holds its own dismiss button, so it takes no `pinnedActions`.
export type BannerProps = Omit<
  CubeItemProps,
  'type' | 'size' | 'theme' | 'wrapDescription' | 'pinnedActions'
> & {
  /**
   * The visual theme of the banner.
   * @default 'note'
   */
  theme?: BannerTheme;
  /**
   * When the `actions` move to a row of their own below the label and
   * description: on `@mobile` (a viewport narrower than 920px) by default, so
   * a phone shows the whole message. The dismiss button keeps the top-right
   * corner. Pass `false` to keep the actions at the end, or a condition such as
   * `'@(panel, w < 600px)'`.
   * @default true
   */
  actionsBelowState?: boolean | string;
  /**
   * Controls whether the banner can be dismissed by the user.
   * @default false
   */
  isDismissable?: boolean;
  /**
   * Callback fired when the dismiss button is clicked.
   */
  onDismiss?: () => void;
};

export type BannerActionProps = Omit<CubeItemActionProps, 'preset' | 'type'>;

export type BannerLinkProps = Omit<CubeButtonProps, 'type' | 'size' | 'color'>;

const DEFAULT_ICONS: Record<BannerTheme, ReactNode> = {
  // Decorative: the banner's text carries the message.
  danger: <IconExclamationCircle aria-hidden="true" />,
  warning: <IconAlertTriangle aria-hidden="true" />,
  note: <IconInfoCircle aria-hidden="true" />,
  success: <IconCircleCheck aria-hidden="true" />,
};

const BannerElement = tasty(Item, {
  styles: {
    width: '100%',
    // extend: a sharp banner is a strip across the page, so like a sharp
    // `Alert` it drops the border along with the radius
    border: {
      'shape=sharp': '0',
    },

    Description: {
      textOverflow: 'ellipsis / 2',
      whiteSpace: 'normal',
    },

    Actions: {
      gap: '1x',
    },
  },
});

// `current.outline` — the `current` theme on `Item.Action`, given the outlined
// shape rather than the borderless default.
//
// `current` is the right color source: a banner labels itself `#white` in both
// schemes (see `BannerLinkElement` and `*_PRIMARY_STYLES`), so the action mixes
// its border and label from that white (the chip fill is the exception, see
// below). That is what an action on a saturated surface should be: the banner
// carries the emphasis, the button just has to be findable.
//
// `outline` rather than `Item.Action`'s `clear` default because a banner action
// is a call to action, and `clear` paints nothing at rest — on a busy banner it
// reads as body text until hovered. The `#current.08` border is what makes it a
// button, which is why the old `border: '#clear'` override had to go: it was
// written when `outline` meant `note.outline` and friends, whose border is the
// opaque `#note-border` — a pale line built for a `#surface-2` chip on a light
// page and plainly wrong on a saturated banner. On the `current` theme the
// border IS the chip, and the faint fill cannot carry one alone.
//
// `type="primary"` is deliberately not used. It would fill with the inherited
// white and punch `#current-fill` out of it, which defaults to `#surface` —
// white in light mode, so the label would collapse into its own chip. A banner
// that wants a filled action has to set `#current-fill` to its own surface
// color; see `CURRENT_PRIMARY_STYLES` in `item-themes`.
//
// The chip darkens the banner instead of tinting it with `current`. The banner
// fills clear white by a hair (4.55-4.66:1 in light mode), so a white tint over
// them drops the white label below WCAG AA (3.9-4.4:1). Black at .06 / .1 /
// .14 keeps it at 5.0-6.6:1 at rest, hovered or focused, pressed or selected,
// in every theme and scheme. The `current` border still draws the button.
//
// Raised like a primary button, with `$banner-action-shadow`: the shadow falls
// on the banner's fill, which looks the same in light and dark, so it does too.
const BannerActionElement = tasty(Item.Action, {
  type: 'outline',
  styles: {
    preset: 't3m',
    fill: {
      '': '#black.06',
      'hovered | focused': '#black.1',
      pressed: '#black.14',
      selected: '#black.1',
      disabled: '#current.06',
    },
    shadow: '$banner-action-shadow',
  },
});

const BannerLinkElement = tasty(Button, {
  type: 'link',
  size: 'inline',
  styles: {
    color: '#white',
    textDecoration: 'underline',
  },
});

/**
 * Sub-component for action buttons within a Banner.
 * Automatically styled to match the banner's theme.
 */
export function BannerAction(props: BannerActionProps) {
  return <BannerActionElement {...props} />;
}

/**
 * Sub-component for inline links within Banner content.
 * Styled with white color and underline to stand out against the banner background.
 */
export function BannerLink(props: BannerLinkProps) {
  return <BannerLinkElement {...props} />;
}

/**
 * Banner displays prominent messages and notifications to users.
 * Supports different themes (danger, warning, note, success) with appropriate icons.
 * Use Banner.Action for action buttons and Banner.Link for inline links.
 */
export function Banner(props: BannerProps) {
  const { t } = useI18n();

  const {
    theme = 'note',
    isDismissable = false,
    onDismiss,
    icon,
    actionsBelowState = true,
    ...rest
  } = props;

  const onDismissEvent = useEvent(() => {
    onDismiss?.();
  });

  const defaultIcon = DEFAULT_ICONS[theme];

  return (
    <BannerElement
      qa="Banner"
      role="status"
      type="primary"
      theme={theme}
      size="large"
      icon={icon ?? defaultIcon}
      actionsBelowState={actionsBelowState}
      {...rest}
      // The dismiss button is pinned: it keeps the top-right corner when the
      // actions move below.
      pinnedActions={
        isDismissable ? (
          <Item.CloseAction
            tooltip={t('banner.hideBanner', 'Hide banner')}
            onPress={onDismissEvent}
          />
        ) : undefined
      }
    />
  );
}

Banner.Action = BannerAction;
Banner.Link = BannerLink;
