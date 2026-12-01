import ConnectedPreferencesForm from '../../../features/student-preferences/components/ConnectedPreferencesForm';
import '../../../features/student-preferences/preferences.css';

export default function StudentPreferencesPage() {
  return (
    <main className="preferences-page">
      <ConnectedPreferencesForm />
    </main>
  );
}
