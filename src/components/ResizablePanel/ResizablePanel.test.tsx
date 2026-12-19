import { renderWithRoot, screen } from '../../test';

import { ResizablePanel } from './ResizablePanel';

describe('<ResizablePanel />', () => {
  it('applies handlerStyles to the resize handle, not the panel', () => {
    renderWithRoot(
      <ResizablePanel
        qa="Resizable"
        size={240}
        handlerStyles={{ opacity: '0.5' }}
      />,
    );

    expect(getComputedStyle(screen.getByTestId('ResizeHandler')).opacity).toBe(
      '0.5',
    );
    expect(getComputedStyle(screen.getByTestId('Resizable')).opacity).not.toBe(
      '0.5',
    );
  });
});
