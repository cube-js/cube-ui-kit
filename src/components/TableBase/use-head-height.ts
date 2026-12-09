import { useEffect, useState } from 'react';

/**
 * The `$head-height` token: the `<thead>`'s rendered height while `isEnabled`,
 * else nothing, which leaves the one-row default in `styled.ts`.
 *
 * Pinned-top rows stick under the header, and a grouped or wrapped header is
 * taller than one declared row: its height changes with the labels, the column
 * widths and the container, so it is observed rather than derived.
 */
export function useHeadHeightToken(
  head: HTMLTableSectionElement | null,
  isEnabled: boolean,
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

  return head && isEnabled && height != null
    ? { '$head-height': `${height}px` }
    : null;
}
