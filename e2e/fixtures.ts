import { once } from 'node:events';
import { test as base } from '@playwright/test';
import { createApp } from '../src/server/createApp.ts';
import { servePage } from '../src/server/servePage.ts';
import { testVolumes } from '../src/server/tests/testVolumes.ts';
import type { Volume } from '../src/server/models/volume.ts';

/**
 * Starts a server of its own for every test, so no test sees another's data. Use
 * `test.use({ volumes: [] })` to start one with other data, and `test.use({ isDataUsable: false })` for
 * one whose data file could not be used.
 */
export const test = base.extend<{ volumes: Volume[]; isDataUsable: boolean }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright requires a destructured argument
  volumes: async ({}, use) => use(testVolumes(new Date())),
  isDataUsable: true,
  baseURL: async ({ volumes, isDataUsable }, use) => {
    const server = servePage(createApp(isDataUsable ? volumes : null)).listen(0);
    await once(server, 'listening');
    const address = server.address();
    if (address === null || typeof address === 'string') throw new Error('The server has no port');
    await use(`http://localhost:${address.port}`);
    server.closeAllConnections();
    server.close();
  },
});

export { expect } from '@playwright/test';
