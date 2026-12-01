import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { GoogleCalendarModule } from '../integrations/google-calendar/google-calendar.module.js';
import { PreferencesModule } from '../preferences/preferences.module.js';
import { SchedulingController } from './scheduling.controller.js';

@Module({
  // SessionGuard (signed-in routes), GoogleCalendarService (busy times), and PreferencesService (saved preferences).
  imports: [AuthModule, GoogleCalendarModule, PreferencesModule],
  controllers: [SchedulingController],
})
export class SchedulingModule {}
