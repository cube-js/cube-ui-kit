import { waitFor } from '@testing-library/react';
import userEvents from '@testing-library/user-event';

import { renderWithForm } from '../../test/index';
import { TextInput } from '../TextInput/TextInput';

import { Form } from './index';

describe('<SubmitError />', () => {
  it('should display a submit error if onSubmit callback is failed', async () => {
    const onSubmit = vi.fn(() => Promise.reject('Custom Error'));
    const onSubmitFailed = vi.fn();

    const { getByRole, getByText } = renderWithForm(
      <>
        <TextInput name="test" label="Test" />

        <Form.Submit>Submit</Form.Submit>

        <Form.SubmitError />
      </>,
      { formProps: { onSubmit, onSubmitFailed } },
    );

    const submit = getByRole('button');
    const input = getByRole('textbox');

    await userEvents.type(input, 'test');
    await userEvents.click(submit);

    await waitFor(() => {
      // onSubmitFailed callback should only be called if onSubmit callback is called and failed
      expect(onSubmitFailed).toBeCalledTimes(1);
    });

    await waitFor(() => {
      expect(onSubmit).toBeCalledTimes(1);
    });

    await waitFor(() => {
      expect(getByText('Custom Error')).toBeInTheDocument();
    });
  });

  // An edit keeps the submit error; the next submit or a reset clears it.
  it('should keep the submit error through edits and clear it on the next submit', async () => {
    const onSubmit = vi.fn((): Promise<void> => Promise.reject('Custom Error'));
    const onSubmitFailed = vi.fn();

    const { getByRole, getByText, queryByText } = renderWithForm(
      <>
        <TextInput name="test" label="Test" />

        <Form.Submit>Submit</Form.Submit>

        <Form.SubmitError />
      </>,
      { formProps: { onSubmit, onSubmitFailed } },
    );

    const submit = getByRole('button');
    const input = getByRole('textbox');

    await userEvents.type(input, 'test');
    await userEvents.click(submit);

    await waitFor(() => {
      // onSubmitFailed callback should only be called if onSubmit callback is called and failed
      expect(onSubmitFailed).toBeCalledTimes(1);
    });

    await waitFor(() => {
      expect(onSubmit).toBeCalledTimes(1);
    });

    await waitFor(() => {
      expect(getByText('Custom Error')).toBeInTheDocument();
    });

    await userEvents.type(input, 'changed');

    expect(getByText('Custom Error')).toBeInTheDocument();

    onSubmit.mockImplementation(() => Promise.resolve());
    await userEvents.click(submit);

    await waitFor(() => {
      expect(onSubmit).toBeCalledTimes(2);
    });

    await waitFor(() => {
      expect(queryByText('Custom Error')).not.toBeInTheDocument();
    });
  });

  it('should display an error placeholder if error is not handled properly', async () => {
    const onSubmit = vi.fn(() => {
      return Promise.reject([]); // non-valid error
    });
    const onSubmitFailed = vi.fn();

    const { getByRole, getByText } = renderWithForm(
      <>
        <TextInput name="test" label="Test" />

        <Form.Submit>Submit</Form.Submit>

        <Form.SubmitError />
      </>,
      { formProps: { onSubmit, onSubmitFailed } },
    );

    const submit = getByRole('button');
    const input = getByRole('textbox');

    await userEvents.type(input, 'test');
    await userEvents.click(submit);

    await waitFor(() => {
      // onSubmitFailed callback should only be called if onSubmit callback is called and failed
      expect(onSubmitFailed).toBeCalledTimes(1);
    });

    await waitFor(() => {
      expect(onSubmit).toBeCalledTimes(1);
    });

    await waitFor(() => {
      expect(getByText('Internal error')).toBeInTheDocument();
    });
  });
});
