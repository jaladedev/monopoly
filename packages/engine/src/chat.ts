/**
 * Table talk: players can only send one of these replies, by index, so there is nothing to moderate
 * and every message is a few bytes. Change the list at the end only: old messages refer to it by position.
 */
export const QUICK_CHATS = ['😂', '👏', '😤', 'Your turn!', 'Trade?', 'Good game'] as const;

/** How many messages a room keeps for people who join or rejoin mid-game. */
export const CHAT_KEEP = 30;
/** The shortest gap between two messages from one player. */
export const CHAT_GAP_MS = 1000;

/** `from` is the member id of the sender, `q` the index into QUICK_CHATS. */
export interface ChatMsg { from: number; name: string; q: number; at: number }

export const isQuickChat = (q: unknown): q is number => Number.isInteger(q) && (q as number) >= 0 && (q as number) < QUICK_CHATS.length;
