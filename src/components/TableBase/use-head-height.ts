import { useEffect, useState } from 'react';

/**
 * The `$head-height` token: the `<thead>`'s rendered height while `isEnabled`,
 * 0 when the header is hidden, else nothing, which leaves the one-row default
 * in `styled.ts`.
 *
 * Pinned-top rows stick under the header, and a grouped or wrapped header is
 * taller than one declared row: its height changes with the labels, the column
 * widths and the container, so it is observed rather than derived. A header
 * that is not rendered leaves nothing to stick under, sticky or not.
 */
export function useHeadHeightToken(
  head: HTMLTableSectionElement | null,
  isEnabled: boolean,
  isHidden: boolean,
): Record<string, string> | null {
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    if (!head || !isEnabled) return;

    // The first observation arrives once the head is laid out.
    const observer = new ResizeObserver(() =>
      setHeight(head.getBoundingClientRect().height),
    );

    observer.observe(head);

    return () => observer.disconnect();
  }, [head, isEnabled]);

  if (isHidden) return { '$head-height': '0px' };

  return head && isEnabled && height != null
    ? { '$head-height': `${height}px` }
    : null;
}
