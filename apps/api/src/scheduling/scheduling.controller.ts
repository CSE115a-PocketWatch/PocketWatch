import { BadRequestException, Body, Controller, Get, HttpCode, Post, Query, UseGuards } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.service.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { parseDateRange } from '../common/date-range.js';
import { GoogleCalendarService } from '../integrations/google-calendar/google-calendar.service.js';
import { PreferencesService } from '../preferences/preferences.service.js';
import { placeSessions, PlacementResult } from '../schedule/session-placement.js';
import { DEFAULT_AVAILABILITY } from './availability.js';
import { findFreeSlots, TimeSlot } from './free-slots.js';
import { parseGenerateRequest } from './generate-request.js';
import { availabilityFrom, DEFAULT_PREFERENCES, limitsFrom } from './study-limits.js';

export type FreeSlotsResult = { timeZone: string; free: TimeSlot[] };
export type GeneratedSchedule = { timeZone: string } & PlacementResult;

// All routes here start with /schedule.
@Controller('schedule')
export class SchedulingController {
  constructor(
    private readonly googleCalendarService: GoogleCalendarService,
    private readonly preferencesService: PreferencesService,
  ) {}

  // GET /schedule/free-slots?from=...&to=...: when the signed-in user is free to study.
  @Get('free-slots')
  @UseGuards(SessionGuard)
  async freeSlots(
    @CurrentUser() user: AuthUser,
    @Query('from') fromParam: unknown,
    @Query('to') toParam: unknown,
  ): Promise<FreeSlotsResult> {
    const { from, to } = parseDateRange(fromParam, toParam);
    const { timeZone, busy } = await this.googleCalendarService.getBusyTimes(user.id, from, to);

    // Saved study preferences don't exist yet, so use the default availability.
    return { timeZone, free: findFreeSlots(DEFAULT_AVAILABILITY, busy, from, to, timeZone) };
  }

  // POST /schedule/generate: a draft study plan for the given assignments. Nothing is saved.
  @Post('generate')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async generate(@CurrentUser() user: AuthUser, @Body() body: unknown): Promise<GeneratedSchedule> {
    const { assignments, from, to } = parseGenerateRequest(body, new Date());
    const { timeZone, busy } = await this.googleCalendarService.getBusyTimes(user.id, from, to);

    // The student's saved study preferences, or the defaults if they haven't saved any.
    const preferences = (await this.preferencesService.getPreferences(user.id)) ?? DEFAULT_PREFERENCES;
    const free = findFreeSlots(availabilityFrom(preferences), busy, from, to, timeZone);

    try {
      return { timeZone, ...placeSessions(assignments, free, limitsFrom(preferences), timeZone) };
    } catch (error) {
      // placeSessions does its own strict checks (like Feb 30); treat those as bad input.
      if (error instanceof RangeError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }
}
