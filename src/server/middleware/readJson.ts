import express, { type RequestHandler } from 'express';

const parseJson = express.json();

/**
 * Reads a JSON body. One that cannot be read counts as missing, so that the controller decides the
 * answer: it may have to report a problem with the volume first.
 */
export const readJson: RequestHandler = (request, response, next) => {
  parseJson(request, response, (error?: unknown) => {
    if (error) request.body = undefined;
    next();
  });
};
