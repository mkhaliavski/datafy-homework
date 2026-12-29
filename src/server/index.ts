import { parseArgs } from 'node:util';
import { createApp } from './createApp.ts';
import { PAGE_ORIGIN, PORT, VOLUMES_FILE } from './config.ts';
import { servePage } from './servePage.ts';
import type { Volume } from './models/volume.ts';
import { readVolumesFile } from './repositories/volumesFile.ts';
import { shiftDates } from './services/shiftDates.ts';

const { values: flags } = parseArgs({
  options: {
    // The file with the volumes.
    data: { type: 'string', default: VOLUMES_FILE },
    // The sample data has fixed dates, while the charts count back from the real time. This moves
    // the dates in memory so that the newest one is now; without it they stay as supplied.
    'shift-dates': { type: 'boolean', default: false },
    // Also serves the built page. Not used in development, where Vite serves it.
    'serve-page': { type: 'boolean', default: false },
  },
});

/** Null if the file cannot be used. The server still starts, so that the page can show its errors. */
function loadVolumes(): Volume[] | null {
  try {
    const supplied = readVolumesFile(flags.data);
    return flags['shift-dates'] ? shiftDates(supplied, new Date()) : supplied;
  } catch (error) {
    console.error(`Cannot use the volumes in ${flags.data}, so every API request will fail:`, error);
    return null;
  }
}

const api = createApp(loadVolumes(), { pageOrigin: PAGE_ORIGIN });
const app = flags['serve-page'] ? servePage(api) : api;

const server = app.listen(PORT, (error) => {
  if (error) throw error;
  const dates = flags['shift-dates'] ? 'dates moved to now' : 'dates as supplied';
  console.log(`Volume Review server: http://localhost:${PORT} (${dates})`);
});

process.on('SIGTERM', () => server.close());
