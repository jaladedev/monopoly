/** Board geometry: square index -> cell on the 11 x 11 grid. GO is bottom-right, play runs clockwise. */
export const CELL = 40;
export const GRID = 11;
export const SIZE = CELL * GRID;

export type Side = 'bottom' | 'left' | 'top' | 'right';

export function cellOf(i: number): { x: number; y: number } {
  if (i <= 10) return { x: 10 - i, y: 10 };
  if (i <= 20) return { x: 0, y: 20 - i };
  if (i <= 30) return { x: i - 20, y: 0 };
  return { x: 10, y: i - 30 };
}

export const isCorner = (i: number): boolean => i % 10 === 0;

export function sideOf(i: number): Side {
  if (i < 10) return 'bottom';
  if (i < 20) return 'left';
  if (i < 30) return 'top';
  return 'right';
}

export const GROUP_COLOR: Record<string, string> = {
  brown: '#8B5A2B', lblue: '#7EC8E3', pink: '#D4468B', orange: '#F28C28',
  red: '#D9342B', yellow: '#F2C230', green: '#1E9E57', blue: '#2D4F9E',
};

/** Token colours offered on the setup screen. */
export const TOKEN_COLORS = ['#0B6B3A', '#D4468B', '#F28C28', '#7EC8E3', '#2D4F9E', '#D9342B'];

export const naira = (n: number): string => `₦${n.toLocaleString('en-NG')}`;
