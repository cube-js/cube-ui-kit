import { FocusableRef } from '@react-types/shared';
import { tasty } from '@tenphi/tasty';
import { forwardRef } from 'react';

import { CubeItemButtonProps, ItemButton } from '../ItemButton/ItemButton';

import { useOptionalTabsContext } from './TabsContext';

import type { TabSize } from './types';

// =============================================================================
// Types
// =============================================================================

export interface CubeTabsActionProps extends Omit<
  CubeItemButtonProps,
  'size' | 'shape'
> {
  /**
   * Size of the action button.
   * When used inside Tabs prefix/suffix, inherits from Tabs size by default.
   */
  size?: TabSize;
}

// =============================================================================
// Styled Component
// =============================================================================

const TabsActionElement = tasty(ItemButton, {
  styles: {
    border: {
      'type=clear': 0,
      'type=clear & tabs-type-file & !:first-child & !tabs-vertical': 'left',
      'type=clear & tabs-type-file & !:first-child & tabs-vertical': 'top',
    },
    // A file strip's clear buttons are square, as its tabs are. Elsewhere the
    // action keeps a plain button's default radius.
    radius: {
      'type=clear & tabs-type-file': 0,
    },
  },
});

// =============================================================================
// Component
// =============================================================================

/**
 * Action button designed for the Tabs prefix/suffix slots.
 *
 * An `outline` button in `default` and `chip` strips, `clear` in the others.
 * It keeps a button's default radius, like the tab picker trigger, except a
 * `clear` action in a `file` strip: that one is square, and several placed
 * together are divided by a line using CSS :not(:first-child) border styling.
 *
 * Inherits size from the parent Tabs component when used inside prefix/suffix slots.
 *
 * @example
 * <Tabs suffix={<Tabs.Action icon={<PlusIcon />} onPress={handleAdd} />}>
 *   <Tab key="tab1" title="Tab 1">Content</Tab>
 * </Tabs>
 *
 * @example
 * // Multiple actions in a file strip, divided by a line
 * <Tabs
 *   type="file"
 *   suffix={
 *     <>
 *       <Tabs.Action icon={<PlusIcon />} onPress={handleAdd} />
 *       <Tabs.Action icon={<SettingsIcon />} onPress={handleSettings} />
 *     </>
 *   }
 * >
 *   <Tab key="tab1" title="Tab 1">Content</Tab>
 * </Tabs>
 */
export const TabsAction = forwardRef(function TabsAction(
  props: CubeTabsActionProps,
  ref: FocusableRef<HTMLElement>,
) {
  const { size, mods, type, ...rest } = props;

  // Get size, type, and placement from context if available (when used inside Tabs)
  const tabsContext = useOptionalTabsContext();
  const effectiveSize = size ?? tabsContext?.size ?? 'medium';
  const tabsType = tabsContext?.type ?? 'default';
  const tabsPlacement = tabsContext?.placement ?? 'top';
  const tabsVertical = tabsPlacement === 'left' || tabsPlacement === 'right';

  const combinedMods = {
    'tabs-type-file': tabsType === 'file',
    'tabs-vertical': tabsVertical,
    ...mods,
  };

  return (
    <TabsActionElement
      ref={ref}
      type={
        type ??
        (tabsType === 'default' || tabsType === 'chip' ? 'outline' : 'clear')
      }
      size={effectiveSize}
      mods={combinedMods}
      {...rest}
    />
  );
});
