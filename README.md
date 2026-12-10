# Lagos Tycoon

Monopoly-style, Lagos-themed board game. See `docs/deployment-plan.md` for architecture, costs and phases.

## Layout

- `packages/engine`: pure TypeScript game rules (deterministic reducer). Runs on the server, offline in the app, and for bots.
- `apps/rooms`: Cloudflare Worker + Durable Object (one per room, WebSocket hibernation).
- `apps/web`: not created yet (Next.js PWA; start in phase 1 from the design canvas).

## Run

    npm install
    npm test            # engine tests
    npm run typecheck
    npm run dev:rooms   # wrangler dev

## Engine status

Done: roll and move, GO salary, buy, auctions, mortgages, houses and hotels (even building), rent with houses, stations, utilities, tax, jail (pay, roll doubles, Get out of jail free), three doubles, debt phase and bankruptcy, Owambe and Go-Slow decks (shuffled per game, reshuffle when empty), trades (cash, properties and Get out of jail free cards; the invited player accepts or rejects, the proposer can cancel), optional Free Parking jackpot (`createGame(names, seed, { jackpot: true })`), winner.

Bots: `botAction(state, seat, level)` and `playBots(state, { seat: level })` with the three levels from the Bot difficulty screen (`cautious`, `balanced`, `aggressive`). They buy, bid, build, mortgage, use jail cards, answer trades, and offer cash for set-completing squares once per round. Bot-only games always finish in the tests.

TODO: bot pacing in the room server (one move per alarm so the UI can animate), real rent table (placeholder curve is in `rentFor`), forced jail fee when broke, trade expiry timer in the room server (alarm, then `CANCEL_TRADE`).

Card text lives in `packages/engine/src/cards.ts`; add or change cards there, no rule code needed for the existing effect types.
`canAct(state, seat, action)` says whether a seat may send an action right now (trades involve two seats). The room server rejects anything else.
