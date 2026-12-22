import { IconList } from '@tabler/icons-react';

import { useI18n } from '../../i18n/use-i18n';
import { CloseIcon } from '../../icons/CloseIcon';
import { wrapIcon } from '../../icons/wrap-icon';
import { FilterPicker } from '../FilterPicker/FilterPicker';
import { ItemAction } from '../ItemAction/ItemAction';

import { POPOVER_PLACEMENT_BY_TABS_PLACEMENT } from './popover-placement';

import type { Styles } from '@tenphi/tasty';
import type { ParsedTab, TabPlacement, TabSize, TabType } from './types';

// A list, not `⋮`: each tab's own menu already uses `⋮` for "more actions".
const ListIcon = wrapIcon('ListIcon', <IconList />);

const NO_DIVIDER_STYLES: Styles = { border: 0 };
const DIVIDER_STYLES: Styles = { border: { '': 0, '!:first-child': 'left' } };
const VERTICAL_DIVIDER_STYLES: Styles = {
  border: { '': 0, '!:first-child': 'top' },
};

// =============================================================================
// Types
// =============================================================================

export interface TabPickerProps {
  /** Ordered list of parsed tabs to display in the picker */
  tabs: ParsedTab[];
  /** Currently selected tab key */
  selectedKey: string | null;
  /** Callback when a tab is selected from the picker */
  onSelect: (key: string) => void;
  /** Callback when a tab should be deleted. When provided, shows delete action on items. */
  onDelete?: (key: string) => void;
  /** Size of the picker trigger button */
  size?: TabSize;
  /** Type of the parent Tabs component: a `file` strip's trigger is square and divided */
  type?: TabType;
  /** Placement of the parent Tabs component (controls divider + popover placement) */
  placement?: TabPlacement;
  /** Enable drag-and-drop reordering of items in the picker dropdown */
  isReorderable?: boolean;
  /** Callback when items are reordered via drag-and-drop */
  onReorder?: (newOrder: string[]) => void;
}

// =============================================================================
// Component
// =============================================================================

/**
 * Tab picker component that displays a dropdown menu of all tabs.
 *
 * Used in the Tabs prefix or suffix area to provide quick navigation
 * to any tab without scrolling.
 */
export function TabPicker({
  tabs,
  selectedKey,
  onSelect,
  onDelete,
  size,
  type = 'default',
  placement = 'top',
  isReorderable,
  onReorder,
}: TabPickerProps) {
  const { t } = useI18n();
  const isDeletable = !!onDelete;
  const allTabsLabel = t('tabs.allTabs', 'All tabs');

  // Map TabSize to FilterPicker size (xsmall -> small)
  const pickerSize = size === 'xsmall' ? 'small' : size;

  // A file strip's buttons are square and divided by a line, as its tabs are.
  // Every other strip keeps a plain button's default radius.
  const isFileType = type === 'file';
  const isVertical = placement === 'left' || placement === 'right';

  return (
    <FilterPicker
      isBare
      // It switches tabs, so a read-only form around them doesn't lock it.
      isReadOnly={false}
      selectedKey={selectedKey}
      renderSummary={false}
      icon={<ListIcon />}
      rightIcon={null}
      shape={isFileType ? 'sharp' : undefined}
      type="clear"
      size={pickerSize}
      placement={POPOVER_PLACEMENT_BY_TABS_PLACEMENT[placement]}
      // Apply border to wrapper (FilterPickerWrapper) so :first-child evaluates
      // relative to Suffix container, not the internal DialogTrigger. The
      // divider side flips with the bar's orientation.
      styles={
        !isFileType
          ? NO_DIVIDER_STYLES
          : isVertical
            ? VERTICAL_DIVIDER_STYLES
            : DIVIDER_STYLES
      }
      triggerStyles={{ border: 0 }}
      aria-label={allTabsLabel}
      tooltip={allTabsLabel}
      // A disabled tab is a disabled option: choosing it must not activate it.
      disabledKeys={tabs.filter((tab) => tab.isDisabled).map((tab) => tab.key)}
      isReorderable={isReorderable}
      onReorder={onReorder}
      onSelectionChange={(key) => {
        if (key != null) {
          onSelect(String(key));
        }
      }}
    >
      {tabs.map((tab) => (
        <FilterPicker.Item
          key={tab.key}
          icon={tab.icon}
          tooltip={tab.tooltip}
          textValue={
            typeof tab.title === 'string' ? tab.title : String(tab.key)
          }
          autoHideActions={isDeletable}
          actions={
            isDeletable ? (
              <ItemAction
                icon={<CloseIcon />}
                aria-label={t('tabs.close', 'Close')}
                onPress={() => {
                  onDelete(tab.key);
                }}
              />
            ) : undefined
          }
        >
          {tab.title}
        </FilterPicker.Item>
      ))}
    </FilterPicker>
  );
}
