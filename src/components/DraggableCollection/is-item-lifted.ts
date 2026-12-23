// Whether a keyboard or screen reader drag runs. The public barrel does not
// export it; react-aria-components reads it from this path too.
import { isVirtualDragging } from 'react-aria/private/dnd/DragManager';

import type { Key } from '@react-types/shared';
import type { DraggableCollectionState } from 'react-stately';

/**
 * Whether an item is held by a keyboard drag, and so looks lifted in its
 * place. A pointer drag shows what it holds under the pointer instead.
 *
 * Call this rather than `isVirtualDragging()` in a render: with no arguments,
 * React Compiler takes that call for a constant and keeps its first answer.
 */
export function isItemLifted(dragState: DraggableCollectionState, key: Key) {
  return dragState.isDragging(key) && isVirtualDragging();
}
