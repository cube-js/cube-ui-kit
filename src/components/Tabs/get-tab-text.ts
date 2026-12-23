import type { ParsedTab } from './types';

/**
 * A tab in plain text, for its picker option and what a screen reader hears of
 * a move: its title, or its label when the title is an icon or an element.
 */
export function getTabText({
  title,
  key,
  'aria-label': label,
  // JSX lets a tab take a label its props don't declare.
}: ParsedTab & { 'aria-label'?: string }) {
  return typeof title === 'string' ? title : label || key;
}
