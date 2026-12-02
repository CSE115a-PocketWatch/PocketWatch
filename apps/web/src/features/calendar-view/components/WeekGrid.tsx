'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { DAY_LABELS, HOURS_IN_DAY, type BusyTime, type SuggestedSession } from '../types';
import { formatHourLabel, formatSessionTime } from '../week';

const HOUR_HEIGHT_PX = 48;
const FIRST_VISIBLE_HOUR = 8;
const MINUTES_PER_HOUR = 60;
const MS_PER_MINUTE = 60_000;

const HOURS = Array.from({ length: HOURS_IN_DAY }, (_, hour) => hour);

interface WeekGridProps {
  // Monday of the displayed week, or null before the browser's date is known.
  weekStart?: Date | null;
  sessions?: SuggestedSession[];
  // Times the student is already busy in Google Calendar.
  busyTimes?: BusyTime[];
}

// The part of a time range that falls on one day of the displayed week (0 = Monday).
interface DayPiece {
  dayIndex: number;
  start: Date;
  end: Date;
}

interface GridBlock {
  key: string;
  className: string;
  label: string;
  text: string;
  piece: DayPiece;
}

// Splits a time range at midnight and keeps only the pieces inside the displayed week,
// so an event from 10 PM to 1 AM becomes one block on each day.
function splitIntoDays(start: string, end: string, weekStart: Date): DayPiece[] {
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + DAY_LABELS.length);

  const rangeEnd = Math.min(Date.parse(end), weekEnd.getTime());
  const pieces: DayPiece[] = [];
  let pieceStart = new Date(Math.max(Date.parse(start), weekStart.getTime()));

  while (pieceStart.getTime() < rangeEnd) {
    const nextMidnight = new Date(
      pieceStart.getFullYear(),
      pieceStart.getMonth(),
      pieceStart.getDate() + 1,
    );
    const pieceEnd = new Date(Math.min(nextMidnight.getTime(), rangeEnd));

    pieces.push({
      dayIndex: (pieceStart.getDay() + 6) % DAY_LABELS.length,
      start: pieceStart,
      end: pieceEnd,
    });
    pieceStart = pieceEnd;
  }

  return pieces;
}

// Distance from midnight and length, both in pixels.
function getPiecePosition({ start, end }: DayPiece): CSSProperties {
  const minutesFromMidnight = start.getHours() * MINUTES_PER_HOUR + start.getMinutes();
  const lengthMinutes = (end.getTime() - start.getTime()) / MS_PER_MINUTE;

  return {
    top: `${(minutesFromMidnight / MINUTES_PER_HOUR) * HOUR_HEIGHT_PX}px`,
    height: `${(lengthMinutes / MINUTES_PER_HOUR) * HOUR_HEIGHT_PX}px`,
  };
}

function formatPieceTime({ start, end }: DayPiece): string {
  return formatSessionTime(start.toISOString(), end.toISOString());
}

function getBlocksByDay(
  weekStart: Date | null,
  busyTimes: BusyTime[],
  sessions: SuggestedSession[],
): GridBlock[][] {
  const blocksByDay: GridBlock[][] = DAY_LABELS.map(() => []);

  if (!weekStart) {
    return blocksByDay;
  }

  // Busy blocks go first so suggested sessions are drawn on top of them.
  for (const busyTime of busyTimes) {
    for (const piece of splitIntoDays(busyTime.start, busyTime.end, weekStart)) {
      blocksByDay[piece.dayIndex].push({
        key: `busy-${piece.start.toISOString()}`,
        className: 'week-grid-busy',
        label: `Busy: ${formatPieceTime(piece)}`,
        text: 'Busy',
        piece,
      });
    }
  }

  for (const session of sessions) {
    for (const piece of splitIntoDays(session.start, session.end, weekStart)) {
      blocksByDay[piece.dayIndex].push({
        key: `session-${piece.start.toISOString()}`,
        className: 'week-grid-session',
        label: `Suggested session for ${session.title}: ${formatPieceTime(piece)}`,
        text: session.title,
        piece,
      });
    }
  }

  return blocksByDay;
}

export default function WeekGrid({ weekStart = null, sessions = [], busyTimes = [] }: WeekGridProps) {
  const scrollRef = useRef<HTMLElement>(null);
  const blocksByDay = getBlocksByDay(weekStart, busyTimes, sessions);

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
              {blocksByDay[dayIndex].map((block) => (
                <article
                  key={block.key}
                  className={block.className}
                  aria-label={block.label}
                  style={getPiecePosition(block.piece)}
                >
                  {block.text}
                </article>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
