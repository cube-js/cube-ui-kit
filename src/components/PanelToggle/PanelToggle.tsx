import { FocusableRef, PressEvent } from '@react-types/shared';

import { useI18n } from '../../i18n/use-i18n';
import { SidebarIcon } from '../../icons/SidebarIcon';
import { Button, CubeButtonProps } from '../Button/Button';

import type { Side } from '../Layout/LayoutContext';

export interface CubePanelToggleProps extends Omit<
  CubeButtonProps,
  'icon' | 'rightIcon' | 'isSelected' | 'label' | 'to'
> {
  /**
   * The side of the layout the panel is on. The icon's bar sits on that side.
   * @default 'left'
   */
  side?: Side;
  /**
   * Whether the panel is open. Open, the icon's bar grows into a block, with
   * the panel's transition. Pass the panel's own `isOpen`.
   * @default false
   */
  isOpen?: boolean;
  /** Called with the opposite of `isOpen` when the button is pressed. */
  onOpenChange?: (isOpen: boolean) => void;
  ref?: FocusableRef<HTMLElement>;
}

/**
 * A button that opens and closes a panel, such as a `Layout.Panel`. Its icon
 * shows the panel's side and grows its bar as the panel opens. Without
 * children it names itself after that side and shows the name as its tooltip.
 */
export function PanelToggle(props: CubePanelToggleProps) {
  const {
    side = 'left',
    isOpen = false,
    onOpenChange,
    onPress,
    tooltip,
    ref,
    ...buttonProps
  } = props;
  const { t } = useI18n();

  // One key per side: a translated sentence can't take the side as a word.
  const sideLabel = {
    left: t('panelToggle.toggleLeftPanel', 'Toggle left panel'),
    top: t('panelToggle.toggleTopPanel', 'Toggle top panel'),
    right: t('panelToggle.toggleRightPanel', 'Toggle right panel'),
    bottom: t('panelToggle.toggleBottomPanel', 'Toggle bottom panel'),
  }[side];

  // An icon-only button needs a name. Visible children name it themselves,
  // and so does an `aria-labelledby`.
  const isIconOnly = buttonProps.children == null;
  const label =
    buttonProps['aria-label'] ??
    (isIconOnly && !buttonProps['aria-labelledby'] ? sideLabel : undefined);

  const handlePress = (e: PressEvent) => {
    onPress?.(e);
    onOpenChange?.(!isOpen);
  };

  return (
    <Button
      ref={ref}
      aria-expanded={isOpen}
      {...buttonProps}
      aria-label={label}
      // Without one of its own, an icon-only button shows its name. `true` is
      // Button's own default: a tooltip for a label cut off by the layout.
      tooltip={tooltip ?? (isIconOnly && label ? label : true)}
      icon={<SidebarIcon side={side} isOpen={isOpen} />}
      onPress={handlePress}
    />
  );
}
