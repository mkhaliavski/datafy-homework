import request from 'supertest';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createApp } from '../createApp.ts';
import { TEST_NOW, testVolumes } from './testVolumes.ts';

const app = createApp(testVolumes(TEST_NOW));

beforeEach(() => {
  // Only the date: Supertest needs real timers.
  vi.useFakeTimers({ toFake: ['Date'], now: TEST_NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

test('The server returns a volume without its samples', async () => {
  const { body } = await request(app).get('/api/volumes/vol-05a9c1d7e3b48f260').expect(200);

  const name =
    'Finance Reconciliation Batch Staging Volume with Extended Retention and Multi-Region Replication Window';
  // toEqual also fails on any other field, such as utilizationHistory.
  expect(body).toEqual({
    id: 'vol-05a9c1d7e3b48f260',
    name,
    region: 'us-east-1',
    eligibility: 'Pending Setup',
    autoscaleStatus: 'No AutoScaler',
    instanceId: 'i-0c9257d051b096063',
    cluster: 'fin-eks',
    nodeGroup: 'fin-ng-batch',
    volumeType: 'io2',
    currentSizeGiB: 800,
    originalSizeGiB: 800,
    usedGiB: 328,
    utilizationPct: 41,
    iops: 6400,
    throughputMiBps: 500,
    lastAttached: '2026-02-11T09:20:00.000Z',
    state: 'in-use',
    tags: [
      { key: 'Name', value: name },
      { key: 'Team', value: 'finance-platform' },
      { key: 'Env', value: 'production' },
    ],
    eligibilityNotes: [
      { title: 'Setup incomplete', detail: 'IAM permissions for this account are still pending' },
      { title: 'Provisioned IOPS', detail: '6,400 IOPS provisioned, well above peak usage' },
    ],
    review: {
      reviewed: true,
      reviewNote:
        'Confirmed with the finance platform team; they will finish the IAM setup after quarter close.',
      reviewedBy: 'Automation',
      reviewedAt: '2026-02-11T11:20:00.000Z',
    },
  });
});

test('The server returns only the samples in the range', async () => {
  for (const { range, count, first } of [
    { range: '3h', count: 7, first: '2026-02-11T09:00:00.000Z' },
    { range: '24h', count: 48, first: '2026-02-10T12:30:00.000Z' },
  ]) {
    const { body } = await request(app)
      .get('/api/volumes/vol-0a1b2c3d4e5f60718/utilization')
      .query({ range })
      .expect(200);
    const times: string[] = body.samples.map(({ at }: { at: string }) => at);
    expect(times).toHaveLength(count);
    expect(times[0]).toBe(first);
    expect(times).toEqual(times.toSorted());
    expect(body.samples.at(-1)).toEqual({
      at: '2026-02-11T12:00:00.000Z',
      utilizationPct: 12,
      usedGiB: 120,
    });
  }

  const { body } = await request(app)
    .get('/api/volumes/vol-0c47e8b15a2d9f630/utilization?range=24h')
    .expect(200);
  expect(body).toEqual({ samples: [] });
});

test('The server rejects unknown volumes and ranges', async () => {
  // The last has no range either: the volume is checked first.
  for (const path of ['', '/utilization?range=3h', '/utilization']) {
    const response = await request(app).get(`/api/volumes/vol-unknown${path}`);
    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ error: { code: 'volume_not_found', path: [] } });
  }
  for (const query of ['', '?range=7d']) {
    const response = await request(app).get(
      `/api/volumes/vol-0a1b2c3d4e5f60718/utilization${query}`,
    );
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: 'invalid_value', path: ['range'] } });
  }
});
