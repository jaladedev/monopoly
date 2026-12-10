# TODO

## Done
- [x] Core game screens match the design: buy (street, station, utility), rent, auction, jail, income tax, go-slow, trade, My properties, title deed, build, raise cash, event cards, bankruptcy, game over
- [x] Income tax choice (10% of cash or ₦200) in the engine and bots
- [x] "Go-slow on Third Mainland" card: pay ₦50 or miss a move
- [x] 60 second trade timer and 12 second auction timer (browser)

## Rules and engine
- [ ] Real rent table (placeholder curve in `rentTable`); the design's deed figures do not match the board prices
- [ ] Forced jail fee when broke
- [ ] Bot stalemate: rich bots with no colour set can play forever (11 of 120 four-bot games at 6,000 moves; 5 of 120 before the new rules). Seeds are left out of two tests because of this

## Screens still to build
- [ ] Rules, settings, pause, game log, tutorial, resume, bot difficulty, language, accessibility, splash
- [ ] Card deck, Free Parking (no jackpot) and tablet layouts
- [ ] Host, join, lobby, online rooms, chat, reconnect and profile screens

## Room server
- [ ] One bot move per alarm so the UI can animate
- [ ] Trade expiry and auction timers on the server (alarm)
- [ ] Signed seat tokens instead of a bare seat number
