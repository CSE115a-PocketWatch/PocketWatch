---
id: session-placement-2
story: 3.2
sprint: 4
assignee: jenitasj
estimate_hours: 5
---

# Alternate daily study sessions between assignments

## Description

Serves story 3.2 by giving multiple assignments study time each day
rather than placing all possible work for one assignment first.

Includes changing the existing placement function to alternate between
eligible assignments, prioritizing earlier deadlines at the start of
each local day, and automated tests.

API integration, assignment persistence, three schedule alternatives,
and finding free slots are out of scope.

## Specs

- Update placeSessions in apps/api/src/schedule/session-placement.ts.
- Keep its existing parameters, exported types, and result shape.
- Process the supplied free time chronologically.
- At the start of each local calendar day, order assignments by deadline,
  preserving input order when deadlines are equal.
- Assignments take turns receiving one session in this order.
  After the last assignment, start another round.
- Preserve the turn position across separate free slots on the same day.
  Reset the order at the start of a new local day.
- An assignment is eligible only when its remaining work is at least
  minSessionMinutes and a valid session can fit before its deadline
  at the current position.
- Skip assignments that cannot receive a valid session at the current
  position. Continue checking the others in round order.
- If no assignment can fit at the current position, advance to the next
  available slot or local day boundary.
- Completed assignments and remainders below the minimum session length
  no longer take turns.
- With two equally eligible assignments and enough remaining work,
  alternate A, B, A, B. Start each day with the earlier deadline.
  An odd number of sessions therefore gives that assignment one extra.
- For identical deadlines, input order determines which assignment
  starts each day and receives the extra session.
- With three or more eligible assignments, use the same round-robin rule.
- If only one assignment remains eligible, allow consecutive sessions
  for it while respecting breaks and all other limits.
- Session duration remains the largest whole-minute duration permitted
  by remaining work, maximum session length, slot capacity, deadline,
  local midnight, and the remaining daily limit.
- Preserve minimum session length, no overlaps, deadline limits,
  merged free-slot capacity, and breaks between generated sessions.
- Continue using the supplied breakMinutes value. Choosing a fixed
  application-wide break remains the responsibility of the caller.
- Preserve daily study limits based on the supplied time zone,
  including across daylight saving changes.
- Return exact unplaced remaining minutes in deadline order,
  preserving input order for ties.
- Preserve input validation, deterministic results, and input immutability.
- Add tests in apps/api/src/schedule/session-placement-alternation.test.ts.
- Prefix every new test name with "session-placement-2 ".
- Run through pnpm --filter @pocket-watch/api test.

## Requirements

- Reuse the existing placement function and types.
- Add no runtime dependencies.
- Do not change database models, authentication, or API routes.
- Do not modify earlier task specifications.
- Preserve existing backend tests unless an expectation explicitly
  depends on the assignment-first behavior replaced by this task.
- Any changed existing expectation must still assert the original
  safety constraint, such as daily limits, breaks, or deadlines.
- Backend typecheck and build must continue to pass.

## Acceptance criteria

1. Two eligible assignments alternate sessions within a local day.
2. With three session opportunities and sufficient work for both,
   the earlier-deadline assignment receives the first and third sessions.
3. Equal deadlines use input order consistently, including the
   extra session when the session count is odd.
4. Alternation continues across separate slots on the same day
   and restarts in deadline order on the next local day.
5. Completed, below-minimum, and deadline-ineligible assignments
   are skipped while other assignments continue receiving sessions.
6. Three eligible assignments receive sessions in repeating round order.
7. When only one assignment is eligible, it can receive consecutive
   sessions with the required breaks.
8. Sessions continue to respect free slots, deadlines, minimum/maximum
   lengths, daily limits, and breaks, with no overlapping sessions.
9. Local-day ordering and daily limits remain correct when UTC dates
   differ from local dates and across daylight saving changes.
10. Results report exact unplaced work, remain deterministic,
    preserve inputs, and retain the existing validation behavior.
