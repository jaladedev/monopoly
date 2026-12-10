import { freshAuth, supabase } from './auth';
import { NAME_MAX, loadName, loadProfile, replaceProfile, saveName } from './profile';
import type { Profile } from './profile';

/** What the `profiles` table holds for a player (see docs/supabase.sql). */
export interface CloudProfile { name: string; color: string; games: number; wins: number; since: string | null }

export type Plan = { push: true } | { push: false; pull: true } | { push: false; pull: false };

/**
 * Which side wins when a player signs in on a phone that already has a record:
 * the record with more games is kept (totals are never added together, so a game is never counted twice).
 * The name and colour come from the cloud only on a phone that has no name yet (a new phone).
 */
export function plan(local: Pick<Profile, 'games'>, remote: Pick<CloudProfile, 'games'> | null): Plan {
  if (!remote) return { push: true };
  if (remote.games > local.games) return { push: false, pull: true };
  return remote.games === local.games ? { push: false, pull: false } : { push: true };
}

async function rest(path: string, init: RequestInit, token: string): Promise<Response | null> {
  const c = supabase();
  if (!c) return null;
  try {
    return await fetch(`${c.url}/rest/v1/${path}`, { ...init, headers: { 'content-type': 'application/json', apikey: c.key, authorization: `Bearer ${token}`, ...(init.headers ?? {}) } });
  } catch { return null; }
}

export async function pushProfile(): Promise<boolean> {
  const a = await freshAuth();
  if (!a) return false;
  const p = loadProfile();
  const row = { id: a.userId, name: loadName().trim().slice(0, NAME_MAX), color: p.color, games: p.games, wins: p.wins, since: p.since === null ? null : new Date(p.since).toISOString(), updated_at: new Date().toISOString() };
  const res = await rest('profiles?on_conflict=id', { method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(row) }, a.accessToken);
  return !!res?.ok;
}

/** Bring this phone and the cloud into line (see `plan`). Best effort: the game never waits on it or fails because of it. */
export async function syncProfile(): Promise<'pushed' | 'pulled' | 'same' | 'offline'> {
  const a = await freshAuth();
  if (!a) return 'offline';
  const res = await rest(`profiles?select=name,color,games,wins,since&id=eq.${encodeURIComponent(a.userId)}`, { method: 'GET' }, a.accessToken);
  if (!res?.ok) return 'offline';
  const rows = (await res.json().catch(() => null)) as CloudProfile[] | null;
  const remote = Array.isArray(rows) && rows[0] ? rows[0] : null;
  const local = loadProfile();
  const p = plan(local, remote);
  if (p.push) return (await pushProfile()) ? 'pushed' : 'offline';
  if (!p.pull || !remote) return 'same';
  const since = remote.since ? Date.parse(remote.since) : NaN;
  replaceProfile({ ...local, color: loadName().trim() ? local.color : remote.color, games: remote.games, wins: Math.min(remote.wins, remote.games), since: Number.isFinite(since) ? (local.since === null ? since : Math.min(local.since, since)) : local.since });
  if (!loadName().trim() && remote.name) saveName(remote.name);
  return 'pulled';
}

/** After something on the profile changed: send it up if the player is signed in. Never throws. */
export function pushSoon(): void { void pushProfile().catch(() => undefined); }
