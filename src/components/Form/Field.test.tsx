import { render, renderWithForm, screen } from '../../test/index';

import { Field } from './index';

/**
 * `Field` is presentation only: a label, description, messages and necessity
 * around content that is not an input. It binds nothing.
 */
describe('<Field />', () => {
  it('renders the label, description and message around its content', () => {
    render(
      <Field label="Plan" description="Billing plan" message="Renews monthly">
        <span>Pro</span>
      </Field>,
    );

    expect(screen.getByTestId('Label')).toHaveTextContent('Plan');
    expect(screen.getByTestId('FieldDescription')).toHaveTextContent(
      'Billing plan',
    );
    expect(screen.getByTestId('FieldMessage')).toHaveTextContent(
      'Renews monthly',
    );
    expect(screen.getByTestId('Field')).toContainElement(
      screen.getByText('Pro'),
    );
  });

  it('points the label at `id` when one is given', () => {
    const { rerender } = render(
      <Field label="Plan">
        <span>Pro</span>
      </Field>,
    );

    expect(screen.getByTestId('Label')).not.toHaveAttribute('for');

    rerender(
      <Field id="plan" label="Plan">
        <output id="plan">Pro</output>
      </Field>,
    );

    expect(screen.getByTestId('Label')).toHaveAttribute('for', 'plan');
  });

  it('shows necessity and the disabled state', () => {
    const { rerender } = render(
      <Field isRequired isDisabled label="Plan" message="Hidden while disabled">
        <span>Pro</span>
      </Field>,
    );

    const label = screen.getByTestId('Label');

    expect(label.querySelector('[data-element="RequiredIcon"]')).not.toBeNull();
    expect(label).toHaveAttribute('data-disabled');
    expect(screen.queryByTestId('FieldMessage')).not.toBeInTheDocument();

    rerender(
      <Field isOptional label="Plan">
        <span>Pro</span>
      </Field>,
    );

    expect(screen.getByTestId('Label')).toHaveTextContent('(optional)');
  });

  it('shows the validation state from `validationState`', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    render(
      <Field label="Plan" validationState="invalid" errorMessage="Pick a plan">
        <span>Pro</span>
      </Field>,
    );

    expect(warn).toHaveBeenCalledWith(
      'CubeUIKit:',
      expect.stringContaining('"validationState" property is deprecated'),
    );
    warn.mockRestore();

    expect(screen.getByTestId('Field')).toHaveAttribute('data-invalid');
    expect(screen.getByTestId('Label')).toHaveAttribute('data-invalid');
    expect(screen.getByRole('alert')).toHaveTextContent('Pick a plan');
  });

  it('renders nothing without content', () => {
    const { container } = render(<Field label="Plan">{null}</Field>);

    expect(container).toBeEmptyDOMElement();
  });

  it('follows the layout of an enclosing form', () => {
    renderWithForm(
      <Field label="Plan">
        <span>Pro</span>
      </Field>,
      { formProps: { labelPosition: 'side' } },
    );

    expect(screen.getByTestId('Label')).toHaveAttribute('data-side');
  });

  it("drops the required mark with the form's `requiredMark={false}`", () => {
    renderWithForm(
      <Field isRequired label="Plan">
        <span>Pro</span>
      </Field>,
      { formProps: { requiredMark: false } },
    );

    expect(
      screen
        .getByTestId('Label')
        .querySelector('[data-element="RequiredIcon"]'),
    ).toBeNull();
  });

  it('is disabled with a disabled form, as the inputs beside it are', () => {
    renderWithForm(
      <Field label="Plan" message="Hidden while disabled">
        <span>Pro</span>
      </Field>,
      { formProps: { isDisabled: true } },
    );

    expect(screen.getByTestId('Label')).toHaveAttribute('data-disabled');
    expect(screen.queryByTestId('FieldMessage')).not.toBeInTheDocument();
  });

  it('renders `labelTooltip` as a badge in the label', () => {
    render(
      <Field label="Plan" labelTooltip="Where it runs.">
        <span>Pro</span>
      </Field>,
    );

    expect(screen.getByTestId('Label')).toContainElement(
      screen.getByRole('img', { name: 'Where it runs.' }),
    );
  });

  it('warns about the legacy `tooltip` prop', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const legacy = { tooltip: 'Where it runs.' } as object;

    render(
      <Field label="Plan" {...legacy}>
        <span>Pro</span>
      </Field>,
    );

    expect(warn).toHaveBeenCalledWith(
      'CubeUIKit:',
      expect.stringContaining('Pass the badge content as `labelTooltip`'),
    );
    warn.mockRestore();
  });
});
