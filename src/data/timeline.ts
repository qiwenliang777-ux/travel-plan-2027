import type { Spot } from '../types';

const TIME_RE = /^(\d{1,2}):(\d{2})(?:\s*-\s*\d{1,2}:\d{2})?$/;

export function startMinutes(time?: string): number {
  if (!time) return Number.POSITIVE_INFINITY;
  const match = TIME_RE.exec(time.trim());
  if (!match) return Number.POSITIVE_INFINITY;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return Number.POSITIVE_INFINITY;
  return hour * 60 + minute;
}

export function sortSpotsByTime(spots: Spot[]): Spot[] {
  return spots
    .map((spot, index) => ({ spot, index }))
    .sort((a, b) => {
      const sa = startMinutes(a.spot.time);
      const sb = startMinutes(b.spot.time);
      if (sa !== sb) return sa - sb;
      return a.index - b.index;
    })
    .map((entry) => entry.spot);
}