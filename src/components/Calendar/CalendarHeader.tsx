import { tasty } from '@tenphi/tasty';
import {
  ReactNode,
  RefObject,
  useEffect,
  useEffectEvent,
  useState,
} from 'react';

import { LeftIcon } from '../../icons/LeftIcon';
import { RightIcon } from '../../icons/RightIcon';
import { mergeProps } from '../../utils/merge-props';
import { Button } from '../Button/Button';
import { Space } from '../Space/Space';
import { Title } from '../Title/Title';

import { CalendarHeaderElement } from './styled';

import type { Props } from '../../types/props';

/**
 * A heading that holds the view switcher. Its own preset matches the type scale
 * of an `xsmall` button so the plain-title fallback (a decade range, or a
 * calendar with navigation turned off) doesn't outweigh the interactive one.
 */
const CalendarTitleElement = tasty(Title, {
  level: 6,
  preset: 't4',
  styles: {
    display: 'flex',
    placeItems: 'center',
    gap: '.25x',
    // Line the plain title up with the label inside a button.
    padding: {
      '': '0 (1x - 1bw)',
      interactive: 0,
    },
  },
});

const CalendarTitleButton = tasty(Button, {
  type: 'clear',
  size: 'xsmall',
});

export interface CubeCalendarHeaderSegment {
  key: string;
  label: string;
  onPress: () => void;
  isDisabled?: boolean;
}

export interface CubeCalendarHeaderProps {
  /**
   * Interactive title segments (month / year). When omitted the header falls
   * back to a plain `title` — e.g. for a multi-month range.
   */
  segments?: CubeCalendarHeaderSegment[];
  title?: ReactNode;
  prevButtonProps?: Props;
  nextButtonProps?: Props;
  /**
   * Takes focus from an arrow that turns disabled while it holds it, as after
   * paging into the first or last allowed period: the browser would drop it to
   * the page. React Aria's `useCalendar` already does this for the day grid.
   */
  focusTarget?: RefObject<{ focus(): void } | null>;
}

type Arrow = 'prev' | 'next';

export function CalendarHeader(props: CubeCalendarHeaderProps) {
  let { segments, title, prevButtonProps, nextButtonProps, focusTarget } =
    props;

  // React Aria's rule for calendar arrows, checked during render as
  // `useCalendar` does: a disabled arrow no longer reports its blur.
  let [focusedArrow, setFocusedArrow] = useState<Arrow | null>(null);
  let [handoffs, setHandoffs] = useState(0);

  if (
    (focusedArrow === 'prev' && prevButtonProps?.isDisabled) ||
    (focusedArrow === 'next' && nextButtonProps?.isDisabled)
  ) {
    setFocusedArrow(null);
    setHandoffs((count) => count + 1);
  }

  // After the whole commit, as the target (a sibling) attaches its refs only
  // once this header's layout effects have run. Only a new handoff moves
  // focus, not a change of target.
  let handOff = useEffectEvent(() => focusTarget?.current?.focus());

  useEffect(() => {
    if (handoffs) handOff();
  }, [handoffs]);

  let trackFocus = (arrow: Arrow) =>
    focusTarget
      ? {
          onFocusChange: (isFocused: boolean) =>
            setFocusedArrow(isFocused ? arrow : null),
        }
      : undefined;

  return (
    <CalendarHeaderElement>
      <CalendarTitleElement mods={{ interactive: !!segments?.length }}>
        {segments?.length
          ? segments.map(({ key, label, onPress, isDisabled }) => (
              <CalendarTitleButton
                data-popover-keep
                key={key}
                isDisabled={isDisabled}
                onPress={onPress}
              >
                {label}
              </CalendarTitleButton>
            ))
          : title}
      </CalendarTitleElement>
      <Space gap=".5x">
        <Button
          data-popover-keep
          size="xsmall"
          {...mergeProps(prevButtonProps, trackFocus('prev'))}
          icon={<LeftIcon />}
        />
        <Button
          data-popover-keep
          size="xsmall"
          {...mergeProps(nextButtonProps, trackFocus('next'))}
          icon={<RightIcon />}
        />
      </Space>
    </CalendarHeaderElement>
  );
}
