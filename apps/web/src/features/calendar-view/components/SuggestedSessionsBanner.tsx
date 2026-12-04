import type { SuggestedSession } from '../types';
import { formatSessionTime } from '../week';

interface SuggestedSessionsBannerProps {
  sessions: SuggestedSession[];
  unplaced?: Array<{ title: string; remainingMinutes: number }>;
  // Keeps the suggested sessions on the calendar.
  onAddToCalendar: () => void;
  // Throws the suggestions away without adding any.
  onTryAnotherTime: () => void;
}

export default function SuggestedSessionsBanner({
  sessions,
  unplaced = [],
  onAddToCalendar,
  onTryAnotherTime,
}: SuggestedSessionsBannerProps) {
  return (
    <section className="suggested-sessions" aria-label="Suggested work sessions">
      <h2 className="suggested-sessions-title">Suggested work sessions:</h2>

      <div className="suggested-sessions-details">
        <ul className="suggested-sessions-list">
          {sessions.map((session) => (
            <li key={session.start}>
              <strong>{session.title}:</strong> {formatSessionTime(session.start, session.end)}
            </li>
          ))}
        </ul>
        {unplaced.length > 0 && (
          <p className="suggested-sessions-warning">
            Still unscheduled:{' '}
            {unplaced
              .map(({ title, remainingMinutes }) => `${title} (${remainingMinutes} min)`)
              .join(', ')}
          </p>
        )}
      </div>

      <div className="suggested-sessions-actions">
        <button type="button" className="suggested-sessions-add" onClick={onAddToCalendar}>
          Add to calendar
        </button>
        <button type="button" className="suggested-sessions-retry" onClick={onTryAnotherTime}>
          Try another time
        </button>
      </div>
    </section>
  );
}
