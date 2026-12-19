import { useResizeObserver } from '@react-aria/utils';
import { BasePropsWithoutChildren, Styles, tasty } from '@tenphi/tasty';
import {
  ForwardedRef,
  forwardRef,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
} from 'react';
import { useHover, useMove } from 'react-aria';

import { useCombinedRefs } from '../../hooks/use-combined-refs';
import { useDebouncedValue } from '../../hooks/use-debounced-value';
import { useEvent } from '../../hooks/use-event';
import { mergeProps } from '../../utils/merge-props';
import { CubePanelProps, Panel } from '../Panel/Panel';

type Direction = 'top' | 'right' | 'bottom' | 'left';

export interface CubeResizablePanelProps extends CubePanelProps {
  handlerStyles?: Styles;
  /**
   * Optional because both `ResizablePanel` and `Handler` destructure it as
   * `direction = 'right'`. Declaring it required contradicted that default and
   * made `no-redundant-default-prop` unusable: the rule reads the same `'right'`
   * default out of the generated registry and strips an explicit
   * `direction="right"`, which then fails to typecheck.
   */
  direction?: Direction;
  size?: number;
  onSizeChange?: (size: number) => void;
  minSize?: string | number;
  maxSize?: string | number;
  isDisabled?: boolean;
}

const HandlerElement = tasty({
  qa: 'ResizeHandler',
  styles: {
    // The handle's geometry is in device pixels so the grip stays crisp at any
    // gap: `$grip-size` is the track's thickness and each dot's length,
    // `$dot-size` each dot's thickness and `$dot-gap` the space between dots.
    // The track and dot offsets below derive from these.
    '$handle-size': '9px',
    '$grip-size': '3px',
    '$dot-size': '1px',
    '$dot-gap': '2px',

    // The real size is slightly bigger than the visual one.
    width: {
      '': 'initial',
      horizontal: '$handle-size',
      'disabled & horizontal': '1bw',
    },
    height: {
      '': '$handle-size',
      horizontal: 'initial',
      'disabled & !horizontal': '1bw',
    },
    // Docked to the edge opposite the direction the panel grows in.
    inset: {
      '': 0,
      '[data-direction="top"]': 'bottom dock',
      '[data-direction="bottom"]': 'top dock',
      '[data-direction="right"]': 'left dock',
      '[data-direction="left"]': 'right dock',
    },
    // Transform requires a separate visual size property to respect size boundaries
    transform: {
      '': 'translate(0, 0)',
      '[data-direction="top"]':
        'translate(0, ($size-compensation - $visual-size))',
      '[data-direction="right"]':
        'translate(($visual-size - $size-compensation), 0)',
      '[data-direction="bottom"]':
        'translate(0, ($visual-size - $size-compensation))',
      '[data-direction="left"]':
        'translate(($size-compensation - $visual-size), 0)',
    },
    position: 'absolute',
    zIndex: 1,
    cursor: {
      '': 'row-resize',
      horizontal: 'col-resize',
      disabled: 'not-allowed',
    },
    padding: 0,
    boxSizing: 'border-box',
    transition: 'theme',
    // The track's far edge: its inset plus its thickness.
    '--size-compensation': {
      '': '(($handle-size + $grip-size) / 2)',
      disabled: '1bw',
    },

    Track: {
      width: {
        '': 'initial',
        horizontal: '$grip-size',
        'disabled & horizontal': '1bw',
      },
      height: {
        '': '$grip-size',
        horizontal: 'initial',
        'disabled & !horizontal': '1bw',
      },
      position: 'absolute',
      inset: {
        '': '(($handle-size - $grip-size) / 2) 0',
        horizontal: '0 (($handle-size - $grip-size) / 2)',
        disabled: '0 0',
      },
      fill: {
        '': '#border',
        '(hovered | drag) & !disabled': '#purple-03',
      },
      transition: 'theme',
      outline: {
        '': '$ring-width #primary-text.0 / $outline-offset',
        drag: '$ring-width #primary-text / $outline-offset',
      },
    },

    Drag: {
      display: 'grid',
      gap: '$dot-gap',
      flow: {
        '': 'row',
        horizontal: 'column',
      },
      gridColumns: {
        '': 'repeat(5, $grip-size)',
        horizontal: 'auto',
      },
      gridRows: {
        '': 'auto',
        horizontal: 'repeat(5, $grip-size)',
      },
      width: {
        '': 'auto',
        horizontal: '$dot-size',
      },
      height: {
        '': '$dot-size',
        horizontal: 'auto',
      },
      inset: {
        '': '(($handle-size - $dot-size) / 2) 50% auto auto',
        horizontal: '50% (($handle-size - $dot-size) / 2) auto auto',
      },
      transform: {
        '': 'translate(-50%, 0)',
        horizontal: 'translate(0, -50%)',
      },
      position: 'absolute',
      transition: 'theme',
    },

    DragPart: {
      radius: true,
      fill: {
        '': '#dark-03',
        'hovered | drag': '#dark-02',
        disabled: '#disabled-surface-text',
      },
    },
  },
});

interface HandlerProps extends BasePropsWithoutChildren {
  direction?: Direction;
}

const Handler = (props: HandlerProps) => {
  const { direction = 'right', isDisabled, ...otherProps } = props;
  const { hoverProps, isHovered } = useHover({});
  const isHorizontal = direction === 'left' || direction === 'right';
  const localIsHovered = useDebouncedValue(isHovered, 150);

  return (
    <HandlerElement
      {...mergeProps(
        hoverProps,
        {
          mods: {
            hovered: localIsHovered,
            horizontal: isHorizontal,
            disabled: isDisabled,
          },
          'data-direction': direction,
        },
        otherProps,
      )}
    >
      <div data-element="Track" />
      {!isDisabled ? (
        <div data-element="Drag">
          <div data-element="DragPart" />
          <div data-element="DragPart" />
          <div data-element="DragPart" />
          <div data-element="DragPart" />
          <div data-element="DragPart" />
        </div>
      ) : null}
    </HandlerElement>
  );
};

const StyledPanel = tasty(Panel, {
  styles: {
    flexGrow: 0,
    width: {
      '': '$min-size $size $max-size',
      '[data-direction="top"] | [data-direction="bottom"]': 'initial',
    },
    height: {
      '': '$min-size $size $max-size',
      '[data-direction="left"] | [data-direction="right"]': 'initial',
    },
    placeSelf: 'stretch',
    touchAction: 'none',

    '$indent-compensation': {
      '': '3px',
      disabled: '1bw',
    },
  },
});

function ResizablePanel(
  props: CubeResizablePanelProps,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const isControllable = typeof props.size === 'number';
  const {
    isDisabled,
    direction = 'right',
    size: providedSize,
    onSizeChange,
    minSize = 200,
    maxSize = isControllable ? undefined : 'min(50%, 400px)',
    handlerStyles,
    ...restProps
  } = props;
  const [isDragging, setIsDragging] = useState(false);
  const isHorizontal = direction === 'left' || direction === 'right';

  ref = useCombinedRefs(ref);

  function clamp(size: number) {
    if (typeof maxSize === 'number') {
      size = Math.min(maxSize, size);
    }

    if (typeof minSize === 'number' || !minSize) {
      size = Math.max((minSize as number) || 0, size);
    }

    return Math.max(size, 0);
  }

  const [size, setSize] = useState<number>(
    providedSize != null ? clamp(providedSize) : 200,
  );
  const [visualSize, setVisualSize] = useState<number | null>(null);

  const onResize = useEvent(() => {
    if (ref?.current) {
      const offsetProp = isHorizontal ? 'offsetWidth' : 'offsetHeight';
      const containerSize = ref.current[offsetProp];

      if (Math.abs(containerSize - size) < 1 && !isDisabled) {
        setVisualSize(size);
      } else {
        setVisualSize(containerSize);
      }
    }
  });

  useResizeObserver({
    ref,
    onResize,
  });

  let { moveProps } = useMove({
    onMoveStart(e) {
      if (isDisabled) {
        return;
      }

      setIsDragging(true);

      const offsetProp = isHorizontal ? 'offsetWidth' : 'offsetHeight';

      if (ref.current && Math.abs(ref.current[offsetProp] - size) >= 1) {
        setSize(Math.round(ref.current[offsetProp]));
      }
    },
    onMove(e) {
      setSize((size) => {
        if (isDisabled) {
          return size;
        }

        if (e.pointerType === 'keyboard') {
          return size;
        }

        size += isHorizontal
          ? e.deltaX * (direction === 'right' ? 1 : -1)
          : e.deltaY * (direction === 'bottom' ? 1 : -1);

        return size;
      });
    },
    onMoveEnd(e) {
      setIsDragging(false);
      setSize((size) => clamp(Math.round(size)));
    },
  });

  // Since we sync provided size and the local one in two ways,
  // we need a way to prevent infinite loop in some cases.
  // We will run this in setTimeout and make sure it will get the most recent state.
  const reconcileProvidedSize = useEffectEvent(() => {
    setSize((size) => {
      if (providedSize != null && Math.abs(providedSize - size) > 0.5) {
        return providedSize;
      }

      return size;
    });
  });

  useEffect(() => {
    onResize();
  }, [size, isDisabled, isHorizontal, onResize]);

  // Notifications follow measurement/drag changes. Callback replacement and
  // controlled-prop updates must not echo a previous measurement to the parent.
  const notifySizeChange = useEffectEvent(
    (next: number | null, dragging: boolean) => {
      if (
        !dragging &&
        next != null &&
        (providedSize == null || Math.abs(providedSize - next) > 0.5)
      ) {
        onSizeChange?.(Math.round(next));
      }
    },
  );

  useEffect(() => {
    notifySizeChange(visualSize, isDragging);
  }, [visualSize, isDragging]);

  useEffect(() => {
    const timer = setTimeout(reconcileProvidedSize, 500);
    return () => clearTimeout(timer);
  }, [providedSize]);

  const mods = useMemo(() => {
    return {
      drag: isDragging,
      horizontal: isHorizontal,
      disabled: isDisabled,
    };
  }, [isDragging, isHorizontal, isDisabled]);

  return (
    <StyledPanel
      ref={ref}
      data-direction={direction}
      mods={mods}
      extra={
        <Handler
          isDisabled={isDisabled || visualSize == null}
          direction={direction}
          {...moveProps}
          mods={mods}
          styles={handlerStyles}
        />
      }
      {...mergeProps(restProps, {
        tokens: {
          ...restProps.tokens,
          // We set the current size further via width/min-width/max-width styles to respect size boundaries
          $size: `${size}px`,
          // We use a separate visual size to paint the handler for a smoother experience
          '$visual-size': `${visualSize}px`,
          '$min-size': typeof minSize === 'number' ? `${minSize}px` : minSize,
          '$max-size': typeof maxSize === 'number' ? `${maxSize}px` : maxSize,
        },
        innerStyles: {
          // The panel inner space compensation for the handler
          margin: `$indent-compensation ${direction}`,
        },
      })}
    />
  );
}

const _ResizablePanel = forwardRef(ResizablePanel);

_ResizablePanel.displayName = 'ResizablePanel';

export { _ResizablePanel as ResizablePanel };
