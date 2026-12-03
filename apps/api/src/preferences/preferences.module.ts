import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../database/prisma.module.js';
import { PreferencesController } from './preferences.controller.js';
import { PreferencesService } from './preferences.service.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [PreferencesController],
  providers: [PreferencesService],
  // Lets scheduling load a student's saved preferences.
  exports: [PreferencesService],
})
export class PreferencesModule {}
