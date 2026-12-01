import { cdp } from 'vitest/browser';

import { act, renderWithRoot, screen, waitFor } from '../../../test';
import {
  centerOf,
  nativePosition,
  tapAt,
  useTouchEmulation,
} from '../../../test/touch';
import { Button } from '../../Button/Button';
import { PasswordInput } from '../../PasswordInput/PasswordInput';
import { TextInput } from '../../TextInput/TextInput';
import { Form } from '../index';

/** A real mouse press on the element's center, held as a person holds it. */
async function press(element: HTMLElement, holdMs: number) {
  const center = centerOf(element);
  const position = nativePosition(center.x, center.y);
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

function renderSignIn(backend: 'legacy' | 'modern') {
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
  return { submit, failed };
}

async function expectSubmitted(
  backend: 'legacy' | 'modern',
  { submit, failed }: ReturnType<typeof renderSignIn>,
) {
  // Only a submit validates the password field, which was never focused.
  await waitFor(() =>
    expect(screen.getByText('Password required')).toBeInTheDocument(),
  );
  expect(screen.getByText('E-mail required')).toBeInTheDocument();
  if (backend === 'modern') expect(failed).toHaveBeenCalledTimes(1);
  expect(submit).not.toHaveBeenCalled();
}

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
    const form = renderSignIn(backend);
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'E-mail' })).toHaveFocus(),
    );
    await press(screen.getByRole('button', { name: 'Sign in' }), hold);
    await expectSubmitted(backend, form);
  });
});

describe('a tap on submit while the focused field turns invalid', () => {
  useTouchEmulation();

  it.each(['legacy', 'modern'] as const)('%s form submits', async (backend) => {
    const form = renderSignIn(backend);
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'E-mail' })).toHaveFocus(),
    );
    await act(() =>
      tapAt(centerOf(screen.getByRole('button', { name: 'Sign in' }))),
    );
    await expectSubmitted(backend, form);
  });
});
