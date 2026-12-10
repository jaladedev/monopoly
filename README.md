# Lagos Tycoon

Monopoly-style, Lagos-themed board game. See `docs/deployment-plan.md` for architecture, costs and phases.

## Layout

- `packages/engine`: pure TypeScript game rules (deterministic reducer). Runs on the server, offline in the app, and for bots.
- `apps/rooms`: Cloudflare Worker + Durable Object (one per room, WebSocket hibernation).
- `apps/web`: Next.js app. Pass and play with bots works offline in the browser (state saved in `localStorage`). Screens built so far: Home, Setup, Board, Roll. Host, Join and Online are shown as coming soon.

## Run

    npm install
    npm test            # engine tests
    npm run typecheck
    npm run dev:rooms   # wrangler dev
    npm run dev:web     # Next.js on http://localhost:3000
    npm run build:web

## Engine status

Done: roll and move, GO salary, buy, auctions, mortgages, houses and hotels (even building), rent with houses, stations, utilities, tax, jail (pay, roll doubles, Get out of jail free), three doubles, debt phase and bankruptcy, Owambe and Go-Slow decks (shuffled per game, reshuffle when empty), trades (cash, properties and Get out of jail free cards; the invited player accepts or rejects, the proposer can cancel), optional Free Parking jackpot (`createGame(names, seed, { jackpot: true })`), winner.

Bots: `botAction(state, seat, level)` and `playBots(state, { seat: level })` with the three levels from the Bot difficulty screen (`cautious`, `balanced`, `aggressive`). They buy, bid, build, mortgage, use jail cards, answer trades, and offer cash for set-completing squares once per round. Bot-only games always finish in the tests.

TODO: bot pacing in the room server (one move per alarm so the UI can animate), real rent table (placeholder curve is in `rentFor`), forced jail fee when broke, trade expiry timer in the room server (alarm, then `CANCEL_TRADE`).

Card text lives in `packages/engine/src/cards.ts`; add or change cards there, no rule code needed for the existing effect types.
`canAct(state, seat, action)` says whether a seat may send an action right now (trades involve two seats). The room server rejects anything else.

## Web app

`apps/web` imports `@lagos/engine` directly (`transpilePackages`), so the browser runs the same reducer and bots as the server.

- `lib/geo.ts`: square index to board cell, colours, money format.
- `lib/session.ts`: the saved game (`seats` + engine `state`).
- `lib/bot-step.ts`: one bot move with the same safety fallback as `playBots`.
- `components/Game.tsx`: the Board screen. Runs bots one move every 850 ms, hands the phone between humans, saves after every move.
- `components/Board.tsx`, `Dice.tsx`, `Controls.tsx`, `Manage.tsx`: the board, dice, per-phase buttons and the properties sheet.

Trades: a human picks a player, ticks squares, jail cards and cash on both sides, and sends the offer. Bots answer after a short pause, the proposer can cancel, and a human invitee gets Accept and Reject. `components/TradeBuilder.tsx`, `lib/trade.ts`.

Event cards: when a human draws a card, pays tax, passes GO, goes to jail or wins the Free Parking jackpot, a card of its own appears (`lib/events.ts` reads the engine's new log lines, `components/EventCard.tsx` shows it). Bots' events stay in the message line. In jail the roll screen shows "Held at Alausa" with the turn count.

Not built yet: the 60 second trade timer, settings. `detectEvent` depends on the wording of the engine's log lines, so change them together (tests in `test/events.test.ts` will catch a mismatch).
