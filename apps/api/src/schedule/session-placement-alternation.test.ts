import { describe, expect, it } from 'vitest';
import {
  placeSessions,
  type PlacementAssignment,
  type PlacementPreferences,
  type PlacementSlot,
} from './session-placement.js';

const prefs: PlacementPreferences = {
  minSessionMinutes: 30,
  maxSessionMinutes: 60,
  maxStudyMinutesPerDay: 240,
  breakMinutes: 0,
};

function assignment(
  id: string,
  deadline = '2030-01-15T23:00:00Z',
  estimatedMinutes = 600,
): PlacementAssignment {
  return { id, deadline, estimatedMinutes };
}

function slot(start: string, end: string): PlacementSlot {
  return { start, end };
}

// Get just the assignment order to make alternation easy to read.
function ids(result: ReturnType<typeof placeSessions>): string[] {
  return result.sessions.map((session) => session.assignmentId);
}

describe('Daily assignment alternation', () => {
  it('session-placement-2 alternates two eligible assignments', () => {
    const result = placeSessions(
      [assignment('A'), assignment('B')],
      [slot('2030-01-10T09:00:00Z', '2030-01-10T13:00:00Z')],
      prefs,
      'UTC',
    );

    expect(ids(result)).toEqual(['A', 'B', 'A', 'B']);
  });

  it('session-placement-2 gives the earlier deadline the extra session', () => {
    // Put the later assignment first to check deadline sorting.
    const result = placeSessions(
      [assignment('later', '2030-01-15T12:00:00Z'), assignment('sooner', '2030-01-14T12:00:00Z')],
      [slot('2030-01-10T09:00:00Z', '2030-01-10T12:00:00Z')],
      prefs,
      'UTC',
    );

    expect(ids(result)).toEqual(['sooner', 'later', 'sooner']);
  });

  it('session-placement-2 uses input order when deadlines match', () => {
    const result = placeSessions(
      [assignment('B'), assignment('A')],
      [slot('2030-01-10T09:00:00Z', '2030-01-10T12:00:00Z')],
      prefs,
      'UTC',
    );

    expect(ids(result)).toEqual(['B', 'A', 'B']);
  });

  it('session-placement-2 remembers turns across slots and resets each day', () => {
    const result = placeSessions(
      [assignment('A'), assignment('B')],
      [
        slot('2030-01-10T09:00:00Z', '2030-01-10T10:00:00Z'),
        slot('2030-01-10T12:00:00Z', '2030-01-10T14:00:00Z'),
        slot('2030-01-11T09:00:00Z', '2030-01-11T11:00:00Z'),
      ],
      prefs,
      'UTC',
    );

    // Day one ends after A's second turn; day two starts with A again.
    expect(ids(result)).toEqual(['A', 'B', 'A', 'A', 'B']);
  });

  it('session-placement-2 skips finished work, tiny remainders, and missed deadlines', () => {
    const result = placeSessions(
      [
        assignment('expired', '2030-01-10T08:00:00Z', 60),
        assignment('tiny', '2030-01-11T12:00:00Z', 15),
        assignment('finished', '2030-01-12T12:00:00Z', 60),
        assignment('remaining', '2030-01-13T12:00:00Z', 180),
      ],
      [slot('2030-01-10T09:00:00Z', '2030-01-10T13:00:00Z')],
      prefs,
      'UTC',
    );

    expect(ids(result)).toEqual(['finished', 'remaining', 'remaining', 'remaining']);
    expect(result.unplaced).toEqual([
      { assignmentId: 'expired', remainingMinutes: 60 },
      { assignmentId: 'tiny', remainingMinutes: 15 },
    ]);
  });

  it('session-placement-2 rotates through three assignments', () => {
    const result = placeSessions(
      [assignment('A'), assignment('B'), assignment('C')],
      [slot('2030-01-10T09:00:00Z', '2030-01-10T15:00:00Z')],
      { ...prefs, maxStudyMinutesPerDay: 360 },
      'UTC',
    );

    expect(ids(result)).toEqual(['A', 'B', 'C', 'A', 'B', 'C']);
  });

  it('session-placement-2 allows one assignment to continue with breaks', () => {
    const result = placeSessions(
      [assignment('A', undefined, 180)],
      [slot('2030-01-10T09:00:00Z', '2030-01-10T12:20:00Z')],
      { ...prefs, breakMinutes: 10 },
      'UTC',
    );

    expect(ids(result)).toEqual(['A', 'A', 'A']);
    expect(result.sessions.map((session) => session.start)).toEqual([
      '2030-01-10T09:00:00.000Z',
      '2030-01-10T10:10:00.000Z',
      '2030-01-10T11:20:00.000Z',
    ]);
    expect(result.unplaced).toEqual([]);
  });

  it('session-placement-2 preserves slot boundaries, deadlines, breaks, and daily limits', () => {
    const assignments = [
      assignment('A', '2030-01-10T10:00:00Z', 120),
      assignment('B', '2030-01-11T12:00:00Z', 120),
    ];

    // These overlap, so they must count as one window rather than extra time.
    const result = placeSessions(
      assignments,
      [
        slot('2030-01-10T09:30:00Z', '2030-01-10T12:00:00Z'),
        slot('2030-01-10T09:00:00Z', '2030-01-10T10:30:00Z'),
      ],
      { ...prefs, breakMinutes: 10, maxStudyMinutesPerDay: 150 },
      'UTC',
    );

    expect(ids(result)).toEqual(['A', 'B', 'B']);
    expect(result.sessions.map((session) => session.durationMinutes)).toEqual([60, 60, 30]);
    expect(result.unplaced).toEqual([
      { assignmentId: 'A', remainingMinutes: 60 },
      { assignmentId: 'B', remainingMinutes: 30 },
    ]);

    for (const [index, session] of result.sessions.entries()) {
      const source = assignments.find((item) => item.id === session.assignmentId)!;

      expect(Date.parse(session.start)).toBeGreaterThanOrEqual(Date.parse('2030-01-10T09:00:00Z'));
      expect(Date.parse(session.end)).toBeLessThanOrEqual(Date.parse('2030-01-10T12:00:00Z'));
      expect(Date.parse(session.end)).toBeLessThanOrEqual(Date.parse(source.deadline));

      if (index > 0) {
        const previous = result.sessions[index - 1]!;
        expect(Date.parse(session.start) - Date.parse(previous.end)).toBeGreaterThanOrEqual(
          10 * 60_000,
        );
      }
    }
  });

  it('session-placement-2 uses local days rather than UTC dates', () => {
    const result = placeSessions(
      [assignment('A'), assignment('B')],
      [
        // Both slots are January 10 in Los Angeles despite different UTC dates.
        slot('2030-01-10T23:00:00Z', '2030-01-11T00:00:00Z'),
        slot('2030-01-11T01:00:00Z', '2030-01-11T03:00:00Z'),
        // This slot is January 11 locally.
        slot('2030-01-11T17:00:00Z', '2030-01-11T18:00:00Z'),
      ],
      { ...prefs, maxStudyMinutesPerDay: 120 },
      'America/Los_Angeles',
    );

    expect(ids(result)).toEqual(['A', 'B', 'A']);
    expect(result.sessions.map((session) => session.start)).toEqual([
      '2030-01-10T23:00:00.000Z',
      '2030-01-11T01:00:00.000Z',
      '2030-01-11T17:00:00.000Z',
    ]);
  });

  it('session-placement-2 resets correctly across daylight saving changes', () => {
    // Check both the spring and fall clock changes.
    for (const [start, end, midnight] of [
      ['2030-03-10T07:30:00Z', '2030-03-10T12:00:00Z', '2030-03-10T08:00:00.000Z'],
      ['2030-11-03T06:30:00Z', '2030-11-03T12:00:00Z', '2030-11-03T07:00:00.000Z'],
    ]) {
      const result = placeSessions(
        [assignment('A', '2030-12-01T00:00:00Z'), assignment('B', '2030-12-01T00:00:00Z')],
        [slot(start!, end!)],
        { ...prefs, maxStudyMinutesPerDay: 120 },
        'America/Los_Angeles',
      );

      expect(ids(result)).toEqual(['A', 'A', 'B']);
      expect(result.sessions.map((session) => session.durationMinutes)).toEqual([30, 60, 60]);
      expect(result.sessions[1]!.start).toBe(midnight);
    }
  });

  it('session-placement-2 reports exact leftovers without changing inputs', () => {
    const assignments = [
      assignment('later', '2030-01-15T12:00:00Z', 90),
      assignment('sooner', '2030-01-14T12:00:00Z', 75),
    ];
    const slots = [slot('2030-01-10T09:00:00Z', '2030-01-10T11:00:00Z')];
    const preferences = { ...prefs };
    const before = structuredClone({ assignments, slots, preferences });

    const result = placeSessions(assignments, slots, preferences, 'UTC');

    expect(ids(result)).toEqual(['sooner', 'later']);
    expect(result.unplaced).toEqual([
      { assignmentId: 'sooner', remainingMinutes: 15 },
      { assignmentId: 'later', remainingMinutes: 30 },
    ]);

    // Same inputs should produce the same answer every time.
    expect(placeSessions(assignments, slots, preferences, 'UTC')).toEqual(result);
    expect({ assignments, slots, preferences }).toEqual(before);
  });

  it('session-placement-2 retains validation and handles empty inputs', () => {
    expect(placeSessions([], [], prefs, 'UTC')).toEqual({
      sessions: [],
      unplaced: [],
    });

    expect(() => placeSessions([assignment('A', undefined, 0)], [], prefs, 'UTC')).toThrow(
      RangeError,
    );

    expect(() => placeSessions([assignment('A'), assignment('A')], [], prefs, 'UTC')).toThrow(
      RangeError,
    );

    expect(() =>
      placeSessions([assignment('A', '2030-02-30T12:00:00Z')], [], prefs, 'UTC'),
    ).toThrow(RangeError);

    expect(() => placeSessions([], [], { ...prefs, breakMinutes: -1 }, 'UTC')).toThrow(RangeError);

    expect(() => placeSessions([], [], prefs, 'MadeUp/Zone')).toThrow(RangeError);
  });
});
