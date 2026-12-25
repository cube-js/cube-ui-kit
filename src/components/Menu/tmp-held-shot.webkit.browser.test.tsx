import { server } from 'vitest/browser';

import { renderWithRoot, screen } from '../../test/render';
import { Button } from '../Button/Button';

// Fails on purpose: proves that CI keeps the screenshot.
it.runIf(server.browser === 'webkit')('keeps a screenshot', () => {
  renderWithRoot(<Button>Failed on purpose</Button>);
  expect(screen.getByRole('button')).toHaveTextContent('Another label');
});
