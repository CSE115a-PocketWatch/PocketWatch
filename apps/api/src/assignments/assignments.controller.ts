import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CreateAssignmentSchema, UpdateAssignmentSchema } from '@pocket-watch/contracts';
import type { AuthUser } from '../auth/auth.service.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { AssignmentsService } from './assignments.service.js';

// All routes require a valid signed-in session.
@Controller('assignments')
@UseGuards(SessionGuard)
export class AssignmentsController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  // Save a new assignment for the signed-in user. Nest returns 201 for POST.
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    // The shared schema also drops fields the server owns (id, userId, status).
    const result = CreateAssignmentSchema.safeParse(body);

    if (!result.success) {
      throw new BadRequestException({
        message: 'Invalid assignment',
        issues: result.error.issues,
      });
    }

    return this.assignmentsService.create(user.id, result.data);
  }

  // List the signed-in user's assignments, soonest deadline first.
  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.assignmentsService.list(user.id);
  }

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
