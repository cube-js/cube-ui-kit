import { tasty } from '@tenphi/tasty';

export const StyledCommandMenu = tasty({
  qa: 'CommandMenu',
  styles: {
    display: 'grid',
    flow: 'row',
    gridColumns: 'minmax(0, 1fr)',
    gridRows: {
      '': 'max-content minmax(0, 1fr)',
      header: 'max-content max-content minmax(0, 1fr)',
      footer: 'max-content minmax(0, 1fr) max-content max-content',
      'header & footer':
        'max-content max-content minmax(0, 1fr) max-content max-content',
    },
    placeContent: 'stretch',
    placeItems: 'stretch',
    fill: '#surface',
    border: '#border',
    radius: '(1cr + 1bw)',
    // The header and footer round to the box's inner corners.
    '$list-inner-radius': '1cr',
    shadow: {
      '': false,
      // Same as Menu (`src/components/Menu/styled.tsx`) — use the
      // `$shadow` token instead of a literal `#dark.05` shadow so the
      // popover shadow stays a true *dark* shadow in dark mode.
      'popover | tray': '$shadow',
    },
    overflow: 'hidden',
    height: {
      '': 'initial',
      popover: 'initial max-content (50vh - $size-md)',
      // The cap `Tray` sets on itself: a larger one ends below the screen.
      tray: 'initial max-content 90dvh',
    },
    // The tray's cap includes the border.
    boxSizing: { '': false, tray: 'border-box' },
  },
});

export const StyledSearchInput = tasty({
  qa: 'SearchInput',
  as: 'input',
  styles: {
    recipe: 'reset input / input-autofill',
    display: 'grid',
    width: '100%',
    color: '#dark',
    border: '#border bottom',
    // Not the fill (the `input-autofill` recipe says why).
    transition: 'color',
    radius: 0,
    textAlign: 'left',
    preset: 't3',
    userSelect: 'auto',
    height: '($size + 1x)',
    padding: {
      '': '.5x 1.5x',
      prefix: '0 1.5x 0 .5x',
    },

    $size: {
      '': '$size-md',
      'size=small': '$size-sm',
      'size=medium': '$size-md',
      'size=large': '$size-lg',
    },

    Placeholder: {
      $: '&::placeholder',
      recipe: 'input-placeholder',
    },
    '&::-webkit-search-cancel-button': {
      recipe: 'input-search-cancel-button',
    },
  },
});

export const StyledLoadingWrapper = tasty({
  qa: 'LoadingWrapper',
  styles: {
    display: 'flex',
    padding: '2x',
    placeContent: 'center',
    placeItems: 'center',
    color: '#dark-03',
  },
});

export const StyledEmptyState = tasty({
  qa: 'EmptyState',
  styles: {
    display: 'flex',
    padding: '2x',
    placeContent: 'center',
    placeItems: 'center',
    color: '#dark-03',
    preset: 't3',
  },
});

export const StyledMenuWrapper = tasty({
  qa: 'MenuWrapper',
  styles: {
    display: 'grid',
    flow: 'row',
    gridColumns: 'minmax(0, 1fr)',
    placeContent: 'stretch',
    placeItems: 'stretch',
    width: '100%',
    overflow: 'auto',
    scrollbar: 'styled',
  },
});
