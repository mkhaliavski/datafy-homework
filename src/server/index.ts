import { parseArgs } from 'node:util';
import { createApp } from './createApp.ts';
import { PAGE_ORIGIN, PORT, VOLUMES_FILE } from './config.ts';
import { servePage } from './servePage.ts';
import { shiftDates } from './services/shiftDates.ts';
import { readVolumesFile } from './repositories/volumesFile.ts';

const { values: flags } = parseArgs({
  options: {
    // The sample data has fixed dates, while the charts count back from the real time. This moves
    // the dates in memory so that the newest one is now; without it they stay as supplied.
    'shift-dates': { type: 'boolean', default: false },
    // Also serves the built page. Not used in development, where Vite serves it.
    'serve-page': { type: 'boolean', default: false },
  },
});

const supplied = readVolumesFile(VOLUMES_FILE);
const volumes = flags['shift-dates'] ? shiftDates(supplied, new Date()) : supplied;

const api = createApp(volumes, { pageOrigin: PAGE_ORIGIN });
const app = flags['serve-page'] ? servePage(api) : api;

const server = app.listen(PORT, (error) => {
  if (error) throw error;
  const dates = flags['shift-dates'] ? 'dates moved to now' : 'dates as supplied';
  console.log(`Volume Review server: http://localhost:${PORT} (${dates})`);
});

process.on('SIGTERM', () => server.close());
