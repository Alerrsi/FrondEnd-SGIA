import type { SystemSettings } from '@sgia/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { get, put } from '../http';

const KEY = ['settings'] as const;

export function useSystemSettings() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => (await get<{ data: SystemSettings }>('/settings')).data,
    staleTime: 5 * 60_000,
  });
}

export function useSaveSystemSettings() {
  const queryClient = useQueryClient();
  return useMutation<{ data: SystemSettings }, Error, SystemSettings>({
    mutationFn: (payload) => put<SystemSettings, { data: SystemSettings }>('/settings', payload),
    onSuccess: ({ data }) => queryClient.setQueryData(KEY, data),
  });
}
