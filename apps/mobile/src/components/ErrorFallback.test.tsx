import * as Sentry from '@sentry/react-native';
import { render, screen, userEvent } from '@testing-library/react-native';
import { ErrorFallback } from './ErrorFallback';

// ui-native ships untranspiled JSX that this Jest preset does not compile: stand in for it.
jest.mock('@supporters/ui-native/components/text', () => ({
  Text: jest.requireActual('react-native').Text,
}));
jest.mock('@supporters/ui-native/components/button', () => {
  const { Pressable } = jest.requireActual('react-native');
  return { Button: (props: object) => <Pressable accessibilityRole="button" {...props} /> };
});
jest.mock('@sentry/react-native', () => ({ captureException: jest.fn() }));

describe('ErrorFallback', () => {
  it('reports the error, hides its message and offers a retry', async () => {
    const error = new Error('db password=hunter2');
    const retry = jest.fn(async () => undefined);
    await render(<ErrorFallback error={error} retry={retry} />);

    expect(Sentry.captureException).toHaveBeenCalledWith(error);
    expect(screen.queryByText(/hunter2/)).toBeNull();
    expect(screen.getByText('Something went wrong')).toBeTruthy();

    await userEvent.setup().press(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
