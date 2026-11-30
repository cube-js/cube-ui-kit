# FileInput — knowledge

## File selection state

FileInput owns native file selection separately from its model value. A controlled replacement/reset must clear obsolete native files as well as update the visible filename; browsers cannot restore file bytes from a string. Text uploads need the model value for reset synchronization too. Abort a pending FileReader when replaced or unmounted. Cover controlled, uncontrolled, and both form backends when changing this adapter.
