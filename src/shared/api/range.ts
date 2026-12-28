import { z } from 'zod';

/** The time ranges a chart can show. Each counts back from the time of the request. */
export const rangeSchema = z.enum(['3h', '24h']);
export type Range = z.infer<typeof rangeSchema>;

export const DEFAULT_RANGE: Range = '3h';
