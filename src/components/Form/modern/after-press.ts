/**
 * Runs work after the pointer press in progress, if there is one.
 *
 * A press moves focus on pointer down, so a field blurs before the pointer
 * comes back up. When that blur renders something above the pressed element
 * (a new validation error), the element moves away from the pointer, the press
 * ends on something else, and its click is lost. Work handed to `afterPress`
 * during a press runs one task after the pointer comes up, after the click the
 * press produced; with no press in progress it runs at once.
 *
 * Presses are tracked per document from `trackPresses` on, so call it before
 * the press can start, such as when a field registers.
 */
interface Presses {
  down: boolean;
  queue: (() => void)[];
}

const presses = new WeakMap<Document, Presses>();

/** Starts tracking presses on the document, once per document. */
export function trackPresses(doc: Document | undefined = globalThis.document) {
  if (!doc || presses.has(doc)) return;

  const state: Presses = { down: false, queue: [] };
  const options = { capture: true, passive: true };
  const end = () => {
    state.down = false;

    const queue = state.queue.splice(0);

    // The click follows the pointer up in the same task.
    if (queue.length) setTimeout(() => queue.forEach((run) => run()));
  };

  presses.set(doc, state);
  doc.addEventListener('pointerdown', () => (state.down = true), options);
  doc.addEventListener('pointerup', end, options);
  doc.addEventListener('pointercancel', end, options);
}

/** Runs `run` once the press in progress ends, or now when there is none. */
export function afterPress(
  run: () => void,
  doc: Document | undefined = globalThis.document,
) {
  const state = doc && presses.get(doc);

  if (state?.down) state.queue.push(run);
  else run();
}
