import { Styles, Tokens } from '@tenphi/tasty';
import { createContext, RefObject, useContext, useRef } from 'react';
import {
  AriaSliderThumbOptions,
  useHover,
  useSliderThumb,
  VisuallyHidden,
} from 'react-aria';

import { mergeProps } from '../../utils/merge-props';
import { getValidationMods } from '../../utils/resolve-validation-props';

import { SliderThumbElement } from './elements';

import type { SliderState } from 'react-stately';

/**
 * Tokens that follow the value a thumb shows. Only the slider state knows that
 * value: a form's arrives inside `SliderBase`. The thumb's own `tokens` win.
 */
export const SliderThumbTokensContext = createContext<
  ((value: number) => Tokens) | undefined
>(undefined);

export interface SliderThumbProps extends AriaSliderThumbOptions {
  state: SliderState;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isInvalid?: boolean;
  isValid?: boolean;
  trackRef: RefObject<HTMLElement | null>;
  inputRef: RefObject<HTMLInputElement | null>;
  index: number;
  styles?: Styles;
  tokens?: Tokens;
}

export function SliderThumb(props: SliderThumbProps) {
  let {
    state,
    index,
    inputRef,
    isDisabled,
    isReadOnly,
    isInvalid,
    isValid,
    styles,
    tokens,
  } = props;

  const getTokens = useContext(SliderThumbTokensContext);

  const backupRef = useRef<HTMLInputElement>(null);

  inputRef = inputRef || backupRef;

  const { thumbProps, inputProps, isDragging, isFocused } = useSliderThumb(
    {
      ...props,
      inputRef,
    },
    state,
  );

  const { hoverProps, isHovered } = useHover({
    isDisabled: isDisabled || isReadOnly,
  });

  const isCollapsed = state.values[0] === state.values[1];
  const isStuck =
    state.values[index] === state.getThumbMaxValue(index) &&
    state.values[index] === state.getThumbMinValue(index);

  const mods = {
    hovered: isHovered,
    dragged: isDragging,
    focused: !isDragging && isFocused,
    disabled: isDisabled,
    readonly: isReadOnly,
    collapsed: isCollapsed,
    stuck: isStuck,
    ...getValidationMods({ isInvalid, isValid }),
  };

  return (
    <SliderThumbElement
      mods={mods}
      styles={styles}
      tokens={
        getTokens ? { ...getTokens(state.values[index]), ...tokens } : tokens
      }
      {...mergeProps(thumbProps, hoverProps)}
      role="presentation"
    >
      <VisuallyHidden>
        <input
          ref={inputRef}
          {...inputProps}
          aria-readonly={isReadOnly || undefined}
        />
      </VisuallyHidden>
    </SliderThumbElement>
  );
}
