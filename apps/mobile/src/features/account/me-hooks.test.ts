import { ApiError, ApiErrorCode } from '../../lib/api/errors';
import { passwordErrorMessage } from './me-hooks';

jest.mock('../../lib/api', () => ({
  ...jest.requireActual('../../lib/api/errors'),
  meApi: {},
}));
jest.mock('../social/use-viewer', () => ({ useViewerId: () => null }));

describe('passwordErrorMessage', () => {
  it('shows the field message the API names', () => {
    const error = new ApiError(400, ApiErrorCode.ValidationFailed, {
      fieldErrors: [{ path: 'currentPassword', message: 'Current password is incorrect' }],
    });
    expect(passwordErrorMessage(error)).toBe('Current password is incorrect');
  });

  it('explains a breached password', () => {
    const error = new ApiError(400, ApiErrorCode.PasswordBreached);
    expect(passwordErrorMessage(error)).toMatch(/data breach/);
  });
});
