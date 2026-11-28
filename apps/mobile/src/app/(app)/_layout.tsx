import AppTabs from '@/components/app-tabs';
import { useAuth } from '@/features/auth/auth-context';
import { InvoicesScreen } from '@/features/facturas/components/invoices-screen';
import { usePushNotifications } from '@/features/notifications/use-push-notifications';

export default function AppLayout() {
  const { user } = useAuth();
  // DIR-01 solo fotografía facturas: no se monta ninguna ruta del docente ni se registran avisos push.
  return user?.rol === 'DIR-01' ? <InvoicesScreen /> : <TeacherLayout />;
}

function TeacherLayout() {
  usePushNotifications();
  return <AppTabs />;
}
