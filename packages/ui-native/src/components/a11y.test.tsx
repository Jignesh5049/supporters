import { render, screen } from '@testing-library/react-native';
import { Button } from './button';
import { Input } from './input';
import { Skeleton } from './skeleton';
import { Tabs, TabsList, TabsTrigger } from './tabs';
import { Text } from './text';
import { Textarea } from './textarea';

jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('react-native-reanimated'),
  useReducedMotion: jest.fn(() => false),
}));

const reanimated = jest.requireMock('react-native-reanimated') as {
  useReducedMotion: jest.Mock;
};

describe('touch targets', () => {
  it.each(['default', 'sm', 'lg', 'icon'] as const)(
    'Button %s keeps a 44pt floor',
    async (size) => {
      await render(
        <Button size={size} accessibilityLabel="Go">
          <Text>Go</Text>
        </Button>,
      );
      const className: string = screen.getByRole('button', { name: 'Go' }).props.className;
      expect(className).toMatch(/min-h-1[12]/);
      // A fixed height would clip the label at large font sizes.
      expect(className).not.toMatch(/(^|\s)h-\d/);
    },
  );

  it('Input and tab triggers are at least 44pt tall and can grow', async () => {
    await render(
      <>
        <Input accessibilityLabel="City" />
        <Tabs value="a" onValueChange={() => undefined}>
          <TabsList>
            <TabsTrigger value="a">
              <Text>A</Text>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </>,
    );
    expect(screen.getByLabelText('City').props.className).toContain('min-h-11');
    expect(screen.getByRole('tab', { name: 'A' }).props.className).toContain('min-h-11');
  });
});

describe('dynamic type', () => {
  it('caps text, input and textarea at 200%', async () => {
    await render(
      <>
        <Text>Body</Text>
        <Input accessibilityLabel="Name" />
        <Textarea accessibilityLabel="Notes" />
      </>,
    );
    expect(screen.getByText('Body').props.maxFontSizeMultiplier).toBe(2);
    expect(screen.getByLabelText('Name').props.maxFontSizeMultiplier).toBe(2);
    expect(screen.getByLabelText('Notes').props.maxFontSizeMultiplier).toBe(2);
  });
});

describe('Skeleton and reduce motion', () => {
  it('pulses by default and stays still when reduced motion is on', async () => {
    const { rerender } = await render(<Skeleton testID="sk" />);
    expect(screen.getByTestId('sk', { includeHiddenElements: true }).props.className).toContain(
      'animate-pulse',
    );

    reanimated.useReducedMotion.mockReturnValue(true);
    await rerender(<Skeleton testID="sk" />);
    expect(screen.getByTestId('sk', { includeHiddenElements: true }).props.className).not.toContain(
      'animate-pulse',
    );
    reanimated.useReducedMotion.mockReturnValue(false);
  });
});
