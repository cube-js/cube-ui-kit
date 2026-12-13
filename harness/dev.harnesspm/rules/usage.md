# UI Kit

## Components

- Build screens from `@cube-dev/ui-kit` components before writing your own. Before you use a component, read its page in the UI Kit docs index.
- Every `<Form>` takes a controller from `Form.useController`. Read the modern form guide in the UI Kit docs index first.

## Styling

- Style with Tasty (the `styles` prop and `tasty()`) and UI Kit's tokens, units and presets.
- Colors are UI Kit palette tokens, written `#name`, such as `#surface`, `#surface-text` or `#danger-accent-text`. Never paste raw `#rrggbb`, `rgb()` or `hsl()` values, in styles or in SVG `fill` and `stroke` attributes. For those, write `currentColor` and set a palette token through Tasty `color` on the SVG or a parent.
- To find a color token, run `uikit:colors <part of its name>`. It shows the token's values in light, dark and high contrast, its contrast against the base it was made for, and what an alias such as `#dark` resolves to. Put a text token on its base; to use it on another surface, check it there with `--on <surface>`. The Usage guide lists the legacy aliases that new code avoids.

## Typography

- To pick a typography preset (`preset: 't3'`) and see what it sets (size, line height, weight, bold weight and letter spacing), read the "Typography Presets" section of the Usage Guide in the UI Kit docs index.
