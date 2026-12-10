'use client';

import { useState } from 'react';
import { BOARD, HOUSE_COST, MAX_HOUSES, groupMembers, mortgageValue, rentTable, unmortgageCost } from '@lagos/engine';
import type { Action, GameState } from '@lagos/engine';
import { Alert, Dot, Line, Screen } from './ui';
import { naira } from '@/lib/geo';
import { GROUP_NAME, hasFullSet, holdingSummary, levelText, netWorth, squareColor } from '@/lib/property';
import { ownedBy, tradePartners } from '@/lib/trade';

interface Props { state: GameState; seat: number; send: (a: Action) => void; toast: string | null }

/** "Own all 3 pink streets to build" for the set the player is closest to completing. */
function setHint(state: GameState, seat: number): string | null {
  const groups = [...new Set(ownedBy(state, seat).map((i) => BOARD[i]!.group).filter((g): g is string => !!g))];
  const missing = groups
    .map((g) => ({ g, size: groupMembers(g).length, short: groupMembers(g).filter((i) => state.holdings[i]?.owner !== seat).length }))
    .filter((x) => x.short > 0)
    .sort((a, b) => a.short - b.short)[0];
  if (!missing || groups.some((g) => hasFullSet(state, seat, g))) return null;
  return `Own all ${missing.size} ${GROUP_NAME[missing.g]} streets to build. You are ${missing.short} short.`;
}

function PortfolioList({ state, seat, send, onDeed, onBuild, selected }: {
  state: GameState; seat: number; send: (a: Action) => void;
  onDeed: (square: number) => void; onBuild: (group: string) => void; selected?: number | null;
}) {
  const mine = ownedBy(state, seat);
  return (
    <div className="card">
      {mine.length === 0 && <p>You don’t own anything yet. Buy a square when you land on one.</p>}
      {mine.map((i) => {
        const sq = BOARD[i]!; const h = state.holdings[i]!;
        return (
          <div className="row" key={i}>
            <Dot color={squareColor(sq)} />
            <button className="name" aria-pressed={selected === undefined ? undefined : selected === i} onClick={() => onDeed(i)} aria-label={`${sq.name} title deed`}>
              <b>{sq.name}</b><small className="sub">{holdingSummary(state, i)}</small>
            </button>
            {h.mortgaged ? (
              <button className="btn small ghost" disabled={state.players[seat]!.cash < unmortgageCost(sq.price!)} onClick={() => send({ type: 'UNMORTGAGE', square: i })} aria-label={`Unmortgage ${sq.name}, ${naira(unmortgageCost(sq.price!))}`}>Unmortgage</button>
            ) : sq.kind === 'prop' && (
              <button className="btn small ghost" disabled={!hasFullSet(state, seat, sq.group!)} onClick={() => onBuild(sq.group!)} aria-label={`Build on ${sq.name}`}>Build</button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function PortfolioScreen({ state, seat, send, toast, onDeed, onBuild, onTrade, onBack }: Props & {
  onDeed: (square: number) => void; onBuild: (group: string) => void; onTrade: () => void; onBack: () => void;
}) {
  const mine = ownedBy(state, seat);
  const hint = setHint(state, seat);
  const canTrade = state.phase !== 'debt' && tradePartners(state, seat).length > 0;
  return (
    <Screen tone="light" label="My properties">
      <h1>My properties</h1>
      <p>{mine.length} {mine.length === 1 ? 'property' : 'properties'} · Net worth {naira(netWorth(state, seat))}</p>
      <PortfolioList state={state} seat={seat} send={send} onDeed={onDeed} onBuild={onBuild} />
      {hint && <div className="card note">{hint}</div>}
      <Alert text={toast} />
      <button className="btn orange spacer" disabled={!canTrade} onClick={onTrade}>Trade</button>
      <button className="btn ghost" onClick={onBack}>Back to board</button>
    </Screen>
  );
}

/** Tablet: the list on the left, the selected deed or the build controls on the right. */
export function PortfolioSplit({ state, seat, send, toast, initial, onTrade, onBack }: Props & {
  initial: { square: number | null; group: string | null }; onTrade: () => void; onBack: () => void;
}) {
  const mine = ownedBy(state, seat);
  const [sel, setSel] = useState<number | null>(initial.square);
  const [group, setGroup] = useState<string | null>(initial.group);
  const square = sel !== null && mine.includes(sel) ? sel : (mine[0] ?? null);
  const hint = setHint(state, seat);
  const canTrade = state.phase !== 'debt' && tradePartners(state, seat).length > 0;
  const showDeed = (i: number) => { setGroup(null); setSel(i); };
  return (
    <Screen tone="dark" wide label="My properties">
      <div className="cols">
        <section className="pane">
          <h1>My properties</h1>
          <p>{mine.length} {mine.length === 1 ? 'property' : 'properties'} · Net worth {naira(netWorth(state, seat))}</p>
          <PortfolioList state={state} seat={seat} send={send} selected={group ? null : square} onDeed={showDeed} onBuild={(g) => setGroup(g)} />
          {hint && <div className="card note">{hint}</div>}
        </section>
        <section className="pane">
          {group
            ? <><BuildPane state={state} seat={seat} send={send} toast={toast} group={group} /><button className="btn ghost" onClick={() => setGroup(null)}>Done</button></>
            : square !== null && state.holdings[square]
              ? <DeedPane state={state} seat={seat} send={send} toast={toast} square={square} onBuild={(g) => setGroup(g)} />
              : <p>Pick a property to see its deed.</p>}
        </section>
      </div>
      <div className="btns spacer">
        <button className="btn ghost" onClick={onBack}>Back to board</button>
        <button className="btn orange" disabled={!canTrade} onClick={onTrade}>Trade</button>
      </div>
    </Screen>
  );
}

function DeedPane({ state, seat, send, toast, square, onBuild }: Props & { square: number; onBuild: (group: string) => void }) {
  const sq = BOARD[square]!; const h = state.holdings[square]!;
  const owner = state.players[h.owner]!;
  const rents = sq.kind === 'prop' ? rentTable(square) : [];
  const mine = h.owner === seat;
  return (
    <>
      <div className="card deed">
        <div className="band" style={{ background: squareColor(sq) }}><small>TITLE DEED</small>{sq.name}</div>
        <div className="body">
          {sq.kind === 'prop' && (
            <>
              {rents.map((r, n) => <Line key={n} label={n === 0 ? 'Rent' : n === MAX_HOUSES ? 'With hotel' : `With ${n} house${n > 1 ? 's' : ''}`}>{naira(r)}</Line>)}
              <Line label="House cost">{naira(HOUSE_COST[sq.group!]!)}</Line>
            </>
          )}
          {sq.kind === 'station' && [25, 50, 100, 200].map((r, n) => <Line key={r} label={`${n + 1} station${n ? 's' : ''}`}>{naira(r)}</Line>)}
          {sq.kind === 'utility' && <><Line label="One utility">4 × dice</Line><Line label="Both utilities">10 × dice</Line></>}
          <Line label="Mortgage value">{naira(mortgageValue(sq.price!))}</Line>
        </div>
      </div>
      <p>Owner: {owner.name}.{h.mortgaged ? ' Mortgaged, so it earns no rent.' : sq.kind === 'prop' ? (state.rules.buildEvenly === false ? '' : ' Build evenly across the colour set.') : ''}</p>
      <Alert text={toast} />
      <div className="btns spacer">
        {mine && (h.mortgaged
          ? <button className="btn ghost" disabled={owner.cash < unmortgageCost(sq.price!)} onClick={() => send({ type: 'UNMORTGAGE', square })}>Unmortgage {naira(unmortgageCost(sq.price!))}</button>
          : <button className="btn ghost" disabled={h.houses > 0} onClick={() => send({ type: 'MORTGAGE', square })}>Mortgage</button>)}
        {mine && sq.kind === 'prop' && <button className="btn orange" disabled={h.mortgaged || !hasFullSet(state, seat, sq.group!)} onClick={() => onBuild(sq.group!)}>Build house</button>}
      </div>
    </>
  );
}

export function DeedScreen({ onBack, ...rest }: Props & { square: number; onBuild: (group: string) => void; onBack: () => void }) {
  return (
    <Screen tone="light" label={`${BOARD[rest.square]!.name} title deed`}>
      <DeedPane {...rest} />
      <button className="btn ghost" onClick={onBack}>Back</button>
    </Screen>
  );
}

function BuildPane({ state, seat, send, toast, group }: Props & { group: string }) {
  const members = groupMembers(group);
  const levels = members.map((i) => state.holdings[i]?.houses ?? 0);
  const low = Math.min(...levels); const high = Math.max(...levels);
  const [picked, setPicked] = useState<number | null>(null);
  const even = state.rules.buildEvenly !== false;
  // Even building: only the lowest streets can take a house, only the highest can give one up.
  // With the rule off, any street below a hotel can take one and any street with houses can give one up.
  const canTake = (n: number) => (even ? levels[n] === low : levels[n]! < MAX_HOUSES);
  const pickedN = picked === null ? -1 : members.indexOf(picked);
  const takeN = pickedN >= 0 && canTake(pickedN) ? pickedN : members.findIndex((_, n) => canTake(n));
  const target = members[takeN >= 0 ? takeN : 0]!;
  const sellFrom = !even && pickedN >= 0 && levels[pickedN]! > 0 ? members[pickedN]! : members[levels.lastIndexOf(high)]!;
  const cost = HOUSE_COST[group]!; const cash = state.players[seat]!.cash;
  const full = even ? low >= MAX_HOUSES : takeN < 0;
  const blocked = members.some((i) => state.holdings[i]?.mortgaged);
  const canBuild = ['roll', 'end'].includes(state.phase) && !full && !blocked && cash >= cost;
  return (
    <>
      <h1>Build on {GROUP_NAME[group]}</h1>
      <p>{even ? 'Build evenly across the set. ' : ''}Max 4 houses, then a hotel.</p>
      <div className="card">
        {members.map((i, n) => (
          <div className="row" key={i}>
            <Dot color={squareColor(BOARD[i]!)} />
            <button className="name" aria-pressed={target === i} disabled={!canTake(n)} onClick={() => setPicked(i)}>
              <b>{BOARD[i]!.name}</b><small className="sub">{levelText(levels[n]!)} · {naira(cost)} each</small>
            </button>
            <span className="level">{levels[n] === MAX_HOUSES ? 'H' : levels[n]}</span>
          </div>
        ))}
      </div>
      <div className="card">
        <Line label="Cost">{full ? '—' : naira(cost)}</Line>
        <Line label="Cash after">{full || cash < cost ? naira(cash) : naira(cash - cost)}</Line>
      </div>
      {blocked && <div className="card note">Unmortgage every street in the set before building.</div>}
      <Alert text={toast} />
      <button className="btn orange spacer" disabled={!canBuild} onClick={() => { setPicked(null); send({ type: 'BUILD', square: target }); }}>
        {full ? 'Hotels on every street' : `Build on ${BOARD[target]!.name}`}
      </button>
      {high > 0 && <button className="btn ghost" onClick={() => send({ type: 'SELL_HOUSE', square: sellFrom })}>Sell a house on {BOARD[sellFrom]!.name} (+{naira(Math.floor(cost / 2))})</button>}
    </>
  );
}

export function BuildScreen({ onBack, ...rest }: Props & { group: string; onBack: () => void }) {
  return (
    <Screen tone="light" label={`Build on ${GROUP_NAME[rest.group]}`}>
      <BuildPane {...rest} />
      <button className="btn ghost" onClick={onBack}>Done</button>
    </Screen>
  );
}
