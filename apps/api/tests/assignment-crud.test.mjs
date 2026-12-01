import 'reflect-metadata';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { AssignmentSchema } from '@pocket-watch/contracts';
import { AssignmentsController } from '../dist/assignments/assignments.controller.js';
import { AssignmentsService } from '../dist/assignments/assignments.service.js';
import { PrismaService } from '../dist/database/prisma.service.js';
import { AuthService } from '../dist/auth/auth.service.js';
import { SessionGuard } from '../dist/auth/session.guard.js';

// Start with separate assignments for two different users.
function makeAssignment(id, userId) {
  return {
    id,
    userId,
    title: 'Original title',
    description: 'Original description',
    deadline: new Date('2030-01-10T18:00:00Z'),
    estimatedMinutes: 90,
    priority: 'medium',
    status: 'todo',
    createdAt: new Date('2030-01-01T00:00:00Z'),
    updatedAt: new Date('2030-01-01T00:00:00Z'),
  };
}

// Each test gets its own API and fake database.
// The controller, service, and session guard are the real implementations.
async function withApi(run) {
  const records = new Map([
    ['alice-task', makeAssignment('alice-task', 'alice')],
    ['bob-task', makeAssignment('bob-task', 'bob')],
  ]);

  const writes = [];

  // Honor every supplied condition so missing ownership filters
  // can cause our isolation tests to fail.
  const matches = (record, where) =>
    Object.entries(where).every(([key, value]) => record[key] === value);

  const project = (record, select) =>
    Object.fromEntries(
      Object.entries(select)
        .filter(([, included]) => included)
        .map(([key]) => [key, structuredClone(record[key])]),
    );

  const prisma = {
    assignment: {
      async findFirst({ where, select }) {
        const record = [...records.values()].find((item) => matches(item, where));
        return record ? project(record, select) : null;
      },

      async updateManyAndReturn({ where, data, select }) {
        writes.push({ operation: 'update', where: structuredClone(where) });
        const updated = [];

        for (const record of records.values()) {
          if (matches(record, where)) {
            Object.assign(record, data);
            updated.push(project(record, select));
          }
        }

        return updated;
      },

      async deleteMany({ where }) {
        writes.push({ operation: 'delete', where: structuredClone(where) });
        let count = 0;

        for (const [id, record] of records) {
          if (matches(record, where)) {
            records.delete(id);
            count += 1;
          }
        }

        return { count };
      },
    },
  };

  // Replace only session lookup; keep the real guard checking cookies.
  const auth = {
    async getUserFromSession(sessionId) {
      const userId =
        sessionId === 'alice-session' ? 'alice' : sessionId === 'bob-session' ? 'bob' : null;

      // Both expired and unknown session IDs represent invalid sessions.
      return userId
        ? {
            id: userId,
            email: `${userId}@example.com`,
            name: userId,
            avatarUrl: null,
          }
        : null;
    },
  };

  class TestModule {}

  Module({
    controllers: [AssignmentsController],
    providers: [
      AssignmentsService,
      SessionGuard,
      { provide: PrismaService, useValue: prisma },
      { provide: AuthService, useValue: auth },
    ],
  })(TestModule);

  const app = await NestFactory.create(TestModule, { logger: false });
  app.use(cookieParser());

  try {
    await app.listen(0, '127.0.0.1');
    const baseUrl = await app.getUrl();

    async function request(id, method = 'GET', body, session = 'alice-session') {
      const headers = {};

      if (session !== null) {
        headers.Cookie = `session=${session}`;
      }

      if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
      }

      return fetch(`${baseUrl}/assignments/${id}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    }

    await run({ request, records, writes });
  } finally {
    await app.close();
  }
}

test('assignment-crud-2 retrieves an owned assignment with only public fields', async () => {
  await withApi(async ({ request }) => {
    const response = await request('alice-task');

    assert.equal(response.status, 200);
    const body = await response.json();

    assert.deepEqual(body, {
      id: 'alice-task',
      title: 'Original title',
      description: 'Original description',
      deadline: '2030-01-10T18:00:00.000Z',
      estimatedMinutes: 90,
      priority: 'medium',
      status: 'todo',
    });
    assert.equal(AssignmentSchema.safeParse(body).success, true);
  });
});

test('assignment-crud-2 updates accepted fields and preserves omitted fields', async () => {
  await withApi(async ({ request, records, writes }) => {
    const response = await request('alice-task', 'PATCH', {
      title: '  Updated title  ',
      estimatedMinutes: 120,
      priority: 'high',
      status: 'in_progress',
    });

    assert.equal(response.status, 200);
    const body = await response.json();

    assert.equal(body.title, 'Updated title');
    assert.equal(body.estimatedMinutes, 120);
    assert.equal(body.priority, 'high');
    assert.equal(body.status, 'in_progress');
    assert.equal(body.description, 'Original description');
    assert.equal(body.deadline, '2030-01-10T18:00:00.000Z');

    // Retrieve again so we check persistence, not only the PATCH response.
    assert.deepEqual(await (await request('alice-task')).json(), body);
    assert.equal(records.get('alice-task').title, 'Updated title');
    assert.deepEqual(writes[0].where, {
      id: 'alice-task',
      userId: 'alice',
    });
  });
});

test('assignment-crud-2 clears the description with null', async () => {
  await withApi(async ({ request }) => {
    const response = await request('alice-task', 'PATCH', {
      description: null,
    });

    assert.equal(response.status, 200);
    assert.equal((await response.json()).description, null);
    assert.equal((await (await request('alice-task')).json()).description, null);
  });
});

test('assignment-crud-2 rejects invalid updates without writing changes', async () => {
  await withApi(async ({ request, records, writes }) => {
    const before = structuredClone([...records]);

    const invalidBodies = [
      {},
      [],
      { title: '   ' },
      { title: 'x'.repeat(201) },
      { description: 'x'.repeat(2001) },
      { deadline: '2030-02-30T12:00:00Z' },
      { deadline: '2030-01-10T12:00:00' },
      { estimatedMinutes: 0 },
      { estimatedMinutes: -10 },
      { estimatedMinutes: 1.5 },
      { estimatedMinutes: '60' },
      { estimatedMinutes: 10001 },
      { priority: 'urgent' },
      { status: 'unknown' },
    ];

    for (const body of invalidBodies) {
      const response = await request('alice-task', 'PATCH', body);
      assert.equal(response.status, 400, JSON.stringify(body));
    }

    assert.deepEqual([...records], before);
    assert.equal(writes.length, 0);
  });
});

test('assignment-crud-2 ignores unsupported fields and rejects unsupported-only updates', async () => {
  await withApi(async ({ request, records, writes }) => {
    const original = structuredClone(records.get('alice-task'));

    const response = await request('alice-task', 'PATCH', {
      title: 'Allowed change',
      id: 'changed-id',
      userId: 'bob',
      createdAt: '2040-01-01T00:00:00Z',
      updatedAt: '2040-01-01T00:00:00Z',
    });

    assert.equal(response.status, 200);
    const record = records.get('alice-task');

    assert.equal(record.title, 'Allowed change');
    assert.equal(record.id, original.id);
    assert.equal(record.userId, original.userId);
    assert.deepEqual(record.createdAt, original.createdAt);
    assert.deepEqual(record.updatedAt, original.updatedAt);

    const writeCount = writes.length;
    const unsupportedOnly = await request('alice-task', 'PATCH', {
      userId: 'bob',
    });

    assert.equal(unsupportedOnly.status, 400);
    assert.equal(writes.length, writeCount);
  });
});

test('assignment-crud-2 deletes an owned assignment and returns an empty 204', async () => {
  await withApi(async ({ request, records, writes }) => {
    const response = await request('alice-task', 'DELETE');

    assert.equal(response.status, 204);
    assert.equal(await response.text(), '');
    assert.equal(records.has('alice-task'), false);
    assert.equal((await request('alice-task')).status, 404);
    assert.equal((await request('alice-task', 'DELETE')).status, 404);
    assert.deepEqual(writes[0].where, {
      id: 'alice-task',
      userId: 'alice',
    });
  });
});

test('assignment-crud-2 returns 404 for missing and differently owned assignments', async () => {
  await withApi(async ({ request, records }) => {
    const before = structuredClone([...records]);

    for (const id of ['missing-task', 'bob-task']) {
      for (const method of ['GET', 'PATCH', 'DELETE']) {
        const response = await request(
          id,
          method,
          method === 'PATCH' ? { title: 'Not allowed' } : undefined,
        );

        assert.equal(response.status, 404, `${method} ${id}`);
      }
    }

    assert.deepEqual([...records], before);

    // Bob can still retrieve his own assignment.
    const bobResponse = await request('bob-task', 'GET', undefined, 'bob-session');
    assert.equal(bobResponse.status, 200);
    assert.equal((await bobResponse.json()).title, 'Original title');
  });
});

test('assignment-crud-2 rejects missing invalid and expired sessions on every route', async () => {
  await withApi(async ({ request, records, writes }) => {
    const before = structuredClone([...records]);

    for (const session of [null, 'unknown-session', 'expired-session']) {
      for (const method of ['GET', 'PATCH', 'DELETE']) {
        const response = await request(
          'alice-task',
          method,
          method === 'PATCH' ? { title: 'Not allowed' } : undefined,
          session,
        );

        assert.equal(response.status, 401, `${method} ${session}`);
      }
    }

    assert.deepEqual([...records], before);
    assert.equal(writes.length, 0);
  });
});

test('assignment-crud-2 returns offset deadlines as equivalent UTC values', async () => {
  await withApi(async ({ request, records }) => {
    const response = await request('alice-task', 'PATCH', {
      deadline: '2030-01-10T10:00:00-08:00',
    });

    assert.equal(response.status, 200);
    const body = await response.json();

    assert.equal(body.deadline, '2030-01-10T18:00:00.000Z');
    assert.equal(AssignmentSchema.safeParse(body).success, true);
    assert.equal(records.get('alice-task').deadline.toISOString(), '2030-01-10T18:00:00.000Z');
  });
});
