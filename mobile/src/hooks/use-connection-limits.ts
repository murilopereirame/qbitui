import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApi } from '@/hooks/use-qbit';
import { ConnectionLimits } from '@/lib/types';

export function useConnectionLimits() {
  const api = useApi();
  return useQuery<ConnectionLimits>({
    queryKey: ['connection-limits'],
    queryFn: () => api!.getConnectionLimits(),
    enabled: !!api,
  });
}

export function useSetConnectionLimits() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (limits: ConnectionLimits) => {
      if (!api) throw new Error('Not connected');
      return api.setConnectionLimits(limits);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['connection-limits'] }),
  });
}
