export type DeckName = 'owambe' | 'goslow';

export type Effect =
  | { k: 'collect'; n: number }                 // from the bank
  | { k: 'pay'; n: number }                     // to the bank (or the jackpot)
  | { k: 'collectEach'; n: number }             // from every other player (they pay what they can)
  | { k: 'moveTo'; sq: number }                 // forward to a square, collecting GO if passed
  | { k: 'back'; n: number }                    // backwards, no GO
  | { k: 'jail' }
  | { k: 'keep' }                               // Get out of jail free, kept until used
  | { k: 'repairs'; house: number; hotel: number }
  | { k: 'stuck'; fee: number };                // pay the fee or miss the next move

export interface Card { id: string; deck: DeckName; title: string; text: string; effect: Effect }

const O = (n: number, title: string, text: string, effect: Effect): Card => ({ id: `owambe:${n}`, deck: 'owambe', title, text, effect });
const G = (n: number, title: string, text: string, effect: Effect): Card => ({ id: `goslow:${n}`, deck: 'goslow', title, text, effect });

export const CARDS: Card[] = [
  G(1, 'Third Mainland jam', 'Traffic won\u2019t move. Go back 3 spaces.', { k: 'back', n: 3 }),
  G(2, 'Fuel queue', 'You queued all night. Pay \u20a650.', { k: 'pay', n: 50 }),
  G(3, 'Power cut', 'NEPA has taken light. Pay \u20a610 diesel per house and \u20a625 per hotel.', { k: 'repairs', house: 10, hotel: 25 }),
  G(4, 'Take the BRT', 'Ride to BRT. Collect GO if you pass it.', { k: 'moveTo', sq: 5 }),
  G(5, 'Danfo to Yaba', 'Conductor shouts \u201cYaba, Yaba!\u201d Advance to Yaba.', { k: 'moveTo', sq: 13 }),
  G(6, 'Lekki toll gate', 'Pay \u20a620 at the toll.', { k: 'pay', n: 20 }),
  G(7, 'Alausa checkpoint', 'Go straight to jail. Do not pass GO.', { k: 'jail' }),
  G(8, 'Get out of jail free', 'Keep this card until you need it, or trade it.', { k: 'keep' }),
  G(9, 'Back to the start', 'Advance to GO and collect \u20a6200.', { k: 'moveTo', sq: 0 }),
  G(10, 'Go-slow on Third Mainland', 'Stuck in traffic. Skip your next move, or pay \u20a650 to take a bike.', { k: 'stuck', fee: 50 }),
  O(1, 'Owambe invite', 'Every player gives you \u20a650 for the party.', { k: 'collectEach', n: 50 }),
  O(2, 'Bank error', 'Bank error in your favour. Collect \u20a6100.', { k: 'collect', n: 100 }),
  O(3, 'School fees', 'Pay \u20a650 in school fees.', { k: 'pay', n: 50 }),
  O(4, 'Aso ebi bill', 'Your tailor wants \u20a640.', { k: 'pay', n: 40 }),
  O(5, 'Tax refund', 'Collect \u20a620.', { k: 'collect', n: 20 }),
  O(6, 'Get out of jail free', 'Keep this card until you need it, or trade it.', { k: 'keep' }),
  O(7, 'Doctor\u2019s fee', 'Pay \u20a650.', { k: 'pay', n: 50 }),
  O(8, 'Birthday', 'Every player gives you \u20a610.', { k: 'collectEach', n: 10 }),
];

export const CARD_BY_ID: Record<string, Card> = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const deckIds = (deck: DeckName): string[] => CARDS.filter((c) => c.deck === deck).map((c) => c.id);
