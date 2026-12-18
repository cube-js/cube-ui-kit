import { renderWithForm, renderWithRoot } from '../../test';
import { Badge } from '../Badge/Badge';
import { Field } from '../Form/Field';
import { Switch } from '../Switch/Switch';
import { Tag } from '../Tag/Tag';
import { TextInput } from '../TextInput/TextInput';

/**
 * Row height is layout, which jsdom does not compute — hence the browser tier.
 * A `Badge` or `Tag` in `labelSuffix` used to sit in a line box inside a block
 * wrapper, and the line's strut grew the row a pixel past a plain label's, so
 * fields in one form stopped lining up once one of them gained a suffix.
 */
function labelHeight(container: HTMLElement) {
  return container.querySelector('[data-qa="Label"]')!.getBoundingClientRect()
    .height;
}

function controlOffset(field: Element) {
  const inputArea = field.querySelector('[data-element="InputArea"]')!;

  return (
    inputArea.getBoundingClientRect().left - field.getBoundingClientRect().left
  );
}

describe('FieldWrapper label row', () => {
  it.each([
    ['Badge', <Badge key="b">3</Badge>],
    ['Tag', <Tag key="t">3</Tag>],
  ])('keeps its height with a %s suffix', (_, suffix) => {
    const plain = renderWithRoot(<TextInput label="Region" />);
    const withSuffix = renderWithRoot(
      <TextInput label="Region" labelSuffix={suffix} />,
    );

    expect(labelHeight(withSuffix.container)).toBe(
      labelHeight(plain.container),
    );
  });

  // `labelSuffix` takes any content. A flex box drops the whitespace between
  // its items, so mixed content must keep flowing inline, or `Up to 10 items`
  // renders as `Up to10items`.
  it('keeps the spaces in a mixed-content suffix', () => {
    const { container } = renderWithRoot(
      <TextInput
        label="Region"
        labelSuffix={
          <>
            <span data-part="lead">Up to</span> <strong>10</strong> items
          </>
        }
      />,
    );

    const lead = container.querySelector('[data-part="lead"]')!;
    const count = container.querySelector('strong')!;

    expect(
      count.getBoundingClientRect().left - lead.getBoundingClientRect().right,
    ).toBeGreaterThan(0);
  });
});

describe('FieldWrapper presentation', () => {
  it.each(['side', 'split'] as const)(
    'uses the full field width without a label in the %s position',
    (labelPosition) => {
      const { container } = renderWithRoot(
        <TextInput
          aria-label="Region"
          labelPosition={labelPosition}
          description="The nearest data center"
          fieldStyles={{ width: '40x', '$label-width': '15x' }}
        />,
      );

      const field = container.querySelector('[data-qa="Field"]')!;
      const inputArea = field.querySelector('[data-element="InputArea"]')!;
      const fieldRect = field.getBoundingClientRect();
      const inputRect = inputArea.getBoundingClientRect();

      expect(inputRect.left).toBeCloseTo(fieldRect.left, 1);
      expect(inputRect.width).toBeCloseTo(fieldRect.width, 1);
    },
  );

  it('keeps a bare supplied label out of layout while the control retains its name', () => {
    const plain = renderWithRoot(
      <div style={{ display: 'flex', width: 320 }}>
        <TextInput isBare aria-label="Unlabeled region" width="100%" />
      </div>,
    );
    const { container, getByRole } = renderWithRoot(
      <div style={{ display: 'flex', width: 320 }}>
        <TextInput
          isBare
          label="Region"
          labelTooltip="Choose the nearest region"
          labelSuffix={<Badge>3</Badge>}
          width="100%"
        />
      </div>,
    );

    const row = container.firstElementChild!;
    const input = getByRole('textbox', { name: 'Region' });
    const plainInput = plain.getByRole('textbox', { name: 'Unlabeled region' });

    expect(container.querySelector('[data-qa="Field"]')).toBeNull();
    expect(input.getBoundingClientRect().width).toBeCloseTo(
      plainInput.getBoundingClientRect().width,
      1,
    );
    expect(row.getBoundingClientRect().height).toBeCloseTo(
      plain.container.firstElementChild!.getBoundingClientRect().height,
      1,
    );
  });
});

/**
 * A side or split field wraps with no breakpoint: when its row cannot hold the
 * label and the control at its natural width, the control moves under the
 * label and takes the row, as under a top label. A compact control stays
 * beside its label. 358px is a 390px phone minus its gutters.
 */
describe('FieldWrapper side and split rows', () => {
  const longLabel = {
    label: 'Display name of the agent space',
    description: 'Shown in the sidebar and in every shared link.',
  };

  function areas(control: HTMLElement) {
    const field = control.closest('[data-qa="Field"]')!;
    const rect = (element: Element) => element.getBoundingClientRect();

    return {
      field: rect(field),
      label: rect(field.querySelector('[data-element="LabelArea"]')!),
      input: rect(field.querySelector('[data-element="InputArea"]')!),
    };
  }

  it.each(['side', 'split'] as const)(
    'puts a text input under a long %s label in a narrow row and stretches it',
    (labelPosition) => {
      const { getByRole } = renderWithForm(
        <TextInput name="name" {...longLabel} />,
        { formProps: { labelPosition, styles: { width: '358px' } } },
      );
      const { field, label, input } = areas(getByRole('textbox'));

      expect(input.top).toBeGreaterThanOrEqual(label.bottom);
      expect(input.left).toBeCloseTo(field.left, 1);
      expect(input.width).toBeCloseTo(field.width, 1);
    },
  );

  it('keeps a switch beside a long split label in a narrow row', () => {
    const { getByRole } = renderWithForm(
      <Switch name="memory" {...longLabel} />,
      { formProps: { labelPosition: 'split', styles: { width: '358px' } } },
    );
    const { label, input } = areas(getByRole('switch'));

    expect(input.top).toBeLessThan(label.bottom);
    expect(input.left).toBeGreaterThan(label.right);
  });

  it('wraps long text in its column beside a side label in a wide row', () => {
    const { getByText } = renderWithForm(
      <Field label="About">
        <div>
          This workspace collects every revenue dashboard, the shared metrics
          they use, and the reports the finance team sends each week.
        </div>
      </Field>,
      { formProps: { labelPosition: 'side', styles: { width: '720px' } } },
    );
    const { field, label, input } = areas(getByText(/This workspace/));

    expect(input.top).toBeLessThan(label.bottom);
    expect(input.left).toBeGreaterThan(label.right);
    expect(input.right).toBeCloseTo(field.right, 1);
  });

  it('keeps a text input at the end of a wide split row at its natural width', () => {
    const { getByRole } = renderWithForm(
      <TextInput name="name" {...longLabel} />,
      { formProps: { labelPosition: 'split', styles: { width: '720px' } } },
    );
    const { field, label, input } = areas(getByRole('textbox'));

    expect(input.top).toBeLessThan(label.bottom);
    expect(input.right).toBeCloseTo(field.right, 1);
    expect(input.width).toBeLessThan(field.width / 2);
  });
});

describe('FieldWrapper inherited side label layout', () => {
  // Wide enough for the label column and a side input's 30x column: in a
  // narrower row the input moves under its label (above).
  const wideSideForm = {
    formProps: { labelPosition: 'side', styles: { width: '720px' } },
  } as const;

  it('leaves a bound unlabeled Switch at the field left edge', () => {
    const { getByRole } = renderWithForm(
      <Switch name="primary">Primary key</Switch>,
      { formProps: { labelPosition: 'side' } },
    );
    const field = getByRole('switch', { name: 'Primary key' }).closest(
      '[data-qa="Field"]',
    )!;

    expect(controlOffset(field)).toBe(0);
  });

  it('retains the label column of a bound labeled TextInput', () => {
    const { getByRole } = renderWithForm(
      <TextInput name="title" label="Title" />,
      wideSideForm,
    );
    const field = getByRole('textbox', { name: 'Title' }).closest(
      '[data-qa="Field"]',
    )!;

    expect(controlOffset(field)).toBeGreaterThan(0);
  });

  it('lets an unlabeled Field align custom content with explicit padding', () => {
    const { container } = renderWithForm(
      <>
        <TextInput name="title" label="Title" />
        <Field>
          <div>Unindented content</div>
        </Field>
        <Field styles={{ padding: '$full-label-width left' }}>
          <div>Aligned content</div>
        </Field>
      </>,
      wideSideForm,
    );
    const [labeled, unpadded, padded] = Array.from(
      container.querySelectorAll('[data-qa="Field"]'),
    );
    const labelOffset = controlOffset(labeled);

    expect(labelOffset).toBeGreaterThan(0);
    expect(controlOffset(unpadded)).toBe(0);
    expect(controlOffset(padded)).toBeCloseTo(labelOffset, 1);
  });
});
