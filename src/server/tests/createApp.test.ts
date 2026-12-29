import request from 'supertest';
import { describe, expect, test } from 'vitest';
import { createApp } from '../createApp.ts';
import { readVolumesFile } from '../repositories/volumesFile.ts';
import { TEST_NOW, testVolumes } from './testVolumes.ts';

describe('createApp', () => {
  test.each(['/api/nothing-here', '/fleet'])('%s is a 404 in the shared error format', async (path) => {
    const response = await request(createApp(testVolumes(TEST_NOW))).get(path);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'endpoint_not_found', path: [], message: 'No such endpoint' },
    });
  });

  test('no other site may read the API by default', async () => {
    const response = await request(createApp([])).get('/api').set('Origin', 'https://a.example');

    expect(response.headers).not.toHaveProperty('access-control-allow-origin');
  });

  test('only the configured page origin may read the API, and may send JSON to it', async () => {
    const app = createApp([], { pageOrigin: 'https://page.example' });
    const fromOther = await request(app).get('/api').set('Origin', 'https://other.example');
    const preflight = await request(app)
      .options('/api/volumes')
      .set('Origin', 'https://page.example')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');

    expect(fromOther.headers['access-control-allow-origin']).toBe('https://page.example');
    expect(preflight.status).toBe(204);
    expect(preflight.headers['access-control-allow-origin']).toBe('https://page.example');
    expect(preflight.headers['access-control-allow-headers']).toBe('content-type');
  });

  test.each(['/api/volumes', '/api/stats/total-volumes'])('%s fails without usable data', async (path) => {
    const response = await request(createApp(null)).get(path);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: { code: 'volumes_unavailable', path: [], message: 'No usable volume data' },
    });
  });
});

test('the files for the empty and the error state are what they should be', () => {
  expect(readVolumesFile('data/empty.json')).toEqual([]);
  expect(() => readVolumesFile('data/malformed.json')).toThrow('currentSizeGiB');
});
