import type { Action, GameState } from './types';
import type { GameOptions } from './engine';
import type { LobbyErrorCode, PublicLobby } from './lobby';

/** Messages a browser sends to a room. */
export type ClientMsg =
  | { t: 'hello'; name: string; color?: string; token?: string; create?: boolean }
  | { t: 'ready'; ready: boolean }
  | { t: 'start'; options?: Pick<GameOptions, 'startCash' | 'jackpot' | 'auctionOnDecline' | 'buildEvenly'> }
  | { t: 'act'; action: Action };

/** Who sits where once the game has started: index in this list is the engine seat. */
export interface RoomSeat { id: number; name: string; color: string; connected: boolean }

/** Messages a room sends to browsers. */
export type ServerMsg =
  | { t: 'welcome'; id: number; token: string }
  | { t: 'lobby'; lobby: PublicLobby }
  | { t: 'state'; state: GameState; seats: RoomSeat[] }
  | { t: 'host'; id: number; name: string }
  | { t: 'error'; code: LobbyErrorCode | 'bad_request' | 'not_your_turn' | 'no_game' | 'not_found'; message: string };
