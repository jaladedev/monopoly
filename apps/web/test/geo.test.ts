import { describe, expect, it } from 'vitest';
import { BOARD } from '@lagos/engine';
import { cellOf, sideOf } from '@/lib/geo';

describe('board geometry', () => {
  it('puts all 40 squares on distinct cells of the outer ring', () => {
    const cells = BOARD.map((s) => cellOf(s.i));
    expect(new Set(cells.map((c) => `${c.x},${c.y}`)).size).toBe(40);
    for (const { x, y } of cells) expect(x === 0 || x === 10 || y === 0 || y === 10).toBe(true);
  });

  it('keeps consecutive squares adjacent, going clockwise from bottom-right GO', () => {
    expect(cellOf(0)).toEqual({ x: 10, y: 10 });
    expect(cellOf(10)).toEqual({ x: 0, y: 10 });
    expect(cellOf(20)).toEqual({ x: 0, y: 0 });
    expect(cellOf(30)).toEqual({ x: 10, y: 0 });
    for (let i = 0; i < 40; i++) {
      const a = cellOf(i); const b = cellOf((i + 1) % 40);
      expect(Math.abs(a.x - b.x) + Math.abs(a.y - b.y)).toBe(1);
    }
  });

  it('names the side each square is on', () => {
    expect([sideOf(3), sideOf(13), sideOf(23), sideOf(33)]).toEqual(['bottom', 'left', 'top', 'right']);
  });
});
