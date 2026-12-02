import { AuthenticatedPage } from '../../components/app-navigation';
import ConnectedDashboard from '../../features/calendar-view/components/ConnectedDashboard';
import '../../features/calendar-view/calendar-view.css';

export default function DashboardPage() {
  return (
    <AuthenticatedPage>
      <ConnectedDashboard view="dashboard" />
    </AuthenticatedPage>
  );
}
