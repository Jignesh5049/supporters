import type { City } from '@supporters/shared';
import { resolveSavedCity } from './saved-city';

const surat: City = { id: 'surat', name: 'Surat', stateCode: 'GJ' };
const pune: City = { id: 'pune', name: 'Pune', stateCode: 'MH' };

it('resolves the saved city without making a request when it is cached', async () => {
  const load = jest.fn(async (_state: string): Promise<City[]> => []);
  await expect(
    resolveSavedCity('pune', ['GJ', 'MH'], (code) => (code === 'MH' ? [pune] : undefined), load),
  ).resolves.toEqual(pune);
  expect(load).not.toHaveBeenCalled();
});

it('finds a personal city in a different state from the business', async () => {
  const load = jest.fn(async (code: string) => (code === 'GJ' ? [surat] : [pune]));
  await expect(resolveSavedCity('pune', ['GJ', 'MH'], () => undefined, load)).resolves.toEqual(
    pune,
  );
});

it('does not interpret a failed lookup as a missing city', async () => {
  const networkError = new Error('Offline');
  const load = async (code: string) => {
    if (code === 'MH') throw networkError;
    return [surat];
  };
  await expect(resolveSavedCity('pune', ['GJ', 'MH'], () => undefined, load)).rejects.toBe(
    networkError,
  );
});
