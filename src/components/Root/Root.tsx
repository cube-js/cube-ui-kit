import {
  BASE_STYLES,
  BaseProps,
  BLOCK_STYLES,
  configure,
  filterBaseProps,
  setGlobalPredefinedStates,
  tasty,
  TastyBatchProvider,
} from '@tenphi/tasty';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ModalProvider } from 'react-aria';

import { AMBIENT_PREDEFINED_STATES } from '../../hooks/use-scheme';
import { I18nProvider } from '../../i18n/I18nProvider';
import { EventBusProvider } from '../../providers/EventBusProvider';
import { NavigationAdapter } from '../../providers/navigation.types';
import { Provider } from '../../providers/Provider';
import {
  TrackingProps,
  TrackingProvider,
} from '../../providers/TrackingProvider';
import { PaletteConfig, setPaletteConfig } from '../../tokens/palette-config';
import { MOBILE_STATE } from '../../utils/mobile-viewport';
import { extractStyles } from '../../utils/styles';
import { TASTY_VERSION, VERSION } from '../../version';
import { AlertDialogApiProvider } from '../AlertDialog/AlertDialogApiProvider';
import { GlobalStyles } from '../GlobalStyles/GlobalStyles';
import { OverlayProvider } from '../Notifications/OverlayProvider';
import { PortalProvider } from '../Portal/PortalProvider';

import type { i18n as I18nInstance } from 'i18next';

// Color-scheme aliases for the Glaze-generated palette (see `src/tokens/palette.ts`).
// Attribute opt-in wins over system preference:
//   <html data-scheme="dark">    → forces the dark scheme
//   <html data-contrast="high">  → forces the high-contrast scheme
// Otherwise falls back to the user's `prefers-color-scheme` / `prefers-contrast`.
// `@reduced-motion`, registered beside them, follows `prefers-reduced-motion:
// reduce` alone.
//
// The strings live in `use-scheme.ts`, which also reads the same two conditions
// from JS (`useScheme()` / `useHighContrast()`) — one definition, so the CSS and
// the JS answers cannot drift apart.
setGlobalPredefinedStates({
  ...AMBIENT_PREDEFINED_STATES,
  // A viewport too narrow for the desktop layout. `<Button collapseState>`
  // collapses there. Cube Cloud defines the same value.
  '@mobile': MOBILE_STATE,
});

configure({
  // Collapse the kit's stylesheet writes into one style invalidation per commit
  // instead of one per component. Only takes effect inside a
  // `<TastyBatchProvider>` window, and windows have to be opened per portal
  // boundary because a commit that mounts a portal does not re-render `<Root>`.
  // The kit opens three: here, in `<Portal>` (tooltips, Select and
  // ListBoxPopover lists, notifications, AlertDialogZone) and in `<Overlay>`
  // (popovers, modals, trays — i.e. Dialog and Menu). Writes in any commit
  // without a window go straight through exactly as before, so a
  // `useLayoutEffect` can never measure an element whose rules have not landed.
  batchInjection: true,
  units: {
    x: 'var(--gap)',
    r: 'var(--radius)',
    cr: 'var(--card-radius)',
    bw: 'var(--border-width)',
    ow: 'var(--outline-width)',
  },
  recipes: {
    reset: {
      margin: 0,
      padding: 0,
      border: 0,
      outline: 0,
      boxSizing: 'border-box',
    },
    button: {
      appearance: 'none',
      touchAction: 'manipulation',
      textDecoration: 'none',
      '-webkit-tap-highlight-color': 'transparent',
      fill: '#clear',
      color: 'inherit',
      cursor: {
        '': 'default',
        ':is(a)': 'pointer',
        ':is(button)': '$pointer',
        disabled: 'not-allowed',
      },
    },
    input: {
      appearance: 'none',
      wordSpacing: 'initial',
      color: 'inherit',
      fill: '#clear',
    },
    'input-autofill': {
      // The input's own state, also where the input is a sub-element.
      '@autofill': '@own(:-webkit-autofill | :autofill)',
      // One kept focusable for its tooltip is disabled only through ARIA.
      '@autofill-disabled':
        '@autofill & @own(:disabled | [aria-disabled="true"])',
      appearance: {
        '@autofill': 'none',
      },
      '-webkit-text-fill-color': {
        '': 'currentColor',
        '@autofill': '#primary-text',
        // The nearest color set through Tasty, usually the box's. Not
        // `#current`: the browser forces the input's `color`.
        '@autofill-disabled': '$current-color',
      },
      caretColor: {
        '@autofill': '#primary-text',
      },
      // Hides the browser's autofill color, which is `!important`, by clipping
      // it to the text, which `-webkit-text-fill-color` paints over. A cover
      // painted on the input would also hide the fill of the box around it.
      // So the input leaves its fill to that box, and doesn't transition it:
      // the clip ends at once, and the color would fade out in plain sight.
      backgroundClip: {
        '@autofill': 'text',
        // The disabled color is translucent, so the browser's would show
        // through it. This clips that to the input's border, which is absent or
        // opaque. Firefox supports it since 162.
        '@autofill-disabled & @supports(background-clip: border-area)':
          'border-area',
      },
      // Chromium's light autofill color would show at the edges of light text.
      // This picks its dark one.
      colorScheme: {
        '@autofill & @dark': 'dark',
      },
      preset: {
        '@autofill': 'inherit',
      },
      '-webkit-opacity': {
        '': false,
        '[disabled]': '1',
      },
    },
    'input-placeholder': {
      '-webkit-text-fill-color': '#placeholder',
      color: '#placeholder',
    },
    'input-search-cancel-button': {
      hide: true,
      appearance: 'none',
    },
  },
});

const RootElement = tasty({
  id: 'cube-ui-kit-root',
  styles: {
    display: 'contents',
    color: '#dark-02',
    preset: 't3',
  },
});

const STYLES = [...BASE_STYLES, ...BLOCK_STYLES];

export interface CubeRootProps extends BaseProps {
  tokens?: { [key: string]: string };
  /**
   * Tune the generated color palette. Every zone — `accent`, `base` and each status
   * theme — takes the same seed: a color, or `{ hue, saturation }`. Plus the global
   * `surfaceMode`, `pastel` and `contrastLevel`. Omitted fields take their default, so
   * this prop describes the whole palette and dropping a field from it drops the
   * customization.
   *
   * Removing the prop entirely is the one thing that does *not* reset the
   * palette, so `<Root>` with no `palette` cannot clobber a host's imperative
   * `setPaletteConfig()` call. Pass `{}` to ask for the default.
   *
   * The first mount applies it during render, so the first paint is already
   * tuned; a later change applies in a layout effect, before paint.
   *
   * The palette is global process state, so this is a declarative wrapper over
   * `setPaletteConfig()`; both drive the same store, and the last write wins.
   * Root's layout effect runs after its descendants' in the same commit, so a
   * descendant's `setPaletteConfig()` from a layout effect in that commit loses
   * to the prop; write from a passive effect or an event handler instead.
   * See `Getting Started/Theming` in Storybook.
   */
  palette?: PaletteConfig;
  bodyStyles?: { [key: string]: string };
  fontDisplay?: 'auto' | 'block' | 'swap' | 'fallback' | 'optional';
  fonts?: boolean;
  publicUrl?: string;
  navigation?: NavigationAdapter;
  font?: string;
  monospaceFont?: string;
  /** @deprecated Tokens are now always applied via GlobalStyles */
  applyLegacyTokens?: boolean;
  tracking?: TrackingProps;
  cursorStrategy?: 'web' | 'native';
  /**
   * i18next instance for this tree. During SSR, pass a request-local instance
   * created with `createUIKitI18n(locale)`.
   */
  i18n?: I18nInstance;
  /** Override the React Aria formatting locale. */
  locale?: string;
}

export function Root(allProps: CubeRootProps) {
  let {
    children,
    /** Raw css styles for body element */
    bodyStyles,
    fontDisplay = 'swap',
    fonts,
    publicUrl,
    navigation,
    font,
    monospaceFont,
    applyLegacyTokens: _applyLegacyTokens, // deprecated, ignored
    tracking,
    cursorStrategy = 'web',
    style,
    tokens,
    palette,
    i18n,
    locale,
    ...props
  } = allProps;

  // The first mount applies the palette during render, so the first paint and
  // SSR output already use it and `GlobalStyles` below reads it directly. A lazy
  // initializer runs once per mount, which React Compiler preserves; a `useMemo`
  // compiles to a call on every render. A later change waits for the layout
  // effect: a write notifies every palette subscriber, and React rejects
  // updating another component while this one renders. Updates from a layout
  // effect still land before paint. `setPaletteConfig` is a no-op when the
  // resolved config is unchanged, so the effect's mount pass, an inline object
  // literal and StrictMode's double calls cost nothing.
  //
  // A `<Root>` that mounts while another tree already subscribes, with a
  // different palette, still notifies that tree during its first render.
  useState(() => {
    if (palette) setPaletteConfig(palette);
  });

  useLayoutEffect(() => {
    if (palette) setPaletteConfig(palette);
  }, [palette]);

  const ref = useRef(null);

  const [rootRef, setRootRef] = useState();

  useEffect(() => {
    if (!rootRef) {
      // @ts-ignore
      setRootRef(ref?.current);
    }
  }, []);

  const styles = extractStyles(props, STYLES);

  return (
    <TastyBatchProvider>
      <I18nProvider i18n={i18n} locale={locale}>
        <Provider navigation={navigation} root={rootRef}>
          <TrackingProvider event={tracking?.event}>
            <RootElement
              ref={ref}
              data-uikit={VERSION}
              data-tasty={TASTY_VERSION}
              data-font-display={fontDisplay}
              {...filterBaseProps(props, { eventProps: true })}
              styles={styles}
              tokens={{
                $pointer: cursorStrategy === 'web' ? 'pointer' : 'default',
                ...tokens,
              }}
              // oxlint-disable-next-line tasty/no-style-prop -- forwards the consumer's public `style` prop
              style={style}
            >
              <GlobalStyles
                bodyStyles={bodyStyles}
                publicUrl={publicUrl}
                fonts={fonts}
                font={font}
                monospaceFont={monospaceFont}
                fontDisplay={fontDisplay}
              />
              <ModalProvider>
                <PortalProvider value={ref}>
                  <EventBusProvider>
                    <OverlayProvider>
                      <AlertDialogApiProvider>
                        {children}
                      </AlertDialogApiProvider>
                    </OverlayProvider>
                  </EventBusProvider>
                </PortalProvider>
              </ModalProvider>
            </RootElement>
          </TrackingProvider>
        </Provider>
      </I18nProvider>
    </TastyBatchProvider>
  );
}
