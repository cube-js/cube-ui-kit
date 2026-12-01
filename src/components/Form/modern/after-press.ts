/**
 * Runs a blur's work after the pointer press that caused it.
 *
 * A press moves focus on pointer down, so a field blurs before the pointer
 * comes back up. When that blur renders something above the pressed element
 * (a new validation error), the element moves away from the pointer, the press
 * ends on something else, and its click is lost. Work handed to `afterPress`
 * in the task of a primary pointer or mouse down, where focus moves, runs
 * one task after the press ends, after the click it produced. Any other work
 * runs at once, so a press whose end never arrives (a context menu took it)
 * holds only the blur it caused, never a later one from the keyboard.
 *
 * Presses are tracked per document from `trackPresses` on, so call it before
 * the press can start, such as when a field registers. A field in another
 * document (an iframe, a pop-out window) validates at once, as before.
 */
interface Presses {
  /** A primary pointer or mouse down is being handled in the current task. */
  starting: boolean;
  queue: (() => void)[];
}

const presses = new WeakMap<Document, Presses>();

/** Starts tracking presses on the document, once per document. */
export function trackPresses(doc: Document | undefined = globalThis.document) {
  if (!doc || presses.has(doc)) return;

  const state: Presses = { starting: false, queue: [] };
  const options = { capture: true, passive: true };
  const end = () => {
    const queue = state.queue.splice(0);

    // The click follows the pointer up in the same task.
    if (queue.length) setTimeout(() => queue.forEach((run) => run()));
  };

  const start = (event: MouseEvent) => {
    if (event.button !== 0 || (event as PointerEvent).isPrimary === false)
      return;

    state.starting = true;
    setTimeout(() => (state.starting = false));
  };

  presses.set(doc, state);
  // A mouse moves focus on pointer down (React Aria cancels the mouse events
  // that follow); a touch moves it on the mouse down sent after the touch ends,
  // and clicks in a later task, with the mouse up.
  for (const type of ['pointerdown', 'mousedown'] as const)
    doc.addEventListener(type, start, options);
  for (const type of ['pointerup', 'mouseup', 'pointercancel', 'contextmenu'])
    doc.addEventListener(type, end, options);
}

/** Runs `run` once the press it is part of ends, or now when there is none. */
export function afterPress(
  run: () => void,
  doc: Document | undefined = globalThis.document,
) {
  const state = doc && presses.get(doc);

  if (state?.starting) state.queue.push(run);
  else run();
}
