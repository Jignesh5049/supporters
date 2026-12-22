import type { City, State } from '@supporters/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { placesApi } from '../../../lib/api';
import { resolveSavedCity } from '../saved-city';

export const placeKeys = {
  all: ['places'] as const,
  savedCity: (id: string) => [...placeKeys.all, 'saved-city', id] as const,
  states: () => [...placeKeys.all, 'states'] as const,
  cities: (stateCode: string) => [...placeKeys.all, 'cities', stateCode] as const,
};

/** Reference data: the API caches it for an hour, so the app keeps it as long. */
export function useStates() {
  return useQuery({
    queryKey: placeKeys.states(),
    queryFn: () => placesApi.states(),
    staleTime: 60 * 60_000,
  });
}

export function useCities(stateCode: string | null) {
  return useQuery({
    queryKey: placeKeys.cities(stateCode ?? ''),
    queryFn: () => placesApi.cities(stateCode ?? ''),
    enabled: Boolean(stateCode),
    staleTime: 60 * 60_000,
  });
}

/** Resolve the personal location from the saved city ID, never from a business address. */
export function useSavedCity(cityId: string | null, states: readonly State[] | undefined) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: placeKeys.savedCity(cityId ?? ''),
    queryFn: () =>
      resolveSavedCity(
        cityId ?? '',
        (states ?? []).map(({ code }) => code),
        (code) => queryClient.getQueryData<City[]>(placeKeys.cities(code)),
        (code) =>
          queryClient.fetchQuery({
            queryKey: placeKeys.cities(code),
            queryFn: () => placesApi.cities(code),
            staleTime: 60 * 60_000,
          }),
      ),
    enabled: Boolean(cityId && states?.length),
    staleTime: 60 * 60_000,
    retry: false,
  });
}
