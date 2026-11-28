import AppTabs from '@/components/app-tabs';
import DirectorTabs from '@/components/director-tabs';
import { useAuth } from '@/features/auth/auth-context';
import { usePushNotifications } from '@/features/notifications/use-push-notifications';

export default function AppLayout() {
  const { user } = useAuth();
  // DIR-01 tiene su propio menú (sin las rutas del docente) y no registra avisos push.
  return user?.rol === 'DIR-01' ? <DirectorTabs /> : <TeacherLayout />;
}

function TeacherLayout() {
  usePushNotifications();
  return <AppTabs />;
}
