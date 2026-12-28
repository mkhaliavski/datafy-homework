import request from 'supertest';
import { expect, test } from 'vitest';
import { createApp } from '../createApp.ts';
import { TEST_NOW, testVolumes } from './testVolumes.ts';

const volumes = testVolumes(TEST_NOW);
const app = createApp(volumes);

test('The server filters, counts and keeps the order', async () => {
  const viewCounts = { all: 12, Supported: 4, 'Pending Setup': 3, Unsupported: 5 };

  const all = await request(app).get('/api/volumes').expect(200);
  expect(all.body).toMatchObject({ accountTotal: 12, filteredTotal: 12, viewCounts });
  expect(all.body.rows.map((row: { id: string }) => row.id)).toEqual(volumes.map(({ id }) => id));

  for (const [eligibility, count] of [
    ['Supported', 4],
    ['Pending Setup', 3],
    ['Unsupported', 5],
  ] as const) {
    const { body } = await request(app).get('/api/volumes').query({ eligibility }).expect(200);
    const expected = volumes.filter((volume) => volume.eligibility === eligibility);
    expect(body).toMatchObject({ accountTotal: 12, filteredTotal: count, viewCounts });
    expect(body.rows).toHaveLength(count);
    expect(body.rows.map((row: { id: string }) => row.id)).toEqual(expected.map(({ id }) => id));
  }
});

test('A row carries only what the table shows', async () => {
  const { body } = await request(app).get('/api/volumes').expect(200);

  expect(body.rows).toHaveLength(12);
  for (const row of body.rows) {
    expect(Object.keys(row).sort()).toEqual([
      'autoscaleStatus',
      'currentSizeGiB',
      'eligibility',
      'id',
      'instanceId',
      'name',
      'reviewed',
      'utilizationPct',
    ]);
  }
  // The only reviewed volumes, so the flag is not simply always false.
  expect(body.rows.filter((row: { reviewed: boolean }) => row.reviewed)).toHaveLength(2);
});

test.each(['Broken', ''])('The server rejects an unknown eligibility: "%s"', async (eligibility) => {
  const response = await request(app).get('/api/volumes').query({ eligibility });

  expect(response.status).toBe(400);
  expect(response.body).toMatchObject({ error: { code: 'invalid_value', path: ['eligibility'] } });
});
