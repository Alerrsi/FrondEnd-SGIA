import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { useAuth } from '@/features/auth/auth-context';
import { registerPushDevice } from '@/features/notifications/push';

/**
 * Con sesión iniciada registra el dispositivo para recibir avisos (docente y director). Al tocar un aviso,
 * el docente va a "Mis préstamos" (`loan_status`, `loan_due_soon`, `loan_overdue`…) o a "Novedades"
 * (`incident_report`); el director no tiene esas pantallas y solo abre la app.
 */
export function usePushNotifications(): void {
  const { user } = useAuth();
  const router = useRouter();
  const userId = user?.id;
  const isTeacher = user?.rol === 'PRO-01';

  useEffect(() => {
    if (userId === undefined) return;
    // Sin push la app sigue funcionando: el fallo solo se registra.
    registerPushDevice().catch((error: unknown) => console.warn('No se pudo registrar el push:', error));
  }, [userId]);

  const response = Notifications.useLastNotificationResponse();
  const type = response?.notification.request.content.data?.type;

  useEffect(() => {
    if (!isTeacher || typeof type !== 'string') return;
    if (type.startsWith('loan_')) router.navigate('/explore');
    else if (type === 'incident_report') router.navigate('/novedades');
  }, [response, type, isTeacher, router]);
}
