import { cdp } from 'vitest/browser';

import { act, renderWithRoot, screen, waitFor } from '../../../test';
import { Button } from '../../Button/Button';
import { PasswordInput } from '../../PasswordInput/PasswordInput';
import { TextInput } from '../../TextInput/TextInput';
import { Form } from '../index';

/** CDP coordinates include Vitest's iframe and its possible scale. */
function nativePosition(x: number, y: number) {
  const frame = window.frameElement as HTMLElement | null;
  const bounds = frame?.getBoundingClientRect();
  return {
    x:
      (bounds?.left ?? 0) +
      (x + (frame?.clientLeft ?? 0)) *
        (bounds && frame ? bounds.width / frame.offsetWidth : 1),
    y:
      (bounds?.top ?? 0) +
      (y + (frame?.clientTop ?? 0)) *
        (bounds && frame ? bounds.height / frame.offsetHeight : 1),
  };
}

/** A real mouse press on the element's center, held as a person holds it. */
async function press(element: HTMLElement, holdMs: number) {
  const bounds = element.getBoundingClientRect();
  const position = nativePosition(
    bounds.left + bounds.width / 2,
    bounds.top + bounds.height / 2,
  );
  const mouse = (type: 'mousePressed' | 'mouseReleased') =>
    cdp().send('Input.dispatchMouseEvent', {
      type,
      button: 'left',
      buttons: type === 'mousePressed' ? 1 : 0,
      clickCount: 1,
      ...position,
    });
  await act(async () => {
    await mouse('mousePressed');
    await new Promise((resolve) => setTimeout(resolve, holdMs));
    await mouse('mouseReleased');
  });
}

const fields = (
  <>
    <TextInput
      autoFocus
      name="email"
      label="E-mail"
      rules={[{ required: true, message: 'E-mail required' }]}
    />
    <PasswordInput
      name="password"
      label="Password"
      rules={[{ required: true, message: 'Password required' }]}
    />
    <Button htmlType="submit">Sign in</Button>
  </>
);

// The press moves focus on pointer down, so the email field blurs and turns
// invalid while the pointer is still down. Its error renders above the button;
// if it rendered before the pointer came up, the press would end beside the
// button and the form would not submit. Legacy is the reference behaviour.
describe('a press on submit while the focused field turns invalid', () => {
  it.each([
    ['legacy', 0],
    ['legacy', 120],
    ['modern', 0],
    ['modern', 120],
  ] as const)('%s form submits, press held %i ms', async (backend, hold) => {
    const submit = vi.fn();
    const failed = vi.fn();
    function Modern() {
      const form = Form.useController({
        defaultValues: { email: '', password: '' },
      });
      return (
        <Form form={form} onSubmit={submit} onSubmitFailed={failed}>
          {fields}
        </Form>
      );
    }
    renderWithRoot(
      backend === 'legacy' ? (
        <Form defaultValues={{ email: '', password: '' }} onSubmit={submit}>
          {fields}
        </Form>
      ) : (
        <Modern />
      ),
    );
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'E-mail' })).toHaveFocus(),
    );
    await press(screen.getByRole('button', { name: 'Sign in' }), hold);
    // Only a submit validates the password field, which was never focused.
    await waitFor(() =>
      expect(screen.getByText('Password required')).toBeInTheDocument(),
    );
    expect(screen.getByText('E-mail required')).toBeInTheDocument();
    if (backend === 'modern') expect(failed).toHaveBeenCalledTimes(1);
    expect(submit).not.toHaveBeenCalled();
  });
});
