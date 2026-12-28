import { resolve } from 'node:path';

const projectRoot = resolve(import.meta.dirname, '../..');

export const PORT = Number(process.env.PORT ?? 3001);

/** The page's origin, when it is not the API's own. Only this origin may then read the API. */
export const PAGE_ORIGIN = process.env.PAGE_ORIGIN
  ? new URL(process.env.PAGE_ORIGIN).origin
  : undefined;

/** Another file can be chosen to demonstrate states such as an empty account. */
export const VOLUMES_FILE = resolve(projectRoot, process.env.VOLUMES_FILE ?? 'data/volumes.json');

/** The built page, created by `npm run build`. */
export const PAGE_DIRECTORY = resolve(projectRoot, 'dist');
