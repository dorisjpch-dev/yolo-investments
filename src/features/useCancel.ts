import { useMutation } from '@tanstack/react-query';
import { api } from '@/api';
import { useRefreshMoney } from './queries';

export function useCancelOperation() {
  const refresh = useRefreshMoney();
  return useMutation({ mutationFn: (id: string) => api.cancelOperation(id), onSettled: refresh });
}
