# FileInput — knowledge

## File selection state

FileInput owns native file selection separately from its model value. A controlled replacement/reset must clear obsolete native files as well as update the visible filename; browsers cannot restore file bytes from a string. Text uploads need the model value for reset synchronization too. Abort a pending FileReader when replaced or unmounted. Cover controlled, uncontrolled, and both form backends when changing this adapter.

## The button and the native input are siblings

HTML allows no interactive content inside a `<button>`, so the box is a `<div>` that holds the button and, over it, the transparent native input. The input takes every press and drop, is `aria-hidden`, and passes focus on to the button. The input covers the button, so the box takes the pointer's events: its hover and press looks, the handlers of a tooltip around the field, and the press tracking. Every way to open the dialog goes through a click on the native input: the pointer's own, the label's, and `input.click()` from the button's `onPress` (the keyboard, a screen reader).
