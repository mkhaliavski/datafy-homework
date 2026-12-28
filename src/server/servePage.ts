import express, { type Express } from 'express';
import { PAGE_DIRECTORY } from './config.ts';
import { unexpectedFault } from './middleware/errors.ts';

const NOT_API = /^(?!\/api(\/|$))/;

/**
 * Puts the built page in front of the API, on the same address. For `npm start` and the browser
 * tests; in development Vite serves the page and the API runs alone.
 */
export function servePage(api: Express): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.static(PAGE_DIRECTORY));
  // The page does its own routing, so every address outside the API gets the page.
  app.get(NOT_API, (_request, response) => {
    response.sendFile('index.html', { root: PAGE_DIRECTORY });
  });
  app.use(api);
  app.use(unexpectedFault);
  return app;
}
