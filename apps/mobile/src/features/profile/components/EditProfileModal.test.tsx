import React, { useState } from 'react';
import type { City, MyBusiness } from '@supporters/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ProfileView } from '../profile-model';
import { EditProfileModal } from './EditProfileModal';

const mockClose = jest.fn();
const mockBusinessSave = jest.fn();
let mockSaveAccount: (input: { name?: string }) => Promise<void>;
const mockPersonalCity: City = { id: 'pune', name: 'Pune', stateCode: 'MH' };
jest.mock('../../../lib/api', () => ({
  messageForError: (error: Error) => error.message,
}));
jest.mock('../../../stores/toast-store', () => ({ useShowToast: () => jest.fn() }));
jest.mock('../../account/me-hooks', () => ({
  useUpdateMe: () => ({ isPending: false, mutateAsync: mockSaveAccount }),
}));
jest.mock('../../business/hooks', () => ({
  useUpdateBusinessMutation: () => ({ isPending: false, mutateAsync: mockBusinessSave }),
}));
jest.mock('../../places/hooks', () => ({
  useSavedCity: (id: string) => ({
    data: id === mockPersonalCity.id ? mockPersonalCity : undefined,
    isFetching: false,
  }),
  useStates: () => ({
    data: [
      { code: 'MH', name: 'Maharashtra' },
      { code: 'GJ', name: 'Gujarat' },
    ],
    isPending: false,
  }),
  useCities: (code: string) => ({
    data: code === 'MH' ? [mockPersonalCity] : [],
    isPending: false,
  }),
}));
jest.mock('../../hub/components/OptionPicker', () => ({
  OptionPicker: ({ title, value }: { title: string; value: string | null }) => {
    const { Text } = require('react-native') as typeof import('react-native');
    return <Text testID={title}>{value}</Text>;
  },
}));

const profile: ProfileView = {
  name: 'Asha Rao',
  businessName: 'Asha Textiles',
  bio: '',
  avatarUrl: null,
  coverUrl: null,
  location: null,
  joined: 'Oct 2026',
  createdAt: '2026-10-30T10:00:00.000Z',
  dateOfBirth: null,
  cityId: 'pune',
  phone: '+919876543210',
  email: null,
  businessId: 'business-1',
  businessSlug: 'asha-textiles',
  isVerified: false,
};

const business = {
  id: 'business-1',
  name: 'Asha Textiles',
  about: null,
  state: { code: 'GJ' },
} as MyBusiness;

beforeEach(() => {
  mockClose.mockReset();
  mockBusinessSave.mockReset();
  mockSaveAccount = jest.fn().mockResolvedValue(undefined);
});

it.each([null, business])('uses the personal city when business is %j', async (ownerBusiness) => {
  await render(
    <EditProfileModal visible onClose={mockClose} profile={profile} business={ownerBusiness} />,
  );
  expect(screen.getByTestId('State').props.children).toBe('MH');
  expect(screen.getByTestId('City').props.children).toBe('pune');
});

it('keeps business edits when the account save refreshes the profile and the business save fails', async () => {
  mockBusinessSave.mockRejectedValue(new Error('Business save failed'));

  function TestProfile() {
    const [current, setCurrent] = useState(profile);
    mockSaveAccount = async ({ name }) => {
      if (name) setCurrent((previous) => ({ ...previous, name }));
    };
    return <EditProfileModal visible onClose={mockClose} profile={current} business={business} />;
  }

  await render(<TestProfile />);
  await fireEvent.changeText(screen.getByLabelText('Your name'), 'Asha Shah');
  await fireEvent.changeText(screen.getByLabelText('Business name'), 'Asha New Textiles');
  await fireEvent.press(screen.getByText('Save Profile Changes'));

  await waitFor(() => expect(screen.getByText('Business save failed')).toBeTruthy());
  expect(mockBusinessSave).toHaveBeenCalledWith({ name: 'Asha New Textiles', about: null });
  expect(screen.getByLabelText('Business name').props.value).toBe('Asha New Textiles');
  expect(mockClose).not.toHaveBeenCalled();
});
