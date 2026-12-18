import { createRef } from 'react';

import { renderWithRoot, screen } from '../../test';

import { CubeFullLogo, CubeLogo, CubeWordmark } from './CubeLogo';

describe('<CubeLogo />', () => {
  it('renders both scheme marks so the swap is CSS-only', () => {
    renderWithRoot(<CubeLogo />);
    const el = screen.getByTestId('CubeLogo');

    expect(el.querySelector('[data-element="LightMark"]')).toBeInTheDocument();
    expect(el.querySelector('[data-element="DarkMark"]')).toBeInTheDocument();
  });

  it('exposes an accessible name', () => {
    renderWithRoot(<CubeLogo />);

    expect(screen.getByRole('img', { name: 'Cube' })).toBeInTheDocument();
  });

  it.each([
    ['light', 'block', 'none'],
    ['dark', 'none', 'block'],
  ] as const)('pins the %s mark when asked', (scheme, light, dark) => {
    renderWithRoot(<CubeLogo scheme={scheme} />);
    const el = screen.getByTestId('CubeLogo');
    const mark = (name: string) =>
      getComputedStyle(el.querySelector(`[data-element="${name}"]`)!).display;

    expect(mark('LightMark')).toBe(light);
    expect(mark('DarkMark')).toBe(dark);
  });

  it('keeps scheme off the DOM', () => {
    renderWithRoot(<CubeLogo scheme="dark" />);

    expect(screen.getByTestId('CubeLogo')).not.toHaveAttribute('scheme');
  });

  it('drives sizing from the size prop', () => {
    renderWithRoot(<CubeLogo size="32px" />);

    // `Icon` maps `size` onto font-size; its own width/height are 1em, so both
    // axes follow it for the square mark.
    expect(getComputedStyle(screen.getByTestId('CubeLogo')).fontSize).toBe(
      '32px',
    );
  });
});

describe('<CubeFullLogo />', () => {
  it('renders the mark and the wordmark', () => {
    renderWithRoot(<CubeFullLogo />);
    const el = screen.getByTestId('CubeFullLogo');

    expect(el.querySelector('[data-element="LightMark"]')).toBeInTheDocument();
    expect(el.querySelector('[data-element="DarkMark"]')).toBeInTheDocument();
    // mark light + mark dark + wordmark
    expect(el.querySelectorAll('path')).toHaveLength(3);
  });

  it('takes only the height from size and lets width follow the ratio', () => {
    renderWithRoot(<CubeFullLogo size="24px" />);
    const styles = getComputedStyle(screen.getByTestId('CubeFullLogo'));

    expect(styles.fontSize).toBe('24px');
    // Width must NOT be pinned to a square 1em the way `Icon` does by default.
    expect(styles.width).toBe('auto');
    expect(styles.aspectRatio.replace(/\s/g, '')).toBe('98/28');
  });

  it('keeps the wider viewBox so the wordmark is not cropped', () => {
    renderWithRoot(<CubeFullLogo />);
    const svg = screen.getByTestId('CubeFullLogo').querySelector('svg');

    expect(svg).toHaveAttribute('viewBox', '0 0 98 28');
  });
});

describe('<CubeWordmark />', () => {
  it('renders the wordmark alone, on its slice of the full canvas', () => {
    renderWithRoot(<CubeWordmark />);
    const el = screen.getByTestId('CubeWordmark');

    expect(el.querySelectorAll('path')).toHaveLength(1);
    expect(
      el.querySelector('[data-element="LightMark"]'),
    ).not.toBeInTheDocument();
    // x 33–98 of the full logo: no mark and no gap before the wordmark.
    expect(el.querySelector('svg')).toHaveAttribute('viewBox', '33 0 65 28');
  });

  it('draws the same artwork as the full logo', () => {
    renderWithRoot(
      <>
        <CubeFullLogo />
        <CubeWordmark />
      </>,
    );
    const full = screen.getByTestId('CubeFullLogo').querySelectorAll('path');
    const wordmark = screen.getByTestId('CubeWordmark').querySelector('path');

    expect(wordmark?.getAttribute('d')).toBe(
      full[full.length - 1].getAttribute('d'),
    );
  });

  it('exposes an accessible name', () => {
    renderWithRoot(<CubeWordmark />);

    expect(screen.getByRole('img', { name: 'Cube' })).toBeInTheDocument();
  });

  it('leaves the name to the control around it when aria-hidden', () => {
    renderWithRoot(
      <button type="button" aria-label="Cube home">
        <CubeWordmark aria-hidden />
      </button>,
    );

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cube home' })).toBeVisible();
  });

  it('takes only the height from size and lets width follow the ratio', () => {
    renderWithRoot(<CubeWordmark size="24px" />);
    const styles = getComputedStyle(screen.getByTestId('CubeWordmark'));

    expect(styles.fontSize).toBe('24px');
    // Width must NOT be pinned to a square 1em the way `Icon` does by default.
    expect(styles.width).toBe('auto');
    expect(styles.aspectRatio.replace(/\s/g, '')).toBe('65/28');
  });

  it('passes its ref to the root element', () => {
    const ref = createRef<HTMLSpanElement>();

    renderWithRoot(<CubeWordmark ref={ref} />);

    expect(ref.current).toBe(screen.getByTestId('CubeWordmark'));
  });
});
