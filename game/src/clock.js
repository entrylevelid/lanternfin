// The day's clock: minutes after midnight, the period of day they fall in, and how they read.

import { DAY_END_MIN, DAY_START_MIN } from './config.js';

export const PERIODS = [
  { id: 'dawn', name: 'Dawn', from: 5 * 60, to: 8 * 60 },
  { id: 'day', name: 'Day', from: 8 * 60, to: 17 * 60 },
  { id: 'dusk', name: 'Dusk', from: 17 * 60, to: 20 * 60 },
  { id: 'night', name: 'Night', from: 20 * 60, to: 29 * 60 },
];

/** The period ('dawn' | 'day' | 'dusk' | 'night') a time of day falls in. */
export function periodAt(minutes) {
  const m = ((minutes % 1440) + 1440) % 1440;
  if (m < DAY_START_MIN) return PERIODS[3];
  for (const period of PERIODS) if (m >= period.from && m < period.to) return period;
  return PERIODS[3];
}

/** "07:05" */
export function formatClock(minutes) {
  const m = Math.floor(minutes) % 1440;
  const hours = Math.floor(m / 60);
  const mins = m % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/** Share of the fishing day already gone, 0..1. */
export function dayProgress(minutes) {
  return Math.min(1, Math.max(0, (minutes - DAY_START_MIN) / (DAY_END_MIN - DAY_START_MIN)));
}

export function isDayOver(minutes) {
  return minutes >= DAY_END_MIN;
}
