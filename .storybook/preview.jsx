import { DocsContainer } from '@storybook/addon-docs/blocks';
import isChromatic from 'chromatic/isChromatic';
import { useEffect, useState } from 'react';
import { DARK_MODE_EVENT_NAME } from 'storybook-dark-mode';
import { addons } from 'storybook/preview-api';
import { configure } from 'storybook/test';
import { create, themes } from 'storybook/theming';

import { Root } from '../src/components/Root/Root';
import { getI18n } from '../src/i18n/instance';
import { LOCALE_LABELS, SUPPORTED_LOCALES } from '../src/i18n/locales';
import { setToolbarScheme } from '../src/stories/decorators/color-scheme-bridge';

// Summarizes DOM/React events before Storybook's action spies see them. Without
// it, serializing a focus event over the preview channel costs ~600ms per focus
// change in every story — see `.storybook/actionArgs.js`.
export { argsEnhancers } from './actionArgs';

// Brand both Storybook themes (manager chrome, sidebar selection, toolbar
// active tab, etc.) with the design system's primary purple — the same color
// the `#primary` token resolves to in `src/tokens/palette.ts`.
//
// `colorSecondary` drives the selected-story highlight in the sidebar and the
// "15" count badge on docs panel tabs. `bar*Color` overrides are required
// because both `themes.light` and `themes.dark` hardcode their own blue
// values (`#0063D6` / `#479DFF`) which would otherwise win over the
// `colorSecondary` fallback the `create()` builder applies.
const PRIMARY = 'rgb(98, 96, 206)';

const brandedThemeVars = {
  colorPrimary: PRIMARY,
  colorSecondary: PRIMARY,
  barSelectedColor: PRIMARY,
  barHoverColor: PRIMARY,
};

const lightTheme = create({
  ...themes.light,
  base: 'light',
  ...brandedThemeVars,
});

const darkTheme = create({
  ...themes.dark,
  base: 'dark',
  ...brandedThemeVars,
});

configure({ testIdAttribute: 'data-qa', asyncUtilTimeout: 10000 });

// Bridge the `storybook-dark-mode` toolbar to `<html data-scheme>` (the
// attribute the Glaze `@dark` predefined state resolves against). Subscribed
// at module scope so the listener is in place before the addon emits its
// initial event after manager/preview channels connect.
if (typeof document !== 'undefined') {
  addons.getChannel().on(DARK_MODE_EVENT_NAME, (isDark) => {
    setToolbarScheme(isDark ? 'dark' : 'light');
  });
}

// `storybook-dark-mode` themes only the toolbar/manager — the docs page chrome
// (background, prose, code blocks, etc.) is rendered by `DocsContainer` and
// keeps its own `theme` prop. This wrapper subscribes to the same channel
// event the addon emits and re-renders the container with the matching
// Storybook theme so docs pages flip alongside stories.
const ThemedDocsContainer = ({ children, ...props }) => {
  const [isDark, setIsDark] = useState(
    () =>
      typeof document !== 'undefined' &&
      document.documentElement.getAttribute('data-scheme') === 'dark',
  );

  useEffect(() => {
    const channel = addons.getChannel();
    const handler = (next) => setIsDark(Boolean(next));

    channel.on(DARK_MODE_EVENT_NAME, handler);

    return () => {
      channel.off(DARK_MODE_EVENT_NAME, handler);
    };
  }, []);

  return (
    <DocsContainer {...props} theme={isDark ? darkTheme : lightTheme}>
      {children}
    </DocsContainer>
  );
};

// Load tasty debug utilities in local Storybook only (exclude Chromatic)
if (!isChromatic() && import.meta.env.DEV) {
  import('@tenphi/tasty').then(({ tastyDebug }) => {
    try {
      tastyDebug.install();
    } catch (e) {
      console.warn('tastyDebug installation failed:', e);
    }
  });
}

export const parameters = {
  options: {
    storySort: {
      order: [
        'Getting Started',
        [
          'Overview',
          'Usage',
          'Root',
          'Colors',
          'Theming',
          'Typography',
          'Create Component',
          'Utilities',
          'Base Properties',
          'Field Properties',
          'CollectionItem',
          'Complex Layout',
          'Advanced States',
        ],
        'Actions',
        'Content',
        'Forms',
        'Helpers',
        'Layout',
        'Navigation',
        'Overlays',
        'Status',
        'Other',
        '*',
      ],
    },
  },
  docs: {
    container: ThemedDocsContainer,
  },
  // `storybook-dark-mode` configuration. No `current` so the addon resolves
  // OS `prefers-color-scheme` on first load. `stylePreview: false` keeps the
  // addon from also injecting dark/light classes on the preview body — the
  // `data-scheme` attribute set by `color-scheme-bridge` is the only signal
  // we care about (see `src/components/Root/Root.tsx` and `src/tokens/palette.ts`).
  darkMode: {
    dark: darkTheme,
    light: lightTheme,
    stylePreview: false,
  },
  // Storybook's `addon-backgrounds` injects `.sb-show-main { background: … !important }`
  // when an option is selected, which overrides the body's `#surface` fill from
  // `src/components/GlobalStyles/GlobalStyles.tsx`. Disable it globally so the body's
  // scheme-aware Glaze background shows through (dark/light). Stories can still
  // override via `parameters.backgrounds = { disable: false, … }`.
  // NOTE: the addon's parameter is `disable` (not `disabled`) — the latter is
  // silently ignored, leaving the addon active and its toolbar still able to
  // inject a !important background. See:
  //   https://github.com/storybookjs/storybook/blob/v10.3.4/docs/_snippets/addon-backgrounds-disabled.md
  backgrounds: {
    disable: true,
  },
  actions: {
    // Disable only while the test runner is active
    disable: isChromatic() || process.env.NODE_ENV === 'test',
  },
};

// Toolbar switch to preview every shipped UI Kit locale. It drives the shared
// i18next instance (owned by the UI Kit and provided through `Root` via
// `I18nextProvider`), so flipping it re-renders all built-in strings — the same
// mechanism a host app (Cube Cloud) uses when it calls `changeLanguage`.
export const globalTypes = {
  locale: {
    name: 'Locale',
    description: 'UI Kit language',
    defaultValue: 'en-US',
    toolbar: {
      icon: 'globe',
      dynamicTitle: true,
      items: SUPPORTED_LOCALES.map((value) => ({
        value,
        title: LOCALE_LABELS[value],
      })),
    },
  },
};

let latestRequestedLocale = 'en-US';
let localeChangeQueue = Promise.resolve();

function changeStorybookLocale(i18n, locale) {
  latestRequestedLocale = locale;
  localeChangeQueue = localeChangeQueue
    .catch(() => undefined)
    .then(async () => {
      // Serialize changes and always converge on the latest toolbar value. This
      // prevents a slower, older changeLanguage() call from winning the race.
      while (i18n.language !== latestRequestedLocale) {
        await i18n.changeLanguage(latestRequestedLocale);
      }
    });

  return localeChangeQueue;
}

const LocaleDecorator = (Story, context) => {
  const locale = context.globals.locale ?? 'en-US';
  const i18n = getI18n();

  useEffect(() => {
    async function applyLocale() {
      await changeStorybookLocale(i18n, locale);
    }

    void applyLocale().catch((error) => {
      console.error('Failed to change Storybook locale:', error);
    });
  }, [i18n, locale]);

  return (
    <Root fontDisplay="auto">
      <Story />
    </Root>
  );
};

export const decorators = [LocaleDecorator];
export const tags = ['autodocs'];
