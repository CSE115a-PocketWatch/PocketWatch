import type { SuggestedSession } from '../types';
import { formatSessionTime } from '../week';

interface SuggestedSessionsBannerProps {
  // Already sorted, earliest first.
  sessions: SuggestedSession[];
  onDismiss: () => void;
}

export default function SuggestedSessionsBanner({
  sessions,
  onDismiss,
}: SuggestedSessionsBannerProps) {
  return (
    <section className="suggested-sessions" aria-label="Suggested work sessions">
      <h2 className="suggested-sessions-title">Suggested work sessions:</h2>

      <ul className="suggested-sessions-list">
        {sessions.map((session) => (
          <li key={session.start}>{formatSessionTime(session.start, session.end)}</li>
        ))}
      </ul>

      <button type="button" className="suggested-sessions-dismiss" onClick={onDismiss}>
        Dismiss
      </button>
    </section>
  );
}
