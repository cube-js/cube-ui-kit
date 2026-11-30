import { act, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useLayoutEffect, useRef } from 'react';

import { renderWithRoot } from '../../../test/render';
import { startScreenReader } from '../../../test/screen-reader';
import { Button } from '../../actions/Button/Button';
import { Item } from '../../content/Item/Item';
import { useToastContext } from '../Notifications/NotificationContext';

import { ToastItem } from './ToastItem';

import { Toast, useProgressToast, useToast } from './index';

vi.mock('../../../_internal/hooks/use-warn');

describe('Toast', () => {
  describe('ToastItem', () => {
    it('should render with title', () => {
      const { getByText } = renderWithRoot(<ToastItem title="Test toast" />);

      expect(getByText('Test toast')).toBeInTheDocument();
    });

    it('should render with description', () => {
      const { getByText } = renderWithRoot(
        <ToastItem title="Title" description="Description text" />,
      );

      expect(getByText('Title')).toBeInTheDocument();
      expect(getByText('Description text')).toBeInTheDocument();
    });

    it('should render description as primary content when no title', () => {
      const { getByText } = renderWithRoot(
        <ToastItem description="Only description" />,
      );

      expect(getByText('Only description')).toBeInTheDocument();
    });

    it('should render with different themes', () => {
      const { rerender, container } = renderWithRoot(
        <ToastItem title="Test" theme="success" />,
      );

      expect(
        container.querySelector('[data-theme="success"]'),
      ).toBeInTheDocument();

      rerender(<ToastItem title="Test" theme="danger" />);
      expect(
        container.querySelector('[data-theme="danger"]'),
      ).toBeInTheDocument();

      rerender(<ToastItem title="Test" theme="warning" />);
      expect(
        container.querySelector('[data-theme="warning"]'),
      ).toBeInTheDocument();

      rerender(<ToastItem title="Test" theme="note" />);
      expect(
        container.querySelector('[data-theme="note"]'),
      ).toBeInTheDocument();
    });
  });

  describe('useToast', () => {
    function TestComponent() {
      const toast = useToast();

      return (
        <div>
          <Button onPress={() => toast.success('Success message')}>
            Show Success
          </Button>
          <Button onPress={() => toast.danger('Danger message')}>
            Show Danger
          </Button>
          <Button onPress={() => toast.warning('Warning message')}>
            Show Warning
          </Button>
          <Button onPress={() => toast.note('Note message')}>Show Note</Button>
          <Button
            onPress={() =>
              toast({ title: 'Custom', description: 'Description' })
            }
          >
            Show Custom
          </Button>
        </div>
      );
    }

    it('should show success toast', async () => {
      const { getByRole, getByText } = renderWithRoot(<TestComponent />);

      await act(async () => {
        getByRole('button', { name: 'Show Success' }).click();
      });

      await waitFor(() => {
        expect(getByText('Success message')).toBeInTheDocument();
      });
    });

    it('should show danger toast', async () => {
      const { getByRole, getByText } = renderWithRoot(<TestComponent />);

      await act(async () => {
        getByRole('button', { name: 'Show Danger' }).click();
      });

      await waitFor(() => {
        expect(getByText('Danger message')).toBeInTheDocument();
      });
    });

    it('should show warning toast', async () => {
      const { getByRole, getByText } = renderWithRoot(<TestComponent />);

      await act(async () => {
        getByRole('button', { name: 'Show Warning' }).click();
      });

      await waitFor(() => {
        expect(getByText('Warning message')).toBeInTheDocument();
      });
    });

    it('should show note toast', async () => {
      const { getByRole, getByText } = renderWithRoot(<TestComponent />);

      await act(async () => {
        getByRole('button', { name: 'Show Note' }).click();
      });

      await waitFor(() => {
        expect(getByText('Note message')).toBeInTheDocument();
      });
    });

    it('should show toast with title and description', async () => {
      const { getByRole, getByText } = renderWithRoot(<TestComponent />);

      await act(async () => {
        getByRole('button', { name: 'Show Custom' }).click();
      });

      await waitFor(() => {
        expect(getByText('Custom')).toBeInTheDocument();
        expect(getByText('Description')).toBeInTheDocument();
      });
    });
  });

  describe('Duration', () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    function DurationComponent() {
      const toast = useToast();

      return (
        <div>
          <Button onPress={() => toast({ title: 'Stays', duration: null })}>
            Show Persistent
          </Button>
          <Button onPress={() => toast({ title: 'Goes' })}>Show Default</Button>
        </div>
      );
    }

    it('should keep a toast with `duration: null` and dismiss one without a duration', async () => {
      const { getByRole, getByText, queryByText } = renderWithRoot(
        <DurationComponent />,
      );

      await act(async () => {
        getByRole('button', { name: 'Show Persistent' }).click();
        getByRole('button', { name: 'Show Default' }).click();
      });

      expect(getByText('Stays')).toBeInTheDocument();
      expect(getByText('Goes')).toBeInTheDocument();

      // Past the 5000ms default, with room for the exit transition.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(6000);
      });

      await waitFor(() => {
        expect(queryByText('Goes')).not.toBeInTheDocument();
      });
      expect(getByText('Stays')).toBeInTheDocument();
    });
  });

  describe('Declarative Toast', () => {
    it('should render toast while mounted', async () => {
      const { getByText } = renderWithRoot(
        <Toast theme="success">Mounted toast</Toast>,
      );

      await waitFor(() => {
        expect(getByText('Mounted toast')).toBeInTheDocument();
      });
    });

    it('should remove toast when unmounted', async () => {
      const { queryByText, rerender } = renderWithRoot(
        <Toast theme="success">Mounted toast</Toast>,
      );

      await waitFor(() => {
        expect(queryByText('Mounted toast')).toBeInTheDocument();
      });

      rerender(<div />);

      await waitFor(() => {
        expect(queryByText('Mounted toast')).not.toBeInTheDocument();
      });
    });
  });

  describe('useProgressToast', () => {
    function ProgressTestComponent({ isLoading }: { isLoading: boolean }) {
      useProgressToast(
        isLoading
          ? { isLoading: true, title: 'Loading...' }
          : { isLoading: false, title: 'Complete!', theme: 'success' },
      );

      return null;
    }

    it('should show loading toast when isLoading is true', async () => {
      const { getByText } = renderWithRoot(
        <ProgressTestComponent isLoading={true} />,
      );

      await waitFor(() => {
        expect(getByText('Loading...')).toBeInTheDocument();
      });
    });

    it('should update toast when isLoading changes', async () => {
      const { getByText, rerender } = renderWithRoot(
        <ProgressTestComponent isLoading={true} />,
      );

      await waitFor(() => {
        expect(getByText('Loading...')).toBeInTheDocument();
      });

      rerender(<ProgressTestComponent isLoading={false} />);

      await waitFor(() => {
        expect(getByText('Complete!')).toBeInTheDocument();
      });
    });
  });

  describe('Toast with actions', () => {
    it('should render action button inside toast', async () => {
      const onPress = vi.fn();

      const { getByText } = renderWithRoot(
        <ToastItem
          title="Deploying..."
          actions={<Item.Action onPress={onPress}>Cancel</Item.Action>}
        />,
      );

      expect(getByText('Deploying...')).toBeInTheDocument();
      expect(getByText('Cancel')).toBeInTheDocument();
    });

    it('should call onPress when action is clicked', async () => {
      const onPress = vi.fn();

      const { findByRole } = renderWithRoot(
        <ToastItem
          title="Processing..."
          actions={<Item.Action onPress={onPress}>Cancel</Item.Action>}
        />,
      );

      // A toast stays `aria-hidden` for its first frame, so a screen reader
      // announces it: its action is in the accessibility tree a frame later.
      await userEvent.click(await findByRole('button', { name: 'Cancel' }));

      expect(onPress).toHaveBeenCalledTimes(1);
    });
  });

  describe('Empty stack reset', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it.each([
      ['effect', useEffect],
      ['layout effect', useLayoutEffect],
    ] as const)(
      'dismisses a timed toast queued by a %s after a hovered stack empties',
      (_, useQueueEffect) => {
        let api!: ReturnType<typeof useToastContext>;

        function QueueNextToast() {
          const context = useToastContext();
          api = context;
          const hadToast = useRef(false);
          const queued = useRef(false);

          useQueueEffect(() => {
            if (context.toasts.length) {
              hadToast.current = true;
            } else if (hadToast.current && !queued.current) {
              queued.current = true;
              context.addToast({
                id: 'second',
                title: 'Second',
                duration: 400,
              });
            }
          }, [context]);

          return null;
        }

        const { getByTestId, getByText, queryByText } = renderWithRoot(
          <QueueNextToast />,
        );
        act(() =>
          api.addToast({ id: 'first', title: 'First', duration: null }),
        );
        act(() => vi.advanceTimersByTime(500));
        fireEvent.mouseEnter(getByTestId('Toast').parentElement!);
        act(() => api.removeToast('first'));
        act(() => vi.advanceTimersByTime(500));

        expect(queryByText('First')).not.toBeInTheDocument();
        expect(getByText('Second')).toBeInTheDocument();
        fireEvent.mouseLeave(getByTestId('Toast').parentElement!);
        act(() => vi.advanceTimersByTime(400));

        expect(
          api.toasts.find((toast) => toast.id === 'second')?.isExiting,
        ).toBe(true);
        act(() => vi.advanceTimersByTime(500));
        expect(queryByText('Second')).not.toBeInTheDocument();
      },
    );

    it('keeps an active timer deadline when the toast updates', () => {
      let api!: ReturnType<typeof useToastContext>;

      function CaptureContext() {
        api = useToastContext();

        return null;
      }

      renderWithRoot(<CaptureContext />);
      act(() =>
        api.addToast({ id: 'active', title: 'Active', duration: 1000 }),
      );
      act(() => vi.advanceTimersByTime(300));
      act(() => api.updateToast('active', { title: 'Updated' }));
      act(() => vi.advanceTimersByTime(700));

      expect(api.toasts.find((toast) => toast.id === 'active')?.isExiting).toBe(
        true,
      );
    });
  });

  describe('Deduplication', () => {
    function DedupeTestComponent() {
      const toast = useToast();

      return (
        <Button onPress={() => toast.success('Same message')}>
          Show Toast
        </Button>
      );
    }

    it('should deduplicate toasts with same content', async () => {
      const { getByRole, getAllByText } = renderWithRoot(
        <DedupeTestComponent />,
      );
      const button = getByRole('button');

      // Click multiple times
      await act(async () => {
        button.click();
      });
      await act(async () => {
        button.click();
      });
      await act(async () => {
        button.click();
      });

      await waitFor(() => {
        // Should only have one toast, not three
        expect(getAllByText('Same message')).toHaveLength(1);
      });
    });
  });
});

describe('Toast for screen readers', () => {
  function Toaster() {
    const toast = useToast();

    return (
      <>
        <Button onPress={() => toast.danger("Couldn't copy to clipboard")}>
          Fail
        </Button>
        <Button onPress={() => toast.success('Copied')}>Succeed</Button>
      </>
    );
  }

  // A toast is inserted into the page, so it is announced only when its
  // content appears after its live region does.
  it('announces a danger toast assertively and a success toast politely', async () => {
    const { getByRole } = renderWithRoot(<Toaster />);
    const reader = await startScreenReader();

    await userEvent.click(getByRole('button', { name: 'Fail' }));
    await waitFor(async () =>
      expect(await reader.spokenPhraseLog()).toContain(
        "assertive: Couldn't copy to clipboard",
      ),
    );

    await userEvent.click(getByRole('button', { name: 'Succeed' }));
    await waitFor(async () =>
      expect(await reader.spokenPhraseLog()).toContain('polite: Copied'),
    );
  });
});
