/**
 * Synthetic drag events for React Aria's drag and drop, in the browser suite
 * only: jsdom has no `DragEvent` or `DataTransfer`.
 */

/**
 * A `DataTransfer` that keeps the effects React Aria sets outside a real drag.
 * A bare one ignores writes to `effectAllowed` and `dropEffect` there, so the
 * drag stops once React Aria has written its payload. Use one per drag, and
 * fire `dragenter` once with it.
 */
export function dragDataTransfer() {
  const data = new DataTransfer();
  const effects = { effectAllowed: 'all', dropEffect: 'none' };

  for (const name of Object.keys(effects) as (keyof typeof effects)[]) {
    Object.defineProperty(data, name, {
      get: () => effects[name],
      set: (value) => {
        effects[name] = value;
      },
    });
  }

  return data;
}

/** Dispatches a drag event on `element` at a viewport point, by default 20px into it. */
export function fireDragEvent(
  element: Element,
  type: string,
  data: DataTransfer,
  y: number,
  x = element.getBoundingClientRect().left + 20,
) {
  element.dispatchEvent(
    new DragEvent(type, {
      bubbles: true,
      cancelable: true,
      dataTransfer: data,
      clientX: x,
      clientY: y,
    }),
  );
}
