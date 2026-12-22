import { createFocusManager } from '@react-aria/focus';
import { createDOMRef } from '@react-spectrum/utils';
import { FocusableRef } from '@react-types/shared';
import { RefObject, useImperativeHandle } from 'react';
import { DateFieldState, DateSegment } from 'react-stately';

import { useEvent } from '../../hooks/use-event';

// export function useFormatHelpText(
//   props: Pick<SpectrumDatePickerBase, 'description' | 'showFormatHelpText'>,
// ) {
//   let formatter = useDateFormatter({ dateStyle: 'short' });
//   let displayNames = useDisplayNames();
//   return useMemo(() => {
//     if (props.description) {
//       return props.description;
//     }
//
//     if (props.showFormatHelpText) {
//       return formatter
//         .formatToParts(new Date())
//         .map((s) => {
//           if (s.type === 'literal') {
//             return s.value;
//           }
//
//           return displayNames.of(s.type);
//         })
//         .join(' ');
//     }
//
//     return '';
//   }, [props.description, props.showFormatHelpText, formatter, displayNames]);
// }

// export function useVisibleMonths(maxVisibleMonths: number) {
//   let [visibleMonths, setVisibleMonths] = useState(getVisibleMonths('large'));
//   useLayoutEffect(() => {
//     let onResize = () => setVisibleMonths(getVisibleMonths('large'));
//     onResize();
//
//     window.addEventListener('resize', onResize);
//     return () => {
//       window.removeEventListener('resize', onResize);
//     };
//   }, []);
//
//   return Math.max(1, Math.min(visibleMonths, maxVisibleMonths, 3));
// }

// function getVisibleMonths(scale) {
//   if (typeof window === 'undefined') {
//     return 1;
//   }
//   let monthWidth = scale === 'large' ? 336 : 280;
//   let gap = scale === 'large' ? 30 : 24;
//   let popoverPadding = scale === 'large' ? 32 : 48;
//   return Math.floor(
//     (window.innerWidth - popoverPadding * 2) / (monthWidth + gap),
//   );
// }

/**
 * Points a picker's `ref` at `domRef`, its control's own element, so the
 * handle reaches it with or without the field chrome; `focus()` focuses its
 * first segment.
 */
export function useFocusManagerRef(
  ref: FocusableRef<HTMLElement>,
  domRef: RefObject<HTMLElement | null>,
) {
  useImperativeHandle(ref, () => ({
    ...createDOMRef(domRef),
    focus() {
      createFocusManager(domRef).focusFirst({ tabbable: true });
    },
  }));
}

/**
 * Makes `confirmPlaceholder`, which React Aria calls when focus leaves the
 * field, always read the current state.
 *
 * Works around React Aria's `useFocusWithin` (3.54.0): in a field disabled
 * while focused, it calls the callback from the render in which focus entered,
 * so the field shows its value from before the edit, and writes it back the
 * next time focus leaves. Remove this hook once
 * `disabled-while-focused.test.tsx` passes without it.
 */
export function useLatestConfirmPlaceholder<T extends DateFieldState>(
  state: T,
): T {
  return { ...state, confirmPlaceholder: useEvent(state.confirmPlaceholder) };
}

export function formatSegments(segments: DateSegment[]) {
  segments = JSON.parse(JSON.stringify(segments));

  segments.forEach((segment) => {
    if (segment.type === 'literal') {
      if (segment.text === '/') {
        segment.text = '-';
      }

      if (segment.text === ', ') {
        segment.text = ' ';
      }
    }
  });

  const year = segments.find((s) => s.type === 'year');

  if (year) {
    segments.splice(segments.indexOf(year), 1);
    segments.unshift(year);
  }

  const month = segments.find((s) => s.type === 'month');

  if (month) {
    segments.splice(segments.indexOf(month), 1);
    segments.splice(2, 0, month);
  }

  const day = segments.find((s) => s.type === 'day');

  if (day) {
    segments.splice(segments.indexOf(day), 1);
    segments.splice(4, 0, day);
  }

  return segments;
}
