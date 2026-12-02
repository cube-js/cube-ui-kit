import { tasty } from '@tenphi/tasty';
import { memo } from 'react';

import { CubeIconProps, Icon } from './Icon';

import type { Side } from '../components/Layout/LayoutContext';

const SidebarIconElement = tasty(Icon, {
  styles: {
    // The panel's bar. Open, it is a block the size of its `rect`; closed, it
    // shrinks across to a line as wide as the frame's stroke (`5` is the
    // rect's width). It grows from the frame's edge, as the panel slides in.
    Bar: {
      transformBox: 'fill-box',
      transformOrigin: 'left center',
      scale: {
        '': '($stroke-width / 5) 1',
        open: '1',
      },
      // The slide of `Layout.Panel`, so the bar keeps pace with the panel.
      transition: 'scale $transition ease-out',
    },
  },
});

// The bar is drawn for a left panel and turned to the other sides.
const ROTATION: Record<Side, number> = {
  left: 0,
  top: 90,
  right: 180,
  bottom: 270,
};

export interface SidebarIconProps extends Omit<CubeIconProps, 'children'> {
  /**
   * The side of the layout the panel is on.
   * @default 'left'
   */
  side?: Side;
  /**
   * Whether the panel is open. Open, the bar inside the frame grows from a
   * line into a block, with the panel's transition.
   * @default false
   */
  isOpen?: boolean;
}

/**
 * Tabler's `layout-sidebar` frame with a bar on the panel's side that grows
 * as the panel opens. It animates itself, so `Button` and `IconSwitch` keep
 * it in place instead of fading to another icon.
 */
export const SidebarIcon = memo(function SidebarIcon(props: SidebarIconProps) {
  const { side = 'left', isOpen = false, mods, ...iconProps } = props;

  return (
    <SidebarIconElement
      qa="SidebarIcon"
      aria-hidden="true"
      {...iconProps}
      mods={{ open: isOpen, ...mods }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <g transform={`rotate(${ROTATION[side]} 12 12)`}>
          <rect
            data-element="Bar"
            x="6.5"
            y="6.5"
            width="5"
            height="11"
            rx="1"
            fill="currentColor"
            stroke="none"
          />
        </g>
      </svg>
    </SidebarIconElement>
  );
});

// `Button` and `Item` key an icon by its name: the same key keeps this icon
// in place while its props change, and another icon still cross-fades.
SidebarIcon.displayName = 'SidebarIcon';
