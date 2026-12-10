import { BOARD, GO_SALARY, GOTOJAIL_INDEX, JAIL_FEE, JAIL_INDEX, groupMembers } from './board';
import { rollDie } from './rng';
import type { Action, GameState, Player } from './types';

export function createGame(names: string[], seed: number, startCash = 1500): GameState {
  if (names.length < 2 || names.length > 6) throw new Error('2 to 6 players');
  return {
    players: names.map((name, n) => ({ id: `p${n}`, name, cash: startCash, pos: 0, inJail: false, jailTurns: 0, bankrupt: false })),
    holdings: {},
    turn: 0, phase: 'roll', dice: [1, 1], doublesInRow: 0, lastRollDouble: false,
    rng: seed | 0, round: 1, log: [], winner: null,
  };
}

/** State is plain JSON, so a JSON clone is safe and works in every runtime (no DOM or Node typings needed). */
export const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

const cur = (s: GameState): Player => s.players[s.turn]!;

function ownedInGroup(s: GameState, owner: number, group: string): number {
  return groupMembers(group).filter((i) => s.holdings[i]?.owner === owner).length;
}

export function rentFor(s: GameState, square: number, diceTotal: number): number {
  const sq = BOARD[square]!;
  const h = s.holdings[square];
  if (!h || h.mortgaged) return 0;
  if (sq.kind === 'station') {
    const n = BOARD.filter((b) => b.kind === 'station' && s.holdings[b.i]?.owner === h.owner).length;
    return 25 * 2 ** (n - 1);
  }
  if (sq.kind === 'utility') {
    const n = BOARD.filter((b) => b.kind === 'utility' && s.holdings[b.i]?.owner === h.owner).length;
    return (n === 2 ? 10 : 4) * diceTotal;
  }
  // Placeholder rent curve: 8% of price, doubled on a full set. Replace with the real table from the deed screen.
  const base = Math.round((sq.price ?? 0) * 0.08);
  const full = sq.group ? ownedInGroup(s, h.owner, sq.group) === groupMembers(sq.group).length : false;
  return full ? base * 2 : base;
}

function checkWinner(s: GameState): void {
  const alive = s.players.map((p, i) => ({ p, i })).filter((x) => !x.p.bankrupt);
  if (alive.length === 1) { s.winner = alive[0]!.i; s.phase = 'over'; s.log.push(`${alive[0]!.p.name} wins`); }
}

/** Pay `amount` from player `from` to player `to` (or the bank when null). Bankrupts the payer if short. */
function pay(s: GameState, from: number, to: number | null, amount: number): void {
  const p = s.players[from]!;
  if (p.cash >= amount) {
    p.cash -= amount;
    if (to !== null) s.players[to]!.cash += amount;
    return;
  }
  // TODO: offer mortgage / sell houses before declaring bankruptcy (see Mortgage screen).
  if (to !== null) s.players[to]!.cash += p.cash;
  p.cash = 0; p.bankrupt = true;
  for (const [k, h] of Object.entries(s.holdings)) {
    if (h.owner !== from) continue;
    if (to !== null) s.holdings[Number(k)] = { ...h, owner: to };
    else delete s.holdings[Number(k)];
  }
  s.log.push(`${p.name} is bankrupt`);
  checkWinner(s);
}

function goToJail(s: GameState): void {
  const p = cur(s);
  p.pos = JAIL_INDEX; p.inJail = true; p.jailTurns = 0;
  s.lastRollDouble = false; s.doublesInRow = 0;
  s.log.push(`${p.name} goes to jail`);
}

function moveBy(s: GameState, steps: number): void {
  const p = cur(s);
  const to = (p.pos + steps) % 40;
  if (p.pos + steps >= 40) { p.cash += GO_SALARY; s.log.push(`${p.name} passes GO (+₦${GO_SALARY})`); }
  p.pos = to;
}

function land(s: GameState): void {
  const p = cur(s);
  const sq = BOARD[p.pos]!;
  s.phase = 'end';
  switch (sq.kind) {
    case 'gotojail': goToJail(s); break;
    case 'tax': s.log.push(`${p.name} pays ₦${sq.amount} ${sq.name}`); pay(s, s.turn, null, sq.amount!); break;
    case 'card': s.log.push(`${p.name} draws a ${sq.name} card (not implemented yet)`); break; // TODO: card decks
    case 'prop': case 'station': case 'utility': {
      const h = s.holdings[sq.i];
      if (!h) { s.phase = 'buy'; break; }
      if (h.owner !== s.turn) {
        const rent = rentFor(s, sq.i, s.dice[0] + s.dice[1]);
        if (rent > 0) { s.log.push(`${p.name} pays ₦${rent} rent to ${s.players[h.owner]!.name}`); pay(s, s.turn, h.owner, rent); }
      }
      break;
    }
    default: break; // go, jail (visiting), park
  }
  if (s.phase === 'end' && p.bankrupt) s.lastRollDouble = false;
}

function assertPhase(s: GameState, ...ok: GameState['phase'][]): void {
  if (!ok.includes(s.phase)) throw new Error(`Illegal action in phase ${s.phase}`);
}

/** Pure reducer. Throws on illegal actions; the server should catch and reject the intent. */
export function reduce(prev: GameState, action: Action): GameState {
  const s = clone(prev);
  const p = cur(s);
  switch (action.type) {
    case 'ROLL': {
      assertPhase(s, 'roll');
      const [d1, r1] = rollDie(s.rng); const [d2, r2] = rollDie(r1);
      s.rng = r2; s.dice = [d1, d2];
      const isDouble = d1 === d2;
      s.log.push(`${p.name} rolled ${d1} + ${d2}`);
      if (p.inJail) {
        if (isDouble) { p.inJail = false; p.jailTurns = 0; }
        else if (++p.jailTurns >= 3) { pay(s, s.turn, null, JAIL_FEE); p.inJail = false; p.jailTurns = 0; if (p.bankrupt) { s.phase = s.phase === 'over' ? 'over' : 'end'; return s; } }
        else { s.lastRollDouble = false; s.phase = 'end'; return s; }
        s.lastRollDouble = false; // leaving jail never grants another roll
        moveBy(s, d1 + d2); land(s); return s;
      }
      s.doublesInRow = isDouble ? s.doublesInRow + 1 : 0;
      if (s.doublesInRow >= 3) { s.log.push(`${p.name} rolled three doubles`); s.phase = 'end'; goToJail(s); return s; }
      s.lastRollDouble = isDouble;
      moveBy(s, d1 + d2); land(s);
      return s;
    }
    case 'BUY': {
      assertPhase(s, 'buy');
      const sq = BOARD[p.pos]!;
      if (p.cash < sq.price!) throw new Error('Not enough cash');
      p.cash -= sq.price!;
      s.holdings[sq.i] = { owner: s.turn, houses: 0, mortgaged: false };
      s.log.push(`${p.name} bought ${sq.name} for ₦${sq.price}`);
      s.phase = 'end';
      return s;
    }
    case 'DECLINE': {
      assertPhase(s, 'buy');
      s.log.push(`${p.name} declined ${BOARD[p.pos]!.name}`); // TODO: auction
      s.phase = 'end';
      return s;
    }
    case 'PAY_JAIL': {
      assertPhase(s, 'roll');
      if (!p.inJail) throw new Error('Not in jail');
      pay(s, s.turn, null, JAIL_FEE);
      if (!p.bankrupt) { p.inJail = false; p.jailTurns = 0; s.log.push(`${p.name} paid ₦${JAIL_FEE} to leave jail`); }
      return s;
    }
    case 'END_TURN': {
      assertPhase(s, 'end');
      if (s.lastRollDouble && !p.bankrupt && !p.inJail) { s.phase = 'roll'; s.lastRollDouble = false; return s; }
      s.doublesInRow = 0; s.lastRollDouble = false;
      let next = s.turn;
      do { next = (next + 1) % s.players.length; if (next === 0) s.round++; } while (s.players[next]!.bankrupt);
      s.turn = next; s.phase = 'roll';
      return s;
    }
  }
}
