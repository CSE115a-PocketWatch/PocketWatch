import type { SuggestedSession } from '../types';
import { formatSessionTime } from '../week';

interface SuggestedSessionsBannerProps {
  sessions: SuggestedSession[];
  unplaced?: Array<{ title: string; remainingMinutes: number }>;
  onDismiss: () => void;
}

export default function SuggestedSessionsBanner({
  sessions,
  unplaced = [],
  onDismiss,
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

      <button type="button" className="suggested-sessions-dismiss" onClick={onDismiss}>
        Dismiss
      </button>
    </section>
  );
}
