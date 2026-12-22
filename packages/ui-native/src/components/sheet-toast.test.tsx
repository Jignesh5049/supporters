import { PortalHost } from '@rn-primitives/portal';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from './sheet';
import { Text } from './text';
import { dismissToast, showToast, Toaster } from './toast';

describe('Sheet', () => {
  it('opens from its trigger and closes from the close button', async () => {
    const user = userEvent.setup();
    await render(
      <>
        <Sheet>
          <SheetTrigger>
            <Text>Share</Text>
          </SheetTrigger>
          <SheetContent closeLabel="Close share sheet">
            <SheetTitle>Share this listing</SheetTitle>
            <SheetDescription>Pick where to send it</SheetDescription>
          </SheetContent>
        </Sheet>
        <PortalHost />
      </>,
    );
    expect(screen.queryByText('Share this listing')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Share' }));
    expect(screen.getByText('Share this listing')).toBeOnTheScreen();

    const close = screen.getByLabelText('Close share sheet');
    expect(close.props.className).toContain('h-11 w-11');
    await user.press(close);
    expect(screen.queryByText('Share this listing')).not.toBeOnTheScreen();
  });
});

describe('Toast', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
  });
  afterEach(async () => {
    await act(async () => dismissToast());

    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('shows an alert, announces it and dismisses itself', async () => {
    await render(<Toaster />);
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();

    await act(async () => {
      showToast('Saved to your list', 'success');
    });
    expect(screen.getByRole('alert')).toBeOnTheScreen();
    expect(screen.getByText('Saved to your list')).toBeOnTheScreen();
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('Saved to your list');
    expect(screen.getByRole('alert').props.className).toContain('min-h-11');
    expect(screen.getByRole('alert').props.className).toContain('bg-success');

    await act(async () => {
      jest.advanceTimersByTime(3600);
    });
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  });

  it('replaces the current toast and uses the error colours', async () => {
    await render(<Toaster />);
    await act(async () => {
      showToast('first');
      showToast('Could not send', 'error');
    });
    expect(screen.queryByText('first')).not.toBeOnTheScreen();
    expect(screen.getByRole('alert').props.className).toContain('bg-destructive');
  });

  it('dismisses on press', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await render(<Toaster />);
    await act(async () => {
      showToast('Tap me', 'info');
    });
    await user.press(screen.getByRole('alert'));
    expect(screen.queryByText('Tap me')).not.toBeOnTheScreen();
  });
});
