# A store layer on React Aria: prototype and benchmark

Research only: this branch is not for merging. It asks whether an arrow key in a collection can render two items instead of all of them, without patching React Aria.

Two variants, both measured against `main` (`03ed62c`):

- **Store** (the source on this branch): `src/components/ListBox/use-list-store.ts` keeps focus and selection outside React, in a `state` object that keeps its identity. Each option is in `memo` and subscribes to its own part.
- **Held state** (`held-state.patch`, applies to `main`): React Stately keeps focus in refs behind getters, so its own `state` object answers correctly after a move of focus. `ListBox` holds one until something else changes, and tells each option its part of the focus as a prop. No store.

Both also split the drag hook out of `Option` (`DraggableOption`), hold the drag states still, and give the options stable callbacks.

`src/components/ListBox/ListBox.store.test.tsx` covers what such a layer can break. Its behavior cases pass on `main` as well.

## Run it

```bash
# one folder per variant: `store` from this branch, `main` and `held` from a worktree of `main`
pnpm exec tsdown --no-dts --out-dir .cache/list-bench/lib/store

node research/list-store-layer/run.mjs --variants main,store,held --scenes listbox:200:sections,picker:200:sections
```

A scene is `name:count[:sections]`, with the names in `scenes.tsx`. Each number is the median of 5 runs of 20 key presses, per press, in a production build. `--throttle 4` slows the CPU down, `--press Space` measures a selection, and `--path down` scrolls.

The items are made up.
