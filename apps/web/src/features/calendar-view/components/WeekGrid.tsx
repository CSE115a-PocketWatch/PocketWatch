'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { DAY_LABELS, HOURS_IN_DAY, type SuggestedSession } from '../types';
import { formatHourLabel, formatSessionTime, getWeekStart } from '../week';

const HOUR_HEIGHT_PX = 48;
const FIRST_VISIBLE_HOUR = 8;
const MINUTES_PER_HOUR = 60;
const MS_PER_MINUTE = 60_000;

const HOURS = Array.from({ length: HOURS_IN_DAY }, (_, hour) => hour);

interface WeekGridProps {
  // Monday of the displayed week, or null before the browser's date is known.
  weekStart?: Date | null;
  sessions?: SuggestedSession[];
}

// Puts each session that starts in the displayed week under its day (0 = Monday).
function groupSessionsByDay(sessions: SuggestedSession[], weekStart: Date | null) {
  const sessionsByDay: SuggestedSession[][] = DAY_LABELS.map(() => []);

  if (!weekStart) {
    return sessionsByDay;
  }

  for (const session of sessions) {
    const start = new Date(session.start);

    if (getWeekStart(start).getTime() === weekStart.getTime()) {
      sessionsByDay[(start.getDay() + 6) % DAY_LABELS.length].push(session);
    }
  }

  return sessionsByDay;
}

// Distance from midnight and length, both in pixels.
function getSessionPosition(session: SuggestedSession): CSSProperties {
  const start = new Date(session.start);
  const minutesFromMidnight = start.getHours() * MINUTES_PER_HOUR + start.getMinutes();
  const lengthMinutes = (Date.parse(session.end) - start.getTime()) / MS_PER_MINUTE;

  return {
    top: `${(minutesFromMidnight / MINUTES_PER_HOUR) * HOUR_HEIGHT_PX}px`,
    height: `${(lengthMinutes / MINUTES_PER_HOUR) * HOUR_HEIGHT_PX}px`,
  };
}

export default function WeekGrid({ weekStart = null, sessions = [] }: WeekGridProps) {
  const scrollRef = useRef<HTMLElement>(null);
  const sessionsByDay = groupSessionsByDay(sessions, weekStart);

  // All 24 hours are rendered, but open the grid scrolled to the morning.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = FIRST_VISIBLE_HOUR * HOUR_HEIGHT_PX;
    }
  }, []);

  return (
    <section
      ref={scrollRef}
      className="week-grid"
      aria-label="Week calendar"
      style={{ '--hour-height': `${HOUR_HEIGHT_PX}px` } as CSSProperties}
    >
      <div className="week-grid-header">
        <div className="week-grid-gutter" aria-hidden="true" />

        <ol className="week-grid-days" aria-label="Days of the week">
          {DAY_LABELS.map((day) => (
            <li key={day}>{day}</li>
          ))}
        </ol>
      </div>

      <div className="week-grid-body">
        <ol className="week-grid-hours" aria-label="Hours">
          {HOURS.map((hour) => (
            <li key={hour}>{formatHourLabel(hour)}</li>
          ))}
        </ol>

        <div className="week-grid-columns">
          {DAY_LABELS.map((day, dayIndex) => (
            <div key={day} className="week-grid-column" data-day={day}>
              {sessionsByDay[dayIndex].map((session) => (
                <article
                  key={session.start}
                  className="week-grid-session"
                  aria-label={`Suggested session for ${session.title}: ${formatSessionTime(session.start, session.end)}`}
                  style={getSessionPosition(session)}
                >
                  {session.title}
                </article>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
