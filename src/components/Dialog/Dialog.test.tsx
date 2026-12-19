import { renderWithRoot, screen } from '../../test';
import { Content } from '../Content/Content';
import { Form } from '../Form/index';

import { Dialog } from './Dialog';
import { DialogContext } from './DialogContext';
import { DialogForm } from './DialogForm';

const closeButtonOpacity = () =>
  getComputedStyle(screen.getByTestId('ModalCloseButton')).opacity;

function FormFixture() {
  const form = Form.useController<{ name: string }>({
    defaultValues: { name: '' },
  });

  return (
    <DialogContext.Provider value={{ onClose: vi.fn() }}>
      <DialogForm
        isDismissable
        form={form}
        title="Profile"
        closeButtonStyles={{ opacity: '0.5' }}
      >
        <Content>Body</Content>
      </DialogForm>
    </DialogContext.Provider>
  );
}

describe('<Dialog />', () => {
  it('applies closeButtonStyles to its close button', () => {
    renderWithRoot(
      <Dialog
        isDismissable
        aria-label="Profile"
        closeButtonStyles={{ opacity: '0.5' }}
      >
        <Content>Body</Content>
      </Dialog>,
    );

    expect(closeButtonOpacity()).toBe('0.5');
  });

  it('applies closeButtonStyles passed through DialogForm', () => {
    renderWithRoot(<FormFixture />);

    expect(closeButtonOpacity()).toBe('0.5');
  });
});
