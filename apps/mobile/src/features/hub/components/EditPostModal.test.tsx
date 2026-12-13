import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { PostType } from '@supporters/shared';
import { makePost } from '../../social/fixtures';
import { EditPostModal } from './EditPostModal';

// ui-native ships untranspiled JSX that the app's Jest preset does not compile.
jest.mock('@supporters/ui-native/components/text', () => ({
  Text: jest.requireActual('react-native').Text,
}));
jest.mock('@supporters/ui-native/components/button', () => ({
  Button: jest.requireActual('react-native').Pressable,
}));
jest.mock('@supporters/ui-native/components/input', () => ({
  Input: jest.requireActual('react-native').TextInput,
}));
jest.mock('@supporters/ui-native/components/textarea', () => ({
  Textarea: jest.requireActual('react-native').TextInput,
}));

const post = makePost(1, {
  body: 'Original message',
  offerTag: 'Sale',
  type: PostType.Offer,
});

it('keeps a saving edit open through backdrop and native dismiss, including on failure', async () => {
  const onClose = jest.fn();
  const onSave = jest.fn();
  const ui = (isSaving: boolean, error: string | null) => (
    <EditPostModal
      post={post}
      isSaving={isSaving}
      error={error}
      onClose={onClose}
      onSave={onSave}
    />
  );
  const view = await render(ui(false, null));
  await fireEvent.changeText(screen.getByLabelText('Post message'), 'Edited message');
  await fireEvent.press(screen.getByText('Save'));
  expect(onSave).toHaveBeenCalledWith({ body: 'Edited message', offerTag: 'Sale' });

  await view.rerender(ui(true, null));
  await fireEvent.press(screen.getByLabelText('Close'));
  const [nativeModal] = screen.container.queryAll(
    (element) => typeof element.props.onRequestClose === 'function',
  );
  expect(nativeModal).toBeDefined();
  await fireEvent(nativeModal!, 'requestClose');
  expect(onClose).not.toHaveBeenCalled();

  await view.rerender(ui(false, 'Could not save'));
  expect(screen.getByRole('alert')).toHaveTextContent('Could not save');
  expect(screen.getByDisplayValue('Edited message')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Close'));
  expect(onClose).toHaveBeenCalledTimes(1);
});
