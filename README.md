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

Done: roll and move, GO salary, buy, auctions (decline triggers a round of bids), mortgages, houses and hotels (even building), rent with houses, stations, utilities, tax, jail, three doubles, debt phase (raise cash by mortgaging or selling houses, or declare bankruptcy), bankruptcy to a creditor, winner.

TODO: Owambe and Go-Slow card decks, Free Parking jackpot, trades, bots, real rent table (placeholder curve is in `rentFor`), forced jail fee when broke.

`actingPlayer(state)` says whose input the game is waiting for. The room server rejects actions from any other seat.
