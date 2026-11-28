import { usePendingLoans } from '@sgia/api-client';
import { useEffect, useRef } from 'react';

import { playNotificationSound } from '@/lib/notification-sound';
import { toast } from '@/lib/toast';

const REFETCH_MS = 60_000;

/** Solicitudes pendientes del pañol; avisa con sonido y mensaje cuando llega una nueva (REQ-10). */
export function usePendingLoanNotice(enabled: boolean): number {
  const { data, refetch } = usePendingLoans({ per_page: 100 }, { enabled });
  const seen = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => void refetch(), REFETCH_MS);
    return () => clearInterval(timer);
  }, [enabled, refetch]);

  useEffect(() => {
    if (!data) return;
    const max = Math.max(0, ...data.data.map((l) => Number(l.id)));
    if (seen.current !== null && max > seen.current) {
      playNotificationSound();
      toast.info('Llegó una solicitud de préstamo.');
    }
    seen.current = Math.max(max, seen.current ?? 0);
  }, [data]);

  return enabled ? (data?.meta?.total ?? data?.data.length ?? 0) : 0;
}
