import request from 'supertest';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createApp } from '../createApp.ts';
import { TEST_NOW, testVolumes } from './testVolumes.ts';

const sampleVolumes = testVolumes(TEST_NOW);

beforeEach(() => {
  // Only the date: Supertest needs real timers.
  vi.useFakeTimers({ toFake: ['Date'], now: TEST_NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

test('The server averages and adds up only the volumes that have a sample', async () => {
  const [first] = sampleVolumes;
  if (!first) throw new Error('The sample data is empty');
  const at10 = '2026-02-11T10:00:00.000Z';
  const at11 = '2026-02-11T11:00:00.000Z';
  const app = createApp([
    {
      ...first,
      id: 'A',
      utilizationHistory: [
        { at: at10, utilizationPct: 20, usedGiB: 100 },
        { at: at11, utilizationPct: 30, usedGiB: 150 },
      ],
    },
    { ...first, id: 'B', utilizationHistory: [{ at: at11, utilizationPct: 50, usedGiB: 50 }] },
    { ...first, id: 'C', utilizationHistory: [] },
  ]);

  const { body } = await request(app).get('/api/fleet/utilization?range=3h').expect(200);

  expect(body).toEqual({
    points: [
      { at: at10, utilizationPct: 20, usedGiB: 100 },
      { at: at11, utilizationPct: 40, usedGiB: 200 },
    ],
    coveredVolumes: 2,
    totalVolumes: 3,
  });
});

test('The server returns only the selected range', async () => {
  const app = createApp(sampleVolumes);

  for (const { range, count, first } of [
    { range: '3h', count: 7, first: '2026-02-11T09:00:00.000Z' },
    { range: '24h', count: 48, first: '2026-02-10T12:30:00.000Z' },
  ]) {
    const { body } = await request(app).get('/api/fleet/utilization').query({ range }).expect(200);
    expect(body).toMatchObject({ coveredVolumes: 9, totalVolumes: 12 });
    expect(body.points).toHaveLength(count);
    expect(body.points[0].at).toBe(first);
    expect(body.points.at(-1)).toEqual({
      at: '2026-02-11T12:00:00.000Z',
      utilizationPct: 36.1,
      usedGiB: 2510.8,
    });
  }
});

test('The server rejects a missing or unknown range', async () => {
  const app = createApp(sampleVolumes);

  for (const query of ['', '?range=7d']) {
    const response = await request(app).get(`/api/fleet/utilization${query}`);
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: 'invalid_value', path: ['range'] } });
  }
});
