import { expect, test } from 'vitest';
import { isoDate, monthCells } from './foundation/calendar.ts';

test('calendar overflow cells retain unique tracking keys across the four-digit year limit', () => {
  for (const month of ['0000-01', '9999-12']) {
    const cells = monthCells(month, 1);
    expect(new Set(cells.map(cell => cell.date)).size).toBe(42);
    const overflow = cells.filter(cell => !cell.current && !isoDate(cell.date));
    expect(overflow.length).toBeGreaterThan(1);
    for (const cell of overflow) expect(cell.date).toMatch(/^[+-]\d{6}-\d{2}-\d{2}$/);
  }
});
