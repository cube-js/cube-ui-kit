import { Styles } from '@tenphi/tasty';
import {
  isValidElement,
  ReactElement,
  ReactNode,
  RefObject,
  useRef,
} from 'react';
import { useIsSSR } from 'react-aria';

import { mergeProps } from '../../utils/merge-props';

import { CubeTooltipProps, Tooltip } from './Tooltip';
import {
  CubeTooltipTriggerProps,
  isEmptyTooltip,
  TooltipTrigger,
  TooltipTriggerBindingProps,
  TooltipTriggerFunction,
  useTooltipTriggerBinding,
} from './TooltipTrigger';
import { useIsInTapTooltipOwner, useTapTooltip } from './use-tap-tooltip';

export interface CubeTooltipProviderProps extends Omit<
  CubeTooltipTriggerProps,
  'children'
> {
  children: ReactNode | TooltipTriggerFunction;
  title?: ReactNode;
  tooltipStyles?: Styles;
  width?: CubeTooltipProps['width'];
  /**
   * `data-qa` for the rendered tooltip, so a test can pick out this control's
   * tooltip rather than whichever one is open. Also accepted in the `tooltip`
   * object of components that build a provider from it.
   */
  qa?: string;
}

/**
 * The tooltip `TooltipProvider` hands its trigger: a `Tooltip` with the
 * provider's title and styles, or a placeholder while it is disabled.
 */
export function createProviderTooltip({
  title,
  tooltipStyles,
  width,
  qa,
  isDisabled,
}: Pick<
  CubeTooltipProviderProps,
  'title' | 'tooltipStyles' | 'width' | 'qa' | 'isDisabled'
>): ReactElement<CubeTooltipProps> {
  return isDisabled ? (
    <div />
  ) : (
    <Tooltip
      styles={tooltipStyles}
      {...(width ? { width } : null)}
      {...(qa ? { qa } : null)}
    >
      {title}
    </Tooltip>
  );
}

/**
 * The render-function form of `TooltipProvider`, whose trigger may be anything,
 * a plain element included. A tap toggles its tooltip, unless the tap lands in
 * a control, the trigger or one around it, which runs its action instead.
 * The tap still reaches the trigger's own handlers and those around it, such
 * as a row's or a column header's click.
 *
 * The tap handlers go on the trigger, and a guard that stops taps goes around
 * the portaled tooltip only: an element around the trigger would break a
 * parent's `:first-child` and `> *` rules.
 */
function TapTooltipTrigger({
  children,
  tooltip,
  ...props
}: TooltipTriggerBindingProps & {
  children: TooltipTriggerFunction;
  tooltip: ReactElement<CubeTooltipProps>;
}) {
  const {
    isOpen,
    defaultOpen,
    onOpenChange,
    isMaterial,
    isDisabled,
    trigger,
    targetRef,
  } = props;
  const ownRef = useRef<HTMLElement>(null!);
  const triggerRef = targetRef ?? ownRef;

  // A focus-only tooltip, one with nothing to show, and one inside a component
  // that takes the taps itself leave the tap to what is around them.
  const isInTapOwner = useIsInTapTooltipOwner();
  const {
    guardProps,
    triggerProps: tapTriggerProps,
    tooltipProps,
  } = useTapTooltip({
    isOpen,
    defaultOpen,
    onOpenChange,
    isMaterial,
    isDisabled:
      isDisabled ||
      isInTapOwner ||
      trigger === 'focus' ||
      isEmptyTooltip(tooltip),
    yieldToControls: true,
    guardRef: triggerRef,
  });

  const { triggerProps, renderTooltip } = useTooltipTriggerBinding(
    {
      ...props,
      ...tooltipProps,
      defaultOpen: undefined,
      targetRef: triggerRef,
    },
    tooltip,
  );

  return (
    <>
      {children(mergeProps(triggerProps, tapTriggerProps), triggerRef)}
      {renderTooltip(props.placement, guardProps)}
    </>
  );
}

export function TooltipProvider(props: CubeTooltipProviderProps): ReactElement {
  const isSSR = useIsSSR();
  const {
    title,
    children,
    tooltipStyles,
    width,
    qa,
    isDisabled,
    ...otherProps
  } = props;

  const isFunction = typeof children === 'function';

  // Render without the tooltip on the server, and while hydrating it.
  //
  // `useIsSSR` rather than a `rendered` state flipped from an effect: the
  // state version answered `false` on the first client render too, so every
  // client-rendered tree paid a second commit — and its trigger a remount —
  // one task after everything watching the mount had called it finished.
  if (isSSR) {
    return (
      <>
        {isFunction
          ? children({}, { current: null } as unknown as RefObject<HTMLElement>)
          : children}
      </>
    ) as ReactElement;
  }

  const tooltip = createProviderTooltip({
    title,
    tooltipStyles,
    width,
    qa,
    isDisabled,
  });

  if (isFunction) {
    return (
      <TapTooltipTrigger
        {...otherProps}
        isDisabled={isDisabled}
        tooltip={tooltip}
      >
        {children}
      </TapTooltipTrigger>
    );
  }

  // An element trigger is a control (`Button`, `Link`, …), which takes
  // `TooltipTrigger`'s props through `FocusableProvider`. A tap on it runs its
  // action.
  return (
    <TooltipTrigger
      {...otherProps}
      isDisabled={isDisabled}
      disableFocusableProvider={false}
    >
      {isValidElement(children) || typeof children === 'string' ? (
        children
      ) : (
        <>{children}</>
      )}
      {tooltip}
    </TooltipTrigger>
  );
}
