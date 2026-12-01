import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { UpdateAssignmentSchema } from '@pocket-watch/contracts';
import type { AuthUser } from '../auth/auth.service.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { AssignmentsService } from './assignments.service.js';

// All routes require a valid signed-in session.
@Controller('assignments')
@UseGuards(SessionGuard)
export class AssignmentsController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  // Retrieve one assignment belonging to the signed-in user.
  @Get(':id')
  getOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.assignmentsService.getOne(user.id, id);
  }

  // Validate the changes before writing anything to the database.
  @Patch(':id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: unknown) {
    const result = UpdateAssignmentSchema.safeParse(body);

    if (!result.success) {
      throw new BadRequestException({
        message: 'Invalid assignment update',
        issues: result.error.issues,
      });
    }

    return this.assignmentsService.update(user.id, id, result.data);
  }

  // A successful delete returns 204 with no response body.
  @Delete(':id')
  @HttpCode(204)
  async delete(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<void> {
    await this.assignmentsService.delete(user.id, id);
  }
}
