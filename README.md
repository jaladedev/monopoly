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

Done: roll and move, GO salary, buy, rent (placeholder curve), stations, utilities, tax, jail, three doubles, bankruptcy to creditor, winner.
TODO: auctions, mortgages and houses, Owambe and Go-Slow card decks, Free Parking jackpot, trades, bots.
