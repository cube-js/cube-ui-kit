/**
 * Runs a blur's work after the pointer press that caused it.
 *
 * A press moves focus on pointer down, so a field blurs before the pointer
 * comes back up. When that blur renders something above the pressed element
 * (a new validation error), the element moves away from the pointer, the press
 * ends on something else, and its click is lost. Work handed to `afterPress`
 * in the task of a primary pointer or mouse down, where focus moves, runs one
 * task after the press ends, after the click it produced. Any other work runs
 * at once. A press whose end never reaches the page (a context menu or another
 * window took it) holds only the blur it caused, until the next press ends;
 * submitting validates that field anyway.
 *
 * Presses are tracked on the main document from `trackPresses` on, so call it
 * before the press can start, such as when a field registers.
 */
let tracking = false;
/** A primary pointer or mouse down is being handled in the current task. */
let starting = false;
const queue: (() => void)[] = [];

function start(event: MouseEvent) {
  if (event.button !== 0 || (event as PointerEvent).isPrimary === false) return;

  starting = true;
  setTimeout(() => (starting = false));
}

function end() {
  const runs = queue.splice(0);

  // The click comes with the pointer or mouse up, in the same task.
  if (runs.length) setTimeout(() => runs.forEach((run) => run()));
}

/** Starts tracking presses on the main document, once. */
export function trackPresses() {
  if (tracking || typeof document === 'undefined') return;

  const options = { capture: true, passive: true };

  tracking = true;
  // A mouse moves focus on pointer down (React Aria cancels the mouse events
  // that follow); a touch moves it on the mouse down sent after the touch ends,
  // and clicks in a later task, with the mouse up.
  for (const type of ['pointerdown', 'mousedown'] as const)
    document.addEventListener(type, start, options);
  for (const type of ['pointerup', 'mouseup', 'pointercancel', 'contextmenu'])
    document.addEventListener(type, end, options);
}

/** Runs `run` once the press it is part of ends, or now when there is none. */
export function afterPress(run: () => void) {
  if (starting) queue.push(run);
  else run();
}
