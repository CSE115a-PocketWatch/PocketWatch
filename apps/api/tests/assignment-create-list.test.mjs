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

test('assignment-create-tests-1 accepts exact title and description length limits', async () => {
  await withApi(async ({ create }) => {
    // Values exactly at the limits should still be accepted.
    const title = 'T'.repeat(200);
    const description = 'D'.repeat(2000);

    const response = await create({ ...essay, title, description });

    assert.equal(response.status, 201);
    const body = await response.json();

    assert.equal(body.title, title);
    assert.equal(body.description, description);
    assert.equal(AssignmentSchema.safeParse(body).success, true);
  });
});

test('assignment-create-tests-1 accepts minimum and maximum work estimates', async () => {
  await withApi(async ({ create, records }) => {
    // Check both ends of the allowed range, not only values in the middle.
    for (const estimatedMinutes of [1, 10_000]) {
      const response = await create({ ...essay, estimatedMinutes });

      assert.equal(response.status, 201);
      assert.equal((await response.json()).estimatedMinutes, estimatedMinutes);
    }

    assert.equal(records.length, 2);
  });
});

test('assignment-create-tests-1 accepts leap days and rejects impossible dates', async () => {
  await withApi(async ({ create, records, calls }) => {
    // 2032 is a leap year, so February 29 is a real date.
    const valid = await create({
      ...essay,
      deadline: '2032-02-29T12:00:00Z',
    });

    assert.equal(valid.status, 201);
    assert.equal((await valid.json()).deadline, '2032-02-29T12:00:00.000Z');

    const before = structuredClone(records);
    const createCount = calls.create.length;

    // Invalid dates must be rejected rather than moved into the next month.
    for (const deadline of [
      '2030-02-29T12:00:00Z',
      '2030-02-30T12:00:00Z',
      '2030-04-31T12:00:00Z',
    ]) {
      const response = await create({ ...essay, deadline });

      assert.equal(response.status, 400, deadline);
    }

    assert.deepEqual(records, before);
    assert.equal(calls.create.length, createCount);
  });
});

test('assignment-create-tests-1 rejects missing estimates and incorrect required-field types', async () => {
  await withApi(async ({ create, records, calls }) => {
    // JSON omits undefined properties, so this request has no estimate field.
    const invalidBodies = [
      { ...essay, estimatedMinutes: undefined },
      { ...essay, title: 42 },
      { ...essay, title: null },
      { ...essay, deadline: 42 },
      { ...essay, deadline: null },
      { ...essay, estimatedMinutes: null },
      { ...essay, estimatedMinutes: true },
      { ...essay, estimatedMinutes: -1 },
    ];

    for (const body of invalidBodies) {
      const response = await create(body);

      assert.equal(response.status, 400, JSON.stringify(body));
    }

    // Rejected requests should never reach the database create method.
    assert.equal(calls.create.length, 0);
    assert.equal(records.length, 0);
  });
});

test('assignment-create-tests-1 accepts null descriptions and trims description whitespace', async () => {
  await withApi(async ({ create, records }) => {
    const nullResponse = await create({ ...essay, description: null });

    assert.equal(nullResponse.status, 201);
    assert.equal((await nullResponse.json()).description, null);

    const trimmedResponse = await create({
      ...essay,
      description: '  Read chapters 3 to 5  ',
    });

    assert.equal(trimmedResponse.status, 201);
    assert.equal((await trimmedResponse.json()).description, 'Read chapters 3 to 5');

    // Check the stored values as well as the response values.
    assert.equal(records[0].description, null);
    assert.equal(records[1].description, 'Read chapters 3 to 5');
  });
});

test('assignment-create-tests-1 identifies invalid fields without changing existing records', async () => {
  await withApi(async ({ create, records, calls }) => {
    // Save valid work first so we can prove invalid requests leave it alone.
    const saved = await create(essay);
    assert.equal(saved.status, 201);

    const before = structuredClone(records);
    const createCount = calls.create.length;

    const invalidCases = [
      { field: 'title', value: '' },
      { field: 'description', value: 'D'.repeat(2001) },
      { field: 'deadline', value: 'not-a-date' },
      { field: 'estimatedMinutes', value: 0 },
      { field: 'priority', value: 'urgent' },
    ];

    for (const { field, value } of invalidCases) {
      const response = await create({ ...essay, [field]: value });

      assert.equal(response.status, 400, field);
      const body = await response.json();

      assert.equal(body.message, 'Invalid assignment');
      assert.ok(Array.isArray(body.issues));
      assert.ok(
        body.issues.some((issue) => issue.path[0] === field),
        `Expected a validation issue for ${field}`,
      );
    }

    assert.equal(calls.create.length, createCount);
    assert.deepEqual(records, before);
  });
});

test('assignment-create-tests-1 preserves separate assignments with the same title', async () => {
  await withApi(async ({ create, list, records }) => {
    // Matching titles are allowed; each assignment should get its own ID.
    const firstResponse = await create({ ...essay, estimatedMinutes: 60 });
    const secondResponse = await create({ ...essay, estimatedMinutes: 120 });

    assert.equal(firstResponse.status, 201);
    assert.equal(secondResponse.status, 201);

    const first = await firstResponse.json();
    const second = await secondResponse.json();

    assert.notEqual(first.id, second.id);
    assert.equal(first.title, second.title);

    const listResponse = await list();
    assert.equal(listResponse.status, 200);

    const assignments = await listResponse.json();

    assert.equal(assignments.length, 2);
    assert.equal(records.length, 2);

    // Look up by ID so this test doesn't depend on listing order.
    for (const created of [first, second]) {
      const retrieved = assignments.find((item) => item.id === created.id);

      assert.deepEqual(retrieved, created);
    }
  });
});
