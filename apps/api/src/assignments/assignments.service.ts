import { Injectable, NotFoundException } from '@nestjs/common';
import type { CreateAssignmentSchema, UpdateAssignment } from '@pocket-watch/contracts';
import { PrismaService } from '../database/prisma.service.js';

// Return only the fields in the shared assignment contract.
const assignmentSelect = {
  id: true,
  title: true,
  description: true,
  deadline: true,
  estimatedMinutes: true,
  priority: true,
  status: true,
} as const;

// A create body after CreateAssignmentSchema has checked it and filled in defaults.
type NewAssignment = ReturnType<typeof CreateAssignmentSchema.parse>;

@Injectable()
export class AssignmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, input: NewAssignment) {
    // The owner always comes from the session. Status starts as "todo" (the database default).
    return this.prisma.assignment.create({
      data: {
        userId,
        title: input.title,
        description: input.description ?? null,
        deadline: new Date(input.deadline),
        estimatedMinutes: input.estimatedMinutes,
        priority: input.priority,
      },
      select: assignmentSelect,
    });
  }

  async list(userId: string) {
    // Only this user's assignments; ties on deadline keep the order they were added.
    return this.prisma.assignment.findMany({
      where: { userId },
      orderBy: [{ deadline: 'asc' }, { createdAt: 'asc' }],
      select: assignmentSelect,
    });
  }

  async getOne(userId: string, id: string) {
    // Checking both fields prevents users from reading another user's work.
    const assignment = await this.prisma.assignment.findFirst({
      where: { id, userId },
      select: assignmentSelect,
    });

    if (!assignment) {
      throw new NotFoundException('Assignment not found');
    }

    return assignment;
  }

  async update(userId: string, id: string, input: UpdateAssignment) {
    // Only copy editable fields, even if another caller bypasses validation.
    const data = {
      ...(input.title !== undefined && { title: input.title }),
      ...(input.description !== undefined && {
        description: input.description,
      }),
      ...(input.deadline !== undefined && {
        deadline: new Date(input.deadline),
      }),
      ...(input.estimatedMinutes !== undefined && {
        estimatedMinutes: input.estimatedMinutes,
      }),
      ...(input.priority !== undefined && { priority: input.priority }),
      ...(input.status !== undefined && { status: input.status }),
    };

    // Keep ownership in the update itself, not just an earlier lookup.
    const assignments = await this.prisma.assignment.updateManyAndReturn({
      where: { id, userId },
      data,
      select: assignmentSelect,
    });

    const assignment = assignments[0];

    if (!assignment) {
      throw new NotFoundException('Assignment not found');
    }

    return assignment;
  }

  async delete(userId: string, id: string): Promise<void> {
    // A missing or differently owned assignment produces the same 404.
    const result = await this.prisma.assignment.deleteMany({
      where: { id, userId },
    });

    if (result.count === 0) {
      throw new NotFoundException('Assignment not found');
    }
  }
}
