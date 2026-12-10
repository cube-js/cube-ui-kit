import { ReactNode } from 'react';

import { renderWithRoot, screen, userEvent, waitFor } from '../test';

import { Button } from './Button/Button';
import { Dialog } from './Dialog/Dialog';
import { DialogTrigger } from './Dialog/DialogTrigger';
import { ItemTable } from './ItemTable/ItemTable';
import { TagInput } from './TagInput/TagInput';
import { TextArea } from './TextArea/TextArea';

/**
 * A popover scales in from .9 on both axes as it opens, and what mounts in it
 * measures itself then. A width read from a client rect is a tenth short, and
 * nothing measures again when the scale ends: a `ResizeObserver` doesn't
 * report a transform. So these measure widths in layout pixels.
 *
 * In a browser because the assertions are about layout.
 */

async function openPopover(content: ReactNode) {
  renderWithRoot(
    <DialogTrigger type="popover">
      <Button>Open</Button>
      <Dialog aria-label="Popover">{content}</Dialog>
    </DialogTrigger>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Open' }));

  const dialog = await screen.findByRole('dialog');

  // Past the opening: the rect is as wide as the layout again.
  await waitFor(() =>
    expect(dialog.getBoundingClientRect().width).toBeCloseTo(
      dialog.offsetWidth,
      0,
    ),
  );

  return dialog;
}

it('gives an autoSize TextArea the rows its full width needs', async () => {
  const typography = {
    fontFamily: 'monospace',
    fontSize: '16px',
    lineHeight: '16px',
    letterSpacing: '0',
  } as const;
  let text = '';

  function Note({ qa }: { qa: string }) {
    return (
      <div style={{ width: 240 }}>
        <TextArea
          autoSize
          qa={qa}
          rows={1}
          aria-label="Note"
          defaultValue={text}
          inputStyles={typography}
        />
      </div>
    );
  }

  // The same field outside the popover gives the width its text wraps in.
  renderWithRoot(<Note qa="Reference" />);

  const reference = screen.getByTestId('Reference');
  const style = getComputedStyle(reference);
  const contentWidth =
    reference.clientWidth -
    parseFloat(style.paddingLeft) -
    parseFloat(style.paddingRight);
  const context = document.createElement('canvas').getContext('2d')!;

  context.font = `${style.fontSize} ${style.fontFamily}`;

  // One line at the full width, two at nine tenths of it.
  text = 'x'.repeat(
    Math.floor((contentWidth * 0.95) / context.measureText('x').width),
  );

  await openPopover(<Note qa="Field" />);

  const field = screen.getByTestId('Field') as HTMLTextAreaElement;
  const fieldStyle = getComputedStyle(field);
  const frame = (
    [
      'paddingTop',
      'paddingBottom',
      'borderTopWidth',
      'borderBottomWidth',
    ] as const
  ).reduce((sum, prop) => sum + parseFloat(fieldStyle[prop]), 0);

  expect(field.value).toBe(text);
  // One row of 16px.
  expect((field.offsetHeight - frame) / 16).toBeCloseTo(1, 1);
});

it('reserves the full width of a TagInput’s controls inside the box', async () => {
  await openPopover(
    <TagInput
      isClearable
      aria-label="Tags"
      tagPlacement="inside"
      defaultValue={['one', 'two']}
      fieldStyles={{ width: '40x' }}
    >
      <TagInput.Item key="one">one</TagInput.Item>
      <TagInput.Item key="two">two</TagInput.Item>
    </TagInput>,
  );

  const box = screen.getByTestId('InputWrapper');
  const suffix = box.querySelector<HTMLElement>(
    ':scope > [data-element="Suffix"]',
  )!;
  const gap = parseFloat(getComputedStyle(box).columnGap) || 0;
  const space = parseFloat(box.style.getPropertyValue('--suffix-space'));

  expect(Math.abs(space - (suffix.offsetWidth + gap))).toBeLessThan(1);
});

it('fits a content-width ItemTable column to its cells', async () => {
  await openPopover(
    <ItemTable
      data={[
        { id: 'a', name: 'A name long enough to need its room', note: '' },
      ]}
      columns={[
        { key: 'name', title: 'Name', width: 'content' },
        { key: 'note', title: 'Note' },
      ]}
      getRowKey={(row) => row.id}
      paginationMode="off"
      isRowMoveAnimated={false}
      width="480px"
      height="160px"
    />,
  );

  const label = screen
    .getByRole('grid')
    .querySelector<HTMLElement>(
      'tbody [data-element="Cell"][data-key="name"] [data-qa="TextItem"]',
    )!;

  expect(label.scrollWidth).toBe(label.clientWidth);
});
