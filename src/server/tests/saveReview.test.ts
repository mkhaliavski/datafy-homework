import type { Express } from 'express';
import request from 'supertest';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createApp } from '../createApp.ts';
import { TEST_NOW, testVolumes } from './testVolumes.ts';

const ORDERS = 'vol-0a1b2c3d4e5f60718';
const REVIEWED = 'vol-02d8f5b3a1e7c6940';

let app: Express;

beforeEach(() => {
  // Only the date: Supertest needs real timers.
  vi.useFakeTimers({ toFake: ['Date'], now: TEST_NOW });
  app = createApp(testVolumes(TEST_NOW));
});

afterEach(() => {
  vi.useRealTimers();
});

const save = (id: string, body?: object) => request(app).post(`/api/volumes/${id}/review`).send(body);

async function getBody(path: string) {
  const { body } = await request(app).get(path).expect(200);
  return body;
}

test('The server saves a Review and nothing else', async () => {
  const detailsBefore = await getBody(`/api/volumes/${ORDERS}`);
  const tableBefore = await getBody('/api/volumes');

  const { body } = await save(ORDERS, { reviewNote: '  Checked \n ' }).expect(201);

  const review = {
    reviewed: true,
    reviewNote: 'Checked',
    reviewedBy: 'Automation',
    reviewedAt: '2026-02-11T12:00:00.000Z',
  };
  expect(body).toEqual({ ...detailsBefore, review });
  expect(await getBody(`/api/volumes/${ORDERS}`)).toEqual(body);
  expect(await getBody('/api/volumes')).toEqual({
    rows: tableBefore.rows.map((row: { id: string }) =>
      row.id === ORDERS ? { ...row, reviewed: true } : row,
    ),
    totals: { all: 12, Supported: 4, 'Pending Setup': 3, Unsupported: 5 },
  });
  expect(await getBody('/api/stats/needs-review')).toEqual({ count: 9 });
  expect(await getBody('/api/stats/total-volumes')).toEqual({ count: 12 });
});

test('The server rejects invalid notes', async () => {
  const malformed = request(app)
    .post(`/api/volumes/${ORDERS}/review`)
    .set('Content-Type', 'application/json')
    .send('{"reviewNote": "Chec');
  for (const { answer, code } of [
    { answer: save(ORDERS), code: 'invalid_type' },
    { answer: save(ORDERS, {}), code: 'invalid_type' },
    { answer: save(ORDERS, { reviewNote: 5 }), code: 'invalid_type' },
    { answer: save(ORDERS, { reviewNote: '   ' }), code: 'too_small' },
    { answer: save(ORDERS, { reviewNote: '👍'.repeat(501) }), code: 'too_big' },
    { answer: malformed, code: 'invalid_type' },
  ]) {
    const { status, body } = await answer;
    expect(status).toBe(400);
    expect(body).toMatchObject({ error: { code } });
  }
  expect(await getBody(`/api/volumes/${ORDERS}`)).toMatchObject({ review: { reviewed: false } });

  await save(ORDERS, { reviewNote: ` ${'👍'.repeat(500)} ` }).expect(201);
});

test('The server rejects unknown volumes and repeat Reviews', async () => {
  const before = await getBody(`/api/volumes/${REVIEWED}`);
  for (const { id, status, code } of [
    { id: 'vol-unknown', status: 404, code: 'volume_not_found' },
    { id: REVIEWED, status: 409, code: 'already_reviewed' },
  ]) {
    // The blank note would be a 400: the volume is checked first.
    for (const reviewNote of ['Again', ' ']) {
      const response = await save(id, { reviewNote });
      expect(response.status).toBe(status);
      expect(response.body).toMatchObject({ error: { code, path: [] } });
    }
  }
  expect(await getBody(`/api/volumes/${REVIEWED}`)).toEqual(before);
});
