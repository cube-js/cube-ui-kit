import { createContext, ReactNode, useContext } from 'react';

import type {
  DraggableCollectionState,
  DroppableCollectionState,
  TabListState,
} from 'react-stately';
import type { CubeItemActionProps } from '../ItemAction/ItemAction';
import type { CubeMenuProps } from '../Menu';
import type { TabContextMenu, TabPlacement, TabSize, TabType } from './types';

// =============================================================================
// Context Value Interface
// =============================================================================

export interface TabsContextValue {
  /** Tab list state from React Stately */
  state: TabListState<object>;
  /**
   * The view of `state` the tab list navigates: it has no disabled keys.
   * React Aria names tabs and panels after it, so `useTab` and `useTabPanel`
   * take it. Read disabled keys from `state`.
   */
  listState: TabListState<object>;
  /** Parent-level type default */
  type: TabType;
  /** Parent-level size default */
  size?: TabSize;
  /** Where the tab bar sits relative to its panels */
  placement: TabPlacement;
  /** Parent-level autoHideActions default */
  autoHideActions?: boolean;
  /** Parent-level isEditable default */
  isEditable?: boolean;
  /** Parent-level menu default */
  menu?: ReactNode;
  /** Translated name of a tab's `⋮` and context menu, resolved once per list */
  menuLabel: string;
  /** Parent-level menuTriggerProps default */
  menuTriggerProps?: Partial<CubeItemActionProps>;
  /** Parent-level menuProps default */
  menuProps?: Partial<CubeMenuProps<object>>;
  /** Parent-level contextMenu default */
  contextMenu?: TabContextMenu;
  /** Callback when tab is deleted */
  onDelete?: (key: string) => void;
  /** Parent-level onAction callback */
  onAction?: (action: string, tabKey: string) => void;
  /** Drag state for reorderable tabs (undefined if not reorderable) */
  dragState?: DraggableCollectionState;
  /** Drop state for reorderable tabs (undefined if not reorderable) */
  dropState?: DroppableCollectionState;

  // Editing callbacks
  /** Current tab being edited (null if none) */
  editingKey: string | null;
  /** Start editing a tab */
  startEditing: (key: string, currentTitle: string) => void;
  /** Submit the current edit */
  submitEditing: (
    key: string,
    newTitle: string,
    tabOnTitleChange?: (title: string) => void,
  ) => void;
  /** Cancel the current edit */
  cancelEditing: () => void;
}

// =============================================================================
// Context
// =============================================================================

const TabsContext = createContext<TabsContextValue | null>(null);

TabsContext.displayName = 'TabsContext';

// =============================================================================
// Provider
// =============================================================================

export interface TabsProviderProps {
  value: TabsContextValue;
  children: ReactNode;
}

export function TabsProvider({ value, children }: TabsProviderProps) {
  return <TabsContext.Provider value={value}>{children}</TabsContext.Provider>;
}

// =============================================================================
// Hook
// =============================================================================

export function useTabsContext(): TabsContextValue {
  const context = useContext(TabsContext);

  if (!context) {
    throw new Error('useTabsContext must be used within a TabsProvider');
  }

  return context;
}

/**
 * Optional hook to get TabsContext value.
 * Returns null when used outside a TabsProvider (e.g., for TabsAction in standalone usage).
 */
export function useOptionalTabsContext(): TabsContextValue | null {
  return useContext(TabsContext);
}
