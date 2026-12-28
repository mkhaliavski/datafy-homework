import { expect, test } from 'vitest';
import { formatDate, formatNumber, formatPercent, formatTime } from './format';

test('dates are UTC with a three-letter month', () => {
  expect(formatDate(new Date('2026-02-11T23:59:00Z'))).toBe('11 Feb 2026');
  expect(formatDate(new Date('2026-09-01T00:00:00Z'))).toBe('1 Sep 2026');
  expect(formatTime(new Date('2026-02-11T09:30:00Z'))).toBe('09:30');
});

test('numbers have separators and at most one decimal', () => {
  expect(formatNumber(2048)).toBe('2,048');
  expect(formatNumber(2510.84)).toBe('2,510.8');
  expect(formatPercent(36)).toBe('36%');
  expect(formatPercent(36.14)).toBe('36.1%');
});
