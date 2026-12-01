import {
  CONTAINER_STYLES,
  filterBaseProps,
  mergeStyles,
  tasty,
} from '@tenphi/tasty';
import { forwardRef, ReactNode, useMemo, useState } from 'react';

import { useI18n } from '../../i18n/use-i18n';
import { DirectionIcon } from '../../icons/DirectionIcon';
import { mergeProps } from '../../utils/merge-props';
import { extractStyles, mergeStyleLayers } from '../../utils/styles';
import { Button } from '../Button/Button';
import { Menu } from '../Menu/Menu';
import { JOINED_SHADOW_STYLES } from '../RadioGroup/joined-styles';

import { ButtonSplitContext } from './ButtonSplitContext';

import type { BaseProps, ContainerStyleProps, Styles } from '@tenphi/tasty';
import type { CubeButtonProps } from '../Button/Button';
import type { CubeCollectionItemProps } from '../CollectionItem/CollectionItem';
import type { CubeMenuProps } from '../Menu/Menu';

export interface ButtonSplitAction extends Omit<
  CubeCollectionItemProps<object>,
  'children' | 'onAction' | 'wrapper'
> {
  key: string;
  label: ReactNode;
}

export interface CubeButtonSplitProps extends BaseProps, ContainerStyleProps {
  /** Actions for strict mode. When provided, renders action + trigger buttons automatically. */
  actions?: ButtonSplitAction[];
  /** Currently selected action key (controlled). */
  actionKey?: string;
  /** Initially selected action key (uncontrolled). */
  defaultActionKey?: string;
  /** Called when the action button is pressed. Receives the current action key. */
  onAction?: (key: string) => void;
  /** Called when the selected action changes via the trigger menu. */
  onActionChange?: (key: string) => void;

  /**
   * Default type for every Button in the split: both buttons in strict mode,
   * the child Buttons in custom mode. A Button's own `type` wins. Buttons in a
   * popover, dialog or menu opened from the split do not inherit it, nor
   * `theme`, `size` or `isDisabled`.
   */
  type?: CubeButtonProps['type'];
  /** Default theme for every Button in the split. A Button's own `theme` wins. */
  theme?: CubeButtonProps['theme'];
  /** Default size for every Button in the split. A Button's own `size` wins. */
  size?: CubeButtonProps['size'];
  /** Disables every Button in the split, even one passing `isDisabled={false}`. */
  isDisabled?: boolean;

  /** Additional props for the action button in strict mode. */
  actionProps?: Partial<CubeButtonProps>;
  /** Additional props for the trigger button in strict mode. */
  triggerProps?: Partial<CubeButtonProps>;
  /** Additional props for the dropdown menu in strict mode. */
  menuProps?: Partial<CubeMenuProps<object>>;

  /** Custom styles for the wrapper element. */
  styles?: Styles;

  /** Custom mode: render arbitrary Button children. */
  children?: ReactNode;
}

const STYLE_PROPS = CONTAINER_STYLES;

const ButtonSplitElement = tasty({
  as: 'div',
  qa: 'ButtonSplit',
  // Outline halves share the split's one shadow instead of casting their own.
  styles: mergeStyles(JOINED_SHADOW_STYLES, {
    display: 'inline-flex',
    position: 'relative',
    verticalAlign: 'bottom',
    // The shadow is cast from this box, so it keeps to its buttons when a flex
    // or grid parent would stretch it, and still shrinks to a narrow one. A
    // split given a size (`width`, `inlineSize`, …) takes it; a button with
    // `flexGrow={1}` then fills it.
    inlineSize: 'fit-content',
    blockSize: 'fit-content',
  }),
});

export const ButtonSplit = forwardRef<HTMLDivElement, CubeButtonSplitProps>(
  function ButtonSplit(props, ref) {
    const {
      actions,
      actionKey: controlledActionKey,
      defaultActionKey,
      onAction,
      onActionChange,
      type,
      theme,
      size,
      isDisabled,
      actionProps,
      triggerProps,
      menuProps,
      styles,
      children,
      role,
      ...rest
    } = props;

    const { t } = useI18n();
    const isControlled = controlledActionKey !== undefined;
    const [uncontrolledKey, setUncontrolledKey] = useState(
      () => defaultActionKey ?? actions?.[0]?.key,
    );

    const currentKey = isControlled ? controlledActionKey : uncontrolledKey;

    const currentAction =
      actions?.find((a) => a.key === currentKey) ?? actions?.[0];

    const handleActionPress = () => {
      if (currentKey) {
        onAction?.(currentKey);
      }
    };

    const handleSelectionChange = (keys: string[]) => {
      const newKey = keys[0];

      if (newKey) {
        if (!isControlled) {
          setUncontrolledKey(newKey);
        }

        onActionChange?.(newKey);
      }
    };

    const containerStyles = extractStyles(rest, STYLE_PROPS);

    const mergedStyles = mergeStyleLayers(containerStyles, styles);

    const contextValue = useMemo(
      () => ({
        currentKey,
        onAction,
        onActionChange,
        type,
        theme,
        size,
        isDisabled,
      }),
      [currentKey, onAction, onActionChange, type, theme, size, isDisabled],
    );

    const isCustomMode = children != null;

    return (
      <ButtonSplitContext.Provider value={contextValue}>
        <ButtonSplitElement
          {...filterBaseProps(rest, { eventProps: true })}
          ref={ref}
          data-button-split
          styles={mergedStyles}
          qa={rest.qa}
          // Custom mode renders peer buttons with no visible group label, which
          // is exactly when a caller needs `aria-label` to land on something the
          // AT will announce. `role` comes from `BaseProps`, so a caller that
          // wants something else — including `presentation` to opt out — just
          // passes it. Strict mode keeps its previous shape.
          role={role ?? (isCustomMode ? 'group' : undefined)}
        >
          {isCustomMode ? (
            children
          ) : actions ? (
            <>
              <Button
                type={type}
                theme={theme}
                size={size}
                isDisabled={isDisabled}
                icon={currentAction?.icon}
                tooltip={currentAction?.tooltip}
                {...mergeProps(actionProps, { onPress: handleActionPress })}
              >
                {currentAction?.label}
              </Button>
              <Menu.Trigger placement="bottom end">
                <Button
                  type={type}
                  theme={theme}
                  size={size}
                  isDisabled={isDisabled}
                  aria-label={t('buttonSplit.moreOptions', 'More options')}
                  icon={({ pressed }) => (
                    <DirectionIcon to={pressed ? 'up' : 'down'} />
                  )}
                  {...triggerProps}
                />
                <Menu
                  selectionMode="single"
                  selectedKeys={currentKey ? [currentKey] : []}
                  onSelectionChange={handleSelectionChange}
                  {...menuProps}
                >
                  {actions.map(({ key, label, textValue, ...itemProps }) => (
                    <Menu.Item
                      key={key}
                      textValue={
                        textValue ?? (typeof label === 'string' ? label : key)
                      }
                      {...itemProps}
                    >
                      {label}
                    </Menu.Item>
                  ))}
                </Menu>
              </Menu.Trigger>
            </>
          ) : null}
        </ButtonSplitElement>
      </ButtonSplitContext.Provider>
    );
  },
);

ButtonSplit.displayName = 'ButtonSplit';
