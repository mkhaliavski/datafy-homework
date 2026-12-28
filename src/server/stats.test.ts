import request from 'supertest';
import { expect, test } from 'vitest';
import type { Volume } from '../shared/models/volume.ts';
import { createApp } from './createApp.ts';
import { TEST_NOW, testVolumes } from './testVolumes.ts';

async function requestCounts(volumes: readonly Volume[]) {
  const app = createApp(volumes);
  const total = await request(app).get('/api/stats/total-volumes').expect(200);
  const needsReview = await request(app).get('/api/stats/needs-review').expect(200);
  return { total: total.body, needsReview: needsReview.body };
}

test('The server counts the volumes and those that need review', async () => {
  expect(await requestCounts(testVolumes(TEST_NOW))).toEqual({
    total: { count: 12 },
    needsReview: { count: 10 },
  });
  expect(await requestCounts([])).toEqual({ total: { count: 0 }, needsReview: { count: 0 } });
});
