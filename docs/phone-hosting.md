# Hosting a game from a phone (no laptop)

Status: the room logic is ready to run on a phone. The Android app around it is not built.

## What exists

- `RoomCore` (`packages/engine/src/room.ts`) is the whole room: lobby, game, chat, clocks, bots, seat holds, the public list. It does not use Cloudflare. It talks to the world through `RoomIO`: a storage object (with one alarm), the list of open sockets, and the public room list.
- The Cloudflare Durable Object (`apps/rooms/src/index.ts`) is a thin wrapper around it.
- `apps/rooms/node-host/host.ts` is a second wrapper for plain Node: memory storage, timers for alarms, the `ws` package for sockets, `GET /rooms`, and the `ALLOWED_ORIGINS` rule. `npm run host -w @lagos/rooms` builds it to `apps/rooms/dist/host.cjs` and runs it. Every `e2e:*` script passes against both wrappers.

So a third wrapper is all a phone needs.

## What the Android app still needs

None of this has been built or tried; this environment has no Android SDK or device.

1. **A socket server on the phone.** The WebView cannot listen for connections. Two ways:
   - Run `dist/host.cjs` inside the app with [nodejs-mobile](https://github.com/nodejs-mobile/nodejs-mobile) (a Capacitor plugin exists). Least new code: the Node host runs as it is. Adds roughly 20 to 30 MB to the app.
   - Write a small native Capacitor plugin (Kotlin, with a library such as Java-WebSocket) that accepts sockets and passes each message to `RoomCore` running in the WebView, and sends its replies back. Smaller app, more native code, and a bridge to test.
2. **The web app served from the phone.** Guests open `http://<phone address>:<port>` in their browser, so the phone must serve the web build too. Today it cannot: `app/room/[code]/page.tsx` is rendered on the server (it reads `params` and `searchParams`), so `next build` with `output: 'export'` fails. The room screen needs to read the code from the address in the browser (for example `/room#ABC234` or `/room?code=ABC234`), after which the whole app exports to plain files that either server option above can hand out. The same change helps staging, because Vercel serves it faster as static files.
3. **The phone's own address.** A host phone needs its Wi-Fi or hotspot IP for the QR code. The web app cannot read it, so the plugin has to report it (`lib/lan.ts` already knows what a private address looks like). Android hotspots are usually `192.168.43.1`.
4. **Staying alive.** Android stops background apps. The app needs a foreground service with a notification while it hosts, or the room dies when the host's screen turns off. Rooms live in memory, so closing the app ends the game; the seat-hold and rejoin logic only covers guests.
5. **Play-test** on real phones, on a hotspot with no internet, with a guest joining by QR code.

## Things to know

- Plain `ws://` and `http://` to a private address work from an `https` page only if the page itself is served over `http`, so guests must use the `http://` address, not a Vercel one. The Join screen should say so.
- `scripts/host.mjs` (`npm run host`) still runs `wrangler dev` for laptop hosting. It could use the Node host instead, which removes the Cloudflare dependency and the workerd download; not changed yet because it has been tested as it is.
