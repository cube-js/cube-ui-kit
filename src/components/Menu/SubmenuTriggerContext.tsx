import React, { RefObject } from 'react';

export interface SubmenuTriggerContextValue {
  triggerRef: RefObject<HTMLElement | null>;
  isOpen?: boolean;
  isDisabled?: boolean;
  onPointerEnter?: (e: React.PointerEvent) => void;
  onPointerLeave?: (e: React.PointerEvent) => void;
  onBlur?: (e: React.FocusEvent) => void;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  onAction?: () => void;
  triggerProps?: any;
}

export const SubmenuTriggerContext =
  React.createContext<SubmenuTriggerContextValue | null>(null);

export function useSubmenuTriggerContext() {
  const context = React.useContext(SubmenuTriggerContext);
  if (!context) {
    throw new Error(
      'useSubmenuTriggerContext must be used within a SubmenuTriggerContext.Provider',
    );
  }
  return context;
}
