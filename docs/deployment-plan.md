# Lagos Tycoon: deployment plan (v2)

Updated for the 58-screen design project and for current Cloudflare and Supabase pricing (checked December 2026).

## What changed since v1

- The design now includes sign-in, offline mode, hotspot join, host migration, resume, five languages, accessibility and data-saver options, bot difficulty, idle-player handling and a game log. The plan below maps each to a technical piece.
- Costs are researched, and launching on free tiers is possible. Durable Objects work on the Workers Free plan; my v1 assumption that they were paid-only was wrong.
- One design conflict is flagged: host migration cannot work in hotspot mode as drawn (see "Hotspot mode").

## The decision that shapes everything

The app promises pass and play, hotspot hosting with no internet, and online rooms. A browser tab cannot be a server on a phone, so hotspot hosting cannot be a plain website. Build one engine and ship it three ways, in this order:

1. Pass and play, fully offline, easiest.
2. Online rooms, the growth path.
3. Hotspot hosting, hardest, native Android only, ship last.

## Architecture

| Layer | Choice | Why |
|---|---|---|
| Game engine | Shared TypeScript package: a deterministic reducer `(state, action) => state` | Runs on the server, offline on the client, and for bots. One source of truth for rent, auctions, bankruptcy, event cards. |
| Client | Next.js PWA, wrapped with Capacitor for Android | Most players are on Android and low-end devices. PWA for instant install; the wrapper for the Play Store and native networking. |
| Realtime rooms | Cloudflare Workers, one Durable Object per room, WebSockets with hibernation | One room is one object, which fits turn-based play. The server is authoritative, so clients can't cheat on dice or cash. |
| Accounts, profiles, stats | Supabase (auth, Postgres) | Sign-in, stats, game history, purchases. |
| Payments | Paystack, NGN pricing | Cosmetics only. Never sell cash or dice advantages. |
| Assets | Cloudflare R2 plus CDN | Cheap, fast, keeps the app small. |

Server rules: the server rolls dice, shuffles decks and validates every action. Clients only send intents ("buy", "bid 200", "end turn").

## Screens mapped to features

| Screens | What it needs |
|---|---|
| Splash, Home, Setup, BotSetup | Local game creation; three bot strategies (Cautious, Balanced, Aggressive) implemented in the engine as different decision policies. |
| Signin, Profile, Standings | Supabase auth with guest mode (anonymous sign-in, upgrade later). Phone sign-in means SMS OTP costs and delivery problems in Nigeria; offer email as the cheap default and test phone OTP delivery before committing. |
| Lobby, Join, RoomError, RoomFull, Online | Six-character room codes with collision checks; a room directory (a Supabase table written when rooms open and close) for "browse online rooms". |
| Resume, Leave, Reconnect, Idle | Durable Object storage persists room state; seats are held for 5 minutes, then a bot takes over; idle timers use Durable Object alarms (not `setInterval`, which keeps rooms awake and costs money). |
| Host | In online mode, "host" is only a role. If the host leaves, reassign it; no server migration needed. |
| Offline, Hotspot | Offline-first PWA: the app shell, engine and bots work with no connection. Hotspot is native-only (see below). |
| Log, Standings | Store each game as an action list. It gives you the in-game log, exact replays for bug reports, and the final stats written to Supabase when the game ends. |
| Language | Strings in resource files from day one (English, Pidgin, Yorùbá, Igbo, Hausa). Translate rules text properly; do not machine-translate card text. |
| Access | Larger text, colour-blind-safe groups, reduced motion, screen-reader hints, haptics. Data saver should lower update frequency and turn off animations, which also lowers cost. |
| Cards, PowerCut, GoSlow, Station, Utility, Tax, Parking | All rules live in the engine as data tables, so adding a card never needs a client release. |
| Settings, Rules | Host-only rule toggles locked at game start and stored in the room. |

## Hotspot mode

The Host screen says hosting moves to another player if the host leaves. That works online but not on a hotspot: there, the host's phone is the server and the network, so if it leaves, the game ends.

Choose one:
- **Recommended for v1:** in hotspot mode, if the host leaves, the game pauses and is saved on every phone; anyone can resume it later. Change the Host screen to say so for hotspot rooms.
- **Later:** replicate the state to every phone and elect a new host. It is doable because the engine is deterministic, but it is a real project.

Ship hotspot last. Test it on the actual phones your players use, because hotspot behaviour varies a lot between devices.

## Costs (checked December 2026, USD)

**Cloudflare**
- Workers Free plan: Durable Objects work (SQLite-backed only). Limits: 100,000 Durable Object requests a day and 13,000 GB-s of duration a day. Past a limit, operations fail until the reset at 00:00 UTC (1am Lagos).
- The front Worker on the free plan: 100,000 requests a day, 10 ms CPU per request. A WebSocket upgrade counts as one request; messages after it don't.
- Workers Paid: $5 a month minimum. Durable Objects include 1 million requests and 400,000 GB-s a month, then $0.15 per million requests and $12.50 per million GB-s. Incoming WebSocket messages are billed at 20:1; outgoing are free. Duration is billed as 128 MB.

**Supabase**
- Free: 50,000 monthly active users, 500 MB database, 5 GB egress; projects pause after a week of inactivity.
- Pro: $25 a month with 100,000 monthly active users, 8 GB database, 250 GB egress. Overage: $0.00325 per user, $0.125 per GB of database, $0.09 per GB of egress.
- Supabase Realtime is not needed; Cloudflare does realtime. (For reference, its free tier allows 200 connections and 100 messages a second.)

**Estimate** (my assumptions: a 4-player game has about 1,000 incoming messages, about 54 billed requests, and each player plays about 12 games a month):

| Monthly players | Cloudflare (rooms hibernate) | Cloudflare (rooms never sleep) | Supabase |
|---|---|---|---|
| 1,000 | $0 free, or $5 paid | about $25 | $0 free or $25 |
| 10,000 | $0 free, or about $5 paid | about $253 | $25 |
| 100,000 | about $7 paid | about $2,530 | $25 |

**Free launch path.** Cloudflare Free plus a free Supabase project costs $0 and supports roughly 10,000 to 18,000 monthly players before the daily room limits bite. Move Supabase to Pro ($25) before public launch so accounts never pause, and move Cloudflare to Paid when you approach 1,000 games a day or want no daily cut-off.

**Design for hibernation:** use the WebSocket Hibernation API, alarms for timers, and no outbound connections from rooms. Keep the front Worker to routing only; do token checks inside the room, not in the free 10 ms Worker. Host the website on Cloudflare Pages or Vercel so it doesn't use the Worker quota.

Not included: R2 and CDN, Sentry, domain, SMS for phone sign-in, Paystack fees, tax. Costs are in dollars while revenue is in naira.

## Environments and CI

- dev: local `wrangler dev` plus Supabase local.
- staging: its own Worker and a free Supabase project, with Paystack test keys. Every merge to main deploys here.
- prod: tagged releases only.
- GitHub Actions: typecheck, engine tests, deploy the Worker with `wrangler`, deploy the web app, build the Android bundle on tag.

## Phases

**Phase 1: playable offline (about 3 weeks)**
- Engine with tests for rent, mortgages, auctions, bankruptcy, jail, event cards and transport and utility rules.
- Splash, Home, Setup, Board, Roll, Buy, Rent, Game over, Offline, Resume, Settings, Language, Access.
- Bots with the three difficulty levels.
- Ship as a PWA to friends.

**Phase 2: online rooms (about 4 weeks)**
- Durable Object rooms, codes, reconnect, 5-minute seat hold, bot takeover, idle timers, chat, trade.
- Sign-in with guest mode, profiles, stats, game log and standings.
- Room directory, RoomFull and RoomError handling.
- Android build via Capacitor to a Play Store closed test.

**Phase 3: hotspot hosting (about 3 weeks, optional)**
- Local server on the host phone through a Capacitor plugin; join by code or QR.
- Pause-and-save behaviour when the host leaves (see above).

**Phase 4: monetisation and growth**
- Paystack cosmetics, leaderboards, seasonal Lagos boards, more languages.

## Built for Nigerian networks

- Send actions and small diffs, not full state; compress messages.
- Reconnect resumes mid-turn without losing the seat.
- Test on a cheap 2 GB Android phone and throttled 3G.
- Cache the app shell so offline and reconnecting states look planned, not broken.
- Data saver and honest data-usage display in settings.

## Monitoring

- Sentry for client and Worker errors.
- Cloudflare analytics for room counts, request totals and latency; alert at 70% of the free daily limits.
- Every game is stored as an action list, so any bug can be replayed exactly through the engine.

## Launch checklist

- Engine tests for edge cases (rent on mortgaged land, bankruptcy to a creditor, three doubles, the Power Cut card).
- Load test with hundreds of simulated rooms.
- Measure one real four-player game on staging against the cost assumptions above.
- Play Store listing, privacy policy, data-deletion path.
- Paystack live keys and webhook signature checks.
- Test phone sign-in delivery on the main Nigerian networks.
- Domain, SSL, status page.

## Risks

| Risk | Mitigation |
|---|---|
| Hotspot hosting unreliable across phones | Ship last and optional; the other two modes don't depend on it. |
| Host leaves a hotspot game | Pause and save; don't promise live host migration. |
| Daily free limits hit at peak time | Alerts at 70%; move to Workers Paid ($5) when needed. |
| Rooms that never sleep make Cloudflare costs jump | Hibernation API, alarms, no outbound connections; test on staging. |
| Phone OTP cost and unreliable delivery | Email by default, guest mode, phone later. |
| Cheating | Server-authoritative engine from day one. |
| Board-game lookalike | Keep the Lagos theme, names and art original; avoid Monopoly trademarks and layout copying. |
| Costs billed in dollars | Price cosmetics with margin and review the naira rate monthly. |

## Open questions

1. Android only at launch, or iOS too?
2. Free with cosmetics, or a paid app?
3. Is hotspot mode needed for launch, or can it follow?
4. Do you want phone sign-in at launch, or email and guest first?
