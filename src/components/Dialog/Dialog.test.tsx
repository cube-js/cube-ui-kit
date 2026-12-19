import { renderWithRoot, screen } from '../../test';
import { Content } from '../Content/Content';
import { Form } from '../Form/index';

import { Dialog } from './Dialog';
import { DialogContext } from './DialogContext';
import { DialogForm } from './DialogForm';

const closeButtonWidth = () =>
  getComputedStyle(screen.getByTestId('ModalCloseButton')).width;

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
        closeButtonStyles={{ width: '123px' }}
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
        closeButtonStyles={{ width: '123px' }}
      >
        <Content>Body</Content>
      </Dialog>,
    );

    expect(closeButtonWidth()).toBe('123px');
  });

  it('applies closeButtonStyles passed through DialogForm', () => {
    renderWithRoot(<FormFixture />);

    expect(closeButtonWidth()).toBe('123px');
  });
});
