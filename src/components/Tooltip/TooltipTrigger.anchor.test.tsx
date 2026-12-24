import { Profiler } from 'react';

import { hoverWithPointer, renderWithRoot, screen, waitFor } from '../../test';
import { ItemButton } from '../ItemButton/ItemButton';

import { TooltipProvider } from './TooltipProvider';

import type { RefObject } from 'react';

const COUNT = 30;

/**
 * The item is found when a tooltip opens. A list of closed ones must not look
 * for it, and opening one must render neither its item nor another label.
 */
it('costs nothing while the tooltip is closed', async () => {
  const closest = vi.spyOn(Element.prototype, 'closest');
  const getItemLookups = () =>
    closest.mock.calls.filter(([selector]) =>
      selector.includes('[data-listboxitem]'),
    );
  const onLabelRender = vi.fn();
  const onRowRender = vi.fn();
  const names = Array.from({ length: COUNT }, (_, i) => `Row ${i}`);

  const Row = ({ name }: { name: string }) => {
    onRowRender(name);

    return (
      <ItemButton>
        <Profiler id={name} onRender={onLabelRender}>
          <TooltipProvider title={`About ${name}`} anchor="item" delay={0}>
            {(props, ref) => (
              <span {...props} ref={ref as RefObject<HTMLSpanElement>}>
                {name}
              </span>
            )}
          </TooltipProvider>
        </Profiler>
      </ItemButton>
    );
  };

  renderWithRoot(
    <>
      {names.map((name) => (
        <Row key={name} name={name} />
      ))}
    </>,
  );

  expect(onRowRender).toHaveBeenCalledTimes(COUNT);
  expect(onLabelRender).toHaveBeenCalledTimes(COUNT);
  expect(getItemLookups()).toHaveLength(0);

  onRowRender.mockClear();
  onLabelRender.mockClear();
  await hoverWithPointer(screen.getByText('Row 3'));
  await waitFor(() => expect(screen.getByRole('tooltip')).toBeInTheDocument());

  expect(getItemLookups()).not.toHaveLength(0);
  expect(onRowRender).not.toHaveBeenCalled();
  expect(new Set(onLabelRender.mock.calls.map(([id]) => id))).toEqual(
    new Set(['Row 3']),
  );
});
