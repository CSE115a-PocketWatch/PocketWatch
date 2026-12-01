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

const essay = {
  title: 'History essay',
  deadline: '2030-01-10T23:59:00-08:00',
  estimatedMinutes: 180,
};

// Each test gets its own API and an empty fake Assignment table.
// The controller, service, and session guard are the real implementations.
async function withApi(run) {
  const records = [];

  // Return only the selected fields, like Prisma does.
  const project = (record, select) =>
    Object.fromEntries(
      Object.entries(select)
        .filter(([, included]) => included)
        .map(([key]) => [key, structuredClone(record[key])]),
    );

  const prisma = {
    assignment: {
      calls: { create: [], findMany: [] },

      async create({ data, select }) {
        this.calls.create.push(structuredClone(data));
        const record = {
          id: `assignment-${records.length + 1}`,
          status: 'todo',
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        records.push(record);
        return project(record, select);
      },

      // Honor the where and orderBy we're given, so a missing owner
      // filter or sort makes the tests fail.
      async findMany({ where, orderBy, select }) {
        this.calls.findMany.push(structuredClone({ where, orderBy }));
        const matching = records.filter((record) =>
          Object.entries(where).every(([key, value]) => record[key] === value),
        );
        for (const order of [...orderBy].reverse()) {
          const [[key, direction]] = Object.entries(order);
          matching.sort((a, b) => (a[key] - b[key]) * (direction === 'asc' ? 1 : -1));
        }
        return matching.map((record) => project(record, select));
      },
    },
  };

  // Replace only session lookup; keep the real guard checking cookies.
  const auth = {
    async getUserFromSession(sessionId) {
      const userId =
        sessionId === 'alice-session' ? 'alice' : sessionId === 'bob-session' ? 'bob' : null;

      return userId
        ? { id: userId, email: `${userId}@example.com`, name: userId, avatarUrl: null }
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

    async function request(method, body, session = 'alice-session') {
      const headers = {};

      if (session !== null) {
        headers.Cookie = `session=${session}`;
      }

      if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
      }

      return fetch(`${baseUrl}/assignments`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    }

    const create = (body, session) => request('POST', body, session);
    const list = (session) => request('GET', undefined, session);

    await run({ create, list, records, calls: prisma.assignment.calls });
  } finally {
    await app.close();
  }
}

test('assignment-crud-1 saves a new assignment and returns 201 with defaults', async () => {
  await withApi(async ({ create, records }) => {
    const response = await create({ ...essay, title: '  History essay  ' });

    assert.equal(response.status, 201);
    const body = await response.json();

    assert.deepEqual(body, {
      id: 'assignment-1',
      title: 'History essay',
      description: null,
      deadline: '2030-01-11T07:59:00.000Z',
      estimatedMinutes: 180,
      priority: 'medium',
      status: 'todo',
    });
    assert.equal(AssignmentSchema.safeParse(body).success, true);
    assert.equal(records.length, 1);
    assert.equal(records[0].userId, 'alice');
  });
});

test('assignment-crud-1 saves an optional description and priority', async () => {
  await withApi(async ({ create }) => {
    const response = await create({ ...essay, description: 'Chapters 3 to 5', priority: 'high' });

    assert.equal(response.status, 201);
    const body = await response.json();

    assert.equal(body.description, 'Chapters 3 to 5');
    assert.equal(body.priority, 'high');
  });
});

test('assignment-crud-1 lists only the signed-in user assignments, soonest deadline first', async () => {
  await withApi(async ({ create, list, calls }) => {
    // Nothing saved yet.
    const empty = await list();
    assert.equal(empty.status, 200);
    assert.deepEqual(await empty.json(), []);

    await create({ ...essay, title: 'Essay', deadline: '2030-01-20T12:00:00Z' });
    await create({ ...essay, title: 'Lab', deadline: '2030-01-05T12:00:00Z' });
    await create({ ...essay, title: 'Bob quiz', deadline: '2030-01-01T12:00:00Z' }, 'bob-session');

    const response = await list();
    assert.equal(response.status, 200);
    const body = await response.json();

    assert.deepEqual(
      body.map((assignment) => assignment.title),
      ['Lab', 'Essay'],
    );
    for (const assignment of body) {
      assert.equal(AssignmentSchema.safeParse(assignment).success, true);
      assert.equal('userId' in assignment, false);
    }
    assert.deepEqual(calls.findMany.at(-1).where, { userId: 'alice' });
  });
});

test('assignment-crud-1 ignores userId, id, and status sent in the body', async () => {
  await withApi(async ({ create, records, calls }) => {
    const response = await create({ ...essay, userId: 'bob', id: 'chosen-id', status: 'done' });

    assert.equal(response.status, 201);
    const body = await response.json();

    assert.equal(body.id, 'assignment-1');
    assert.equal(body.status, 'todo');
    assert.equal('userId' in body, false);
    assert.equal(records[0].userId, 'alice');
    assert.deepEqual(Object.keys(calls.create[0]).sort(), [
      'deadline',
      'description',
      'estimatedMinutes',
      'priority',
      'title',
      'userId',
    ]);
  });
});

test('assignment-crud-1 rejects an invalid body with 400 without saving', async () => {
  await withApi(async ({ create, records }) => {
    const badBodies = [
      null,
      [],
      { ...essay, title: undefined },
      { ...essay, title: '   ' },
      { ...essay, title: 'x'.repeat(201) },
      { ...essay, description: 'x'.repeat(2001) },
      { ...essay, description: 42 },
      { ...essay, deadline: undefined },
      { ...essay, deadline: '2030-01-10T23:59:00' },
      { ...essay, deadline: 'next friday' },
      { ...essay, estimatedMinutes: 0 },
      { ...essay, estimatedMinutes: 10_001 },
      { ...essay, estimatedMinutes: 1.5 },
      { ...essay, estimatedMinutes: '60' },
      { ...essay, priority: 'urgent' },
    ];

    for (const body of badBodies) {
      const response = await create(body);
      assert.equal(response.status, 400, JSON.stringify(body)?.slice(0, 80));
    }
    assert.equal(records.length, 0);
  });
});

test('assignment-crud-1 returns 401 without a valid session', async () => {
  await withApi(async ({ create, list, records, calls }) => {
    assert.equal((await create(essay, null)).status, 401);
    assert.equal((await create(essay, 'expired-session')).status, 401);
    assert.equal((await list(null)).status, 401);
    assert.equal((await list('expired-session')).status, 401);

    assert.equal(records.length, 0);
    assert.equal(calls.findMany.length, 0);
  });
});
