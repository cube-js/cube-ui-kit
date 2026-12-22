import { render } from '@testing-library/react';
import { useRef } from 'react';

import { useRowMoveAnimation } from './use-row-move-animation';

function Rows({
  isEnabled = true,
  rows,
}: {
  isEnabled?: boolean;
  rows: string[];
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  useRowMoveAnimation({
    isEnabled,
    rows,
    getRowKey: (row) => row,
    bodyRef,
    scrollerRef,
  });

  return (
    <div ref={scrollerRef}>
      <table>
        <tbody ref={bodyRef}>
          {rows.map((key) => (
            <tr key={key} data-element="Row" data-key={key}>
              <td>{key}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const AB = ['a', 'b'];
const BA = ['b', 'a'];

describe('row move animation lifecycle', () => {
  const offsets = vi.fn(function (this: HTMLElement) {
    return Array.from(this.parentElement!.children).indexOf(this) * 40;
  });
  const animate = vi.fn();

  // jsdom lays nothing out and has no Web Animations.
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(
      offsets,
    );
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40);
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(400);
    Element.prototype.animate = animate;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    offsets.mockClear();
    animate.mockClear();
    delete (Element.prototype as Partial<Element>).animate;
  });

  it('skips position reads while disabled and starts from fresh positions when enabled', () => {
    const { rerender } = render(<Rows isEnabled={false} rows={AB} />);
    rerender(<Rows isEnabled={false} rows={BA} />);
    expect(offsets).not.toHaveBeenCalled();

    rerender(<Rows rows={AB} />);
    expect(animate).not.toHaveBeenCalled();

    rerender(<Rows rows={BA} />);
    expect(animate).toHaveBeenCalledTimes(2);
  });

  it('does nothing for reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { rerender } = render(<Rows rows={AB} />);
    rerender(<Rows rows={BA} />);

    expect(offsets).not.toHaveBeenCalled();
    expect(animate).not.toHaveBeenCalled();
  });

  it('sorts without sliding where there are no Web Animations', () => {
    delete (Element.prototype as Partial<Element>).animate;
    const { rerender, container } = render(<Rows rows={AB} />);
    rerender(<Rows rows={BA} />);

    expect(offsets).not.toHaveBeenCalled();
    expect(container).toHaveTextContent('ba');
  });
});
