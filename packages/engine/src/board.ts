import type { Square } from './types';

const P = (i: number, name: string, price: number, group: string): Square => ({ i, name, kind: 'prop', price, group });
const ST = (i: number, name: string): Square => ({ i, name, kind: 'station', price: 200 });
const UT = (i: number, name: string): Square => ({ i, name, kind: 'utility', price: 150 });
const CD = (i: number, deck: 'owambe' | 'goslow'): Square => ({ i, name: deck === 'owambe' ? 'Owambe' : 'Go-Slow', kind: 'card', deck });
const TX = (i: number, name: string, amount: number): Square => ({ i, name, kind: 'tax', amount });

export const BOARD: Square[] = [
  { i: 0, name: 'GO', kind: 'go' },
  P(1, 'Mushin', 60, 'brown'), CD(2, 'owambe'), P(3, 'Oshodi', 60, 'brown'), TX(4, 'Income tax', 200),
  ST(5, 'BRT'), P(6, 'Ojota', 100, 'lblue'), CD(7, 'goslow'), P(8, 'Agege', 100, 'lblue'), P(9, 'Ikorodu', 120, 'lblue'),
  { i: 10, name: 'Jail (Alausa)', kind: 'jail' },
  P(11, 'Surulere', 140, 'pink'), UT(12, 'NEPA'), P(13, 'Yaba', 140, 'pink'), P(14, 'Ikeja', 160, 'pink'),
  ST(15, 'Danfo'), P(16, 'Maryland', 180, 'orange'), CD(17, 'owambe'), P(18, 'Gbagada', 180, 'orange'), P(19, 'Magodo', 200, 'orange'),
  { i: 20, name: 'Free Parking', kind: 'park' },
  P(21, 'Ajah', 220, 'red'), CD(22, 'goslow'), P(23, 'Sangotedo', 220, 'red'), P(24, 'Epe', 240, 'red'),
  ST(25, 'Ferry'), P(26, 'Apapa', 260, 'yellow'), P(27, 'Festac', 260, 'yellow'), UT(28, 'Water'), P(29, 'Amuwo', 280, 'yellow'),
  { i: 30, name: 'Go to Jail', kind: 'gotojail' },
  P(31, 'Lekki Phase 1', 300, 'green'), P(32, 'Victoria Island', 300, 'green'), CD(33, 'owambe'), P(34, 'Ikoyi', 320, 'green'),
  ST(35, 'Airport'), CD(36, 'goslow'), P(37, 'Banana Island', 350, 'blue'), TX(38, 'Luxury tax', 100), P(39, 'Eko Atlantic', 400, 'blue'),
];

export const GO_SALARY = 200;
/** Income tax is the payer's choice: this share of their cash, or the flat amount on the square. */
export const INCOME_TAX_INDEX = 4;
export const INCOME_TAX_PERCENT = 10;
export const incomeTaxShare = (cash: number): number => Math.floor((cash * INCOME_TAX_PERCENT) / 100);
export const JAIL_FEE = 50;
export const JAIL_INDEX = 10;
export const GOTOJAIL_INDEX = 30;

export function groupMembers(group: string): number[] {
  return BOARD.filter((s) => s.group === group).map((s) => s.i);
}

/** Cost to build one house (a hotel is the fifth level). */
export const HOUSE_COST: Record<string, number> = {
  brown: 50, lblue: 50, pink: 100, orange: 100, red: 150, yellow: 150, green: 200, blue: 200,
};
export const MAX_HOUSES = 5; // 5 = hotel
export const mortgageValue = (price: number): number => Math.floor(price / 2);
export const unmortgageCost = (price: number): number => Math.ceil(mortgageValue(price) * 1.1);
