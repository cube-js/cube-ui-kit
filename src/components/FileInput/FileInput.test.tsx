import { act, fireEvent, render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';

import { renderWithRoot } from '../../test/render';
import { Root } from '../Root/Root';
import { TooltipProvider } from '../Tooltip/TooltipProvider';

import { FileInput } from './FileInput';

import type { FocusableRefValue } from '@react-types/shared';

describe('FileInput value and selection lifecycle', () => {
  it.each(['file', 'text'] as const)(
    'keeps uncontrolled %s uploads usable without a form',
    async (type) => {
      const onChange = vi.fn();
      const view = renderWithRoot(
        <FileInput label="Attachment" type={type} onChange={onChange} />,
      );
      const input = view.getByLabelText('Attachment', {
        selector: 'input',
      }) as HTMLInputElement;
      await userEvent.upload(
        input,
        new File(['contents'], 'report.txt', { type: 'text/plain' }),
      );
      await waitFor(() =>
        expect(view.getByText('report.txt')).toBeInTheDocument(),
      );
      expect(input.files).toHaveLength(1);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange.mock.calls[0][0]).toContain(
        type === 'file' ? 'report.txt' : 'contents',
      );
    },
  );

  it('updates a controlled filename without emitting a change or restoring native file bytes', () => {
    const onChange = vi.fn();
    const view = renderWithRoot(
      <FileInput label="Attachment" value="initial.txt" onChange={onChange} />,
    );
    expect(view.getByText('initial.txt')).toBeInTheDocument();
    view.rerender(
      <FileInput
        label="Attachment"
        value="replacement.txt"
        onChange={onChange}
      />,
    );
    expect(view.queryByText('initial.txt')).not.toBeInTheDocument();
    expect(view.getByText('replacement.txt')).toBeInTheDocument();
    expect(
      (
        view.getByLabelText('Attachment', {
          selector: 'input',
        }) as HTMLInputElement
      ).files,
    ).toHaveLength(0);
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('opens the file dialog with %s', async (_, key) => {
    const view = renderWithRoot(<FileInput label="Attachment" />);
    const input = view.getByLabelText('Attachment', {
      selector: 'input',
    }) as HTMLInputElement;
    const click = vi.spyOn(input, 'click');

    await userEvent.tab();
    expect(view.getByRole('button', { name: /Attachment/ })).toHaveFocus();

    await userEvent.keyboard(key);
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('keeps the native input out of the button and away from assistive technology', () => {
    const view = renderWithRoot(<FileInput label="Attachment" />);
    const input = view.getByTestId('FileInput');

    expect(view.getByRole('button').querySelector('input')).toBeNull();
    expect(view.getByTestId('FileInputWrapper')).toContainElement(input);
    expect(input).toHaveAttribute('aria-hidden', 'true');
    expect(input).toHaveAttribute('tabindex', '-1');
  });

  // A screen reader clicks the button with no key event before it.
  it('opens the file dialog on a click of the button itself', () => {
    const view = renderWithRoot(<FileInput label="Attachment" />);
    const click = vi.spyOn(
      view.getByTestId('FileInput') as HTMLInputElement,
      'click',
    );

    act(() => view.getByRole('button').click());
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('marks the box as hovered and pressed, and focuses the button, on a press of the native input', async () => {
    const user = userEvent.setup();
    const view = renderWithRoot(<FileInput label="Attachment" />);
    const input = view.getByTestId('FileInput');
    const box = view.getByTestId('FileInputWrapper');

    await user.hover(input);
    expect(box).toHaveAttribute('data-hovered');

    await user.pointer({ keys: '[MouseLeft>]', target: input });
    expect(box).toHaveAttribute('data-pressed');
    expect(view.getByRole('button')).toHaveFocus();

    await user.pointer({ keys: '[/MouseLeft]', target: input });
    await waitFor(() => expect(box).not.toHaveAttribute('data-pressed'));
  });

  it('focuses the button on a press of its label', async () => {
    const view = renderWithRoot(<FileInput label="Attachment" />);

    await userEvent.click(view.getByText('Attachment'));
    expect(view.getByRole('button')).toHaveFocus();
  });

  it('opens a tooltip around it when the pointer is over the native input', async () => {
    const view = renderWithRoot(
      <TooltipProvider title="PDF only" delay={0}>
        <FileInput label="Attachment" />
      </TooltipProvider>,
    );

    await userEvent.hover(view.getByTestId('FileInput'));
    expect(await view.findByRole('tooltip')).toHaveTextContent('PDF only');
    expect(view.getByRole('button')).toHaveAccessibleDescription('PDF only');
    // The box takes the tooltip's handlers, not a Tab stop or a description.
    const box = view.getByTestId('FileInputWrapper');
    expect(box).not.toHaveAttribute('tabindex');
    expect(box).not.toHaveAttribute('aria-describedby');
  });

  it('reports one button press for a pointer, a key and a click of the button', async () => {
    const event = vi.fn();
    const view = render(
      <Root tracking={{ event }}>
        <FileInput label="Attachment" />
      </Root>,
    );
    const button = view.getByRole('button');
    const presses = [
      () => userEvent.click(view.getByTestId('FileInput')),
      () => userEvent.keyboard('{Enter}'),
      () => userEvent.keyboard(' '),
      () => act(() => button.click()),
    ];

    for (const press of presses) {
      event.mockClear();
      await press();
      expect(event).toHaveBeenCalledTimes(1);
      expect(event).toHaveBeenCalledWith(
        'Button Press',
        { qa: 'FileInputWrapper' },
        view.getByTestId('FileInputWrapper'),
      );
    }
  });

  it('hands its ref the box, and focuses the button', () => {
    const ref = createRef<FocusableRefValue<HTMLElement>>();
    const view = renderWithRoot(<FileInput ref={ref} label="Attachment" />);

    expect(ref.current?.UNSAFE_getDOMNode()).toBe(
      view.getByTestId('FileInputWrapper'),
    );
    act(() => ref.current?.focus());
    expect(view.getByRole('button')).toHaveFocus();
  });

  it('refuses a dropped file while read-only, and still takes focus', async () => {
    const onClick = vi.fn();
    const view = renderWithRoot(
      <FileInput isReadOnly label="Attachment" inputProps={{ onClick }} />,
    );
    const input = view.getByLabelText('Attachment', { selector: 'input' });
    const box = view.getByTestId('FileInputWrapper');
    const dataTransfer = { dropEffect: 'copy' };

    fireEvent.dragEnter(input);
    expect(box).not.toHaveAttribute('data-drag-hover');

    // `false` when the default, taking the file, is prevented.
    expect(fireEvent.dragOver(input, { dataTransfer })).toBe(false);
    expect(dataTransfer.dropEffect).toBe('none');
    expect(fireEvent.drop(input, { dataTransfer })).toBe(false);

    await userEvent.tab();
    expect(view.getByRole('button', { name: /Attachment/ })).toHaveFocus();

    // The caller's own handler still runs over the refused click.
    expect(fireEvent.click(input)).toBe(false);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('refuses a file picked in a dialog opened before it turned read-only', () => {
    const onChange = vi.fn();
    const input = (isReadOnly: boolean) => (
      <FileInput
        label="Attachment"
        isReadOnly={isReadOnly}
        onChange={onChange}
      />
    );
    const view = renderWithRoot(input(false));

    view.rerender(input(true));

    const native = view.getByLabelText('Attachment', {
      selector: 'input',
    }) as HTMLInputElement;

    // jsdom gives a picked file no path of its own.
    Object.defineProperty(native, 'value', {
      value: 'C:\\fakepath\\late.txt',
      writable: true,
    });
    fireEvent.change(native, {
      target: { files: [new File(['late'], 'late.txt')] },
    });

    expect(onChange).not.toHaveBeenCalled();
    expect(view.queryByText('late.txt')).toBeNull();
    expect(native.value).toBe('');
  });

  it('aborts a pending text read when replaced or unmounted', async () => {
    const readers: FileReader[] = [];
    const original = globalThis.FileReader;
    const read = vi
      .spyOn(original.prototype, 'readAsText')
      .mockImplementation(() => {});
    const abort = vi.spyOn(original.prototype, 'abort');
    vi.stubGlobal(
      'FileReader',
      class extends original {
        constructor() {
          super();
          readers.push(this);
        }
      },
    );
    try {
      const onChange = vi.fn();
      const view = renderWithRoot(
        <FileInput label="Attachment" type="text" onChange={onChange} />,
      );
      const input = view.getByLabelText('Attachment', { selector: 'input' });
      await userEvent.upload(input, new File(['one'], 'one.txt'));
      await userEvent.upload(input, new File(['two'], 'two.txt'));
      expect(read).toHaveBeenCalledTimes(2);
      expect(abort.mock.contexts).toContain(readers[0]);
      act(() => view.unmount());
      expect(abort.mock.contexts).toContain(readers[1]);
      expect(onChange).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    }
  });
});
