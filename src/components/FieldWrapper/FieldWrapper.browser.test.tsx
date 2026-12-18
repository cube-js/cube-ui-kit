import { renderWithForm, renderWithRoot } from '../../test';
import { Badge } from '../Badge/Badge';
import { Field } from '../Form/Field';
import { NumberInput } from '../NumberInput/NumberInput';
import { Switch } from '../Switch/Switch';
import { Tag } from '../Tag/Tag';
import { TextArea } from '../TextArea/TextArea';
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
 * A side or split field wraps with no breakpoint: the control moves under the
 * label and takes the row, as under a top label, when a split row cannot hold
 * the label and the control at its natural width (a compact control stays at
 * the end), or when a side control's column would be narrower than 25x (a row
 * under 408px in a Form). 358px is a 390px phone minus its gutters.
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

  // A text input's natural width follows the font. In DejaVu Sans, the CI
  // runner's system-ui, it is 190px, so a 358px row holds it beside a 20x
  // split label exactly. 320px is narrower than the label, the gap and the
  // input in every font this suite runs with.
  it.each([
    ['side', '358px'],
    ['split', '320px'],
  ] as const)(
    'puts a text input under a long %s label in a %s row and stretches it',
    (labelPosition, width) => {
      const { getByRole } = renderWithForm(
        <TextInput name="name" {...longLabel} />,
        { formProps: { labelPosition, styles: { width } } },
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

  it.each([
    [416, 'beside'],
    [400, 'under'],
  ] as const)(
    'puts every side control of a %spx form %s its label',
    (width, where) => {
      const { getByRole } = renderWithForm(
        <>
          <TextInput name="name" label="Name" />
          <NumberInput name="limit" label="Limit" />
          <Switch name="memory" label="Memory" />
        </>,
        {
          formProps: { labelPosition: 'side', styles: { width: `${width}px` } },
        },
      );

      for (const control of [
        getByRole('textbox', { name: 'Name' }),
        getByRole('textbox', { name: 'Limit' }),
        getByRole('switch'),
      ]) {
        const { label, input } = areas(control);

        if (where === 'beside') {
          expect(input.top).toBeLessThan(label.bottom);
        } else {
          expect(input.top).toBeGreaterThanOrEqual(label.bottom);
        }
      }
    },
  );

  // A row sized to its content takes each area's content width, not its
  // basis: the side input's minimum raises its content width to its basis.
  it.each([
    [
      'a switch',
      <Switch key="memory" name="memory" label="Memory" />,
      'switch',
    ],
    [
      'a narrow input',
      <TextInput key="limit" name="limit" label="Limit" controlWidth="10x" />,
      'textbox',
    ],
  ] as const)(
    'keeps %s beside its side label in a row sized to its content',
    (_, control, role) => {
      const { getByRole } = renderWithForm(
        <div style={{ width: 'max-content' }}>{control}</div>,
        { formProps: { labelPosition: 'side' } },
      );
      const { label, input } = areas(getByRole(role));

      expect(input.top).toBeLessThan(label.bottom);
      expect(input.left).toBeGreaterThanOrEqual(label.right);
    },
  );

  it('keeps a gap between a split label and its extra', () => {
    const { getByText } = renderWithForm(
      <TextInput
        name="name"
        label="Name"
        description="Shown in the sidebar and in every shared link."
        extra={<span>Extra</span>}
      />,
      { formProps: { labelPosition: 'split', styles: { width: '720px' } } },
    );
    const text = getByText('Name').getBoundingClientRect();
    const extra = getByText('Extra').getBoundingClientRect();

    expect(extra.left - text.right).toBeGreaterThanOrEqual(8);
  });

  it('keeps a narrow grid of split fields within its width', () => {
    const { container } = renderWithForm(
      <div
        data-qa="Grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          width: '358px',
        }}
      >
        <Switch name="live" label="Live" />
        <Switch name="beta" label="Beta" />
        <Switch name="logs" label="Logs" />
      </div>,
      { formProps: { labelPosition: 'split' } },
    );
    const grid = container.querySelector<HTMLElement>('[data-qa="Grid"]')!;

    expect(grid.scrollWidth).toBeLessThanOrEqual(grid.clientWidth);
  });

  it('keeps side fields of a horizontal form beside their labels', () => {
    const { getByRole } = renderWithForm(
      <>
        <TextInput name="email" label="Email" />
        <TextInput name="password" label="Password" />
      </>,
      {
        formProps: {
          labelPosition: 'side',
          orientation: 'horizontal',
          styles: { width: '1100px' },
        },
      },
    );

    for (const name of ['Email', 'Password']) {
      const { label, input } = areas(getByRole('textbox', { name }));

      expect(input.top).toBeLessThan(label.bottom);
    }
  });

  it.each(['side', 'split'] as const)(
    'keeps a wrapped %s input under its label in a stretched cell',
    (labelPosition) => {
      const { getByRole } = renderWithForm(
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            width: '520px',
          }}
        >
          <TextInput name="name" {...longLabel} />
          <TextArea name="notes" label="Notes" rows={12} />
        </div>,
        { formProps: { labelPosition } },
      );
      const { field, label, input } = areas(
        getByRole('textbox', { name: /Display name/ }),
      );

      expect(field.height).toBeGreaterThan(label.height + input.height + 40);
      expect(input.top - label.bottom).toBeCloseTo(8, 1);
    },
  );

  it('keeps a long side label inside a narrow row outside a Form', () => {
    const { getByRole } = renderWithRoot(
      <div style={{ width: '300px' }}>
        <TextInput
          label="A label much longer than the narrow row it sits in, which it must wrap to fit"
          labelPosition="side"
        />
      </div>,
    );
    const { field, label, input } = areas(getByRole('textbox'));

    expect(label.right).toBeLessThanOrEqual(field.right);
    expect(input.top).toBeGreaterThanOrEqual(label.bottom);
  });

  it('keeps a split label to its text, so the empty space does not toggle the input', () => {
    const { getByRole } = renderWithForm(
      <Switch name="memory" label="Memory" />,
      { formProps: { labelPosition: 'split', styles: { width: '400px' } } },
    );
    const switchElement = getByRole('switch');
    const field = switchElement.closest('[data-qa="Field"]')!;
    const labelElement = field.querySelector('label[data-qa="Label"]')!;
    const { label } = areas(switchElement);

    expect(label.width).toBeGreaterThan(300);
    expect(labelElement.getBoundingClientRect().width).toBeLessThan(100);
  });
});

describe('FieldWrapper inherited side label layout', () => {
  // Wide enough for the label column and a side input's 25x column: in a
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
