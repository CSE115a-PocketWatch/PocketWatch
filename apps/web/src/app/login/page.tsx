import { GoogleButton } from '../../components/google-button';
import './landing.css';

// Friendly messages for the error codes the backend might send.
const ERROR_MESSAGES: Record<string, string> = {
  access_denied:
    'Sign-in was cancelled. If you are on the PocketWatch team, make sure you are using the Google account on the test list.',
};
const DEFAULT_ERROR = 'Something went wrong while signing in. Please try again.';

// The days shown in the calendar preview. Wed 2 is "today".
const PREVIEW_DAYS = ['Mon 30', 'Tue 1', 'Wed 2', 'Thu 3', 'Fri 4', 'Sat 5', 'Sun 6'];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const errorMessage = error ? (ERROR_MESSAGES[error] ?? DEFAULT_ERROR) : null;

  return (
    <div className="landing">
      {/* Top bar with the app name. */}
      <header className="landing-header">
        <span className="landing-logo">PocketWatch</span>
      </header>

      <main>
        {/* Hero: text and sign-in button on the left, calendar preview on the right. */}
        <section className="landing-hero">
          <div className="landing-hero-text">
            <h1>Plan your study week around your real calendar</h1>
            <p className="landing-subtitle">
              Add your assignments, set the hours you like to study, and PocketWatch fits study
              sessions around your classes.
            </p>

            {/* Only shows when there's an error in the URL. */}
            {errorMessage && (
              <div role="alert" className="landing-error">
                {errorMessage}
              </div>
            )}

            <div className="landing-signin">
              <GoogleButton variant="filled" />
            </div>
            <p className="landing-privacy">Your calendar is never shared.</p>
          </div>

          {/* A small picture of the weekly calendar, so visitors see what the app does. */}
          <section className="landing-preview" aria-label="Example of the weekly calendar">
            <p className="landing-preview-week">November 30 - December 6, 2026</p>

            <ol className="landing-preview-days">
              {PREVIEW_DAYS.map((day) => (
                <li key={day} className={day === 'Wed 2' ? 'landing-preview-today' : undefined}>
                  {day}
                </li>
              ))}
            </ol>

            <ul className="landing-preview-items">
              <li className="landing-preview-session">9:00 · Math 23B study session</li>
              <li className="landing-preview-busy">11:00 · Lecture (from Google Calendar)</li>
              <li className="landing-preview-session">1:30 · CSE 115A study session</li>
            </ul>
          </section>
        </section>

        {/* How it works: three simple steps. */}
        <section className="landing-steps">
          <h2>How it works</h2>
          <ol className="landing-steps-list">
            <li>
              <h3>1. Add your assignments</h3>
              <p>Enter the name, due date, and how long you think it will take.</p>
            </li>
            <li>
              <h3>2. Set your study hours</h3>
              <p>Pick the days and times you like to study.</p>
            </li>
            <li>
              <h3>3. Get a study plan</h3>
              <p>PocketWatch places study sessions around your Google Calendar.</p>
            </li>
          </ol>
        </section>
      </main>
    </div>
  );
}
