import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createGame, reduce } from '@lagos/engine';
import { Board } from '@/components/Board';
import { Controls } from '@/components/Controls';
import { Manage } from '@/components/Manage';
import { TradeBuilder } from '@/components/TradeBuilder';

const COLORS = ['#0B6B3A', '#D4468B'];
const noop = () => {};

describe('screens render from real engine state', () => {
  it('draws 40 tiles, every token and the dice slot', () => {
    const s = createGame(['Tunde', 'Amaka'], 3);
    const html = renderToStaticMarkup(<Board state={s} colors={COLORS} active={0}><span>dice</span></Board>);
    expect((html.match(/<title>/g) ?? []).length).toBe(40);
    expect(html).toContain('Tunde is on GO');
    expect(html).toContain('dice');
  });

  it('offers Roll dice at the start of a turn', () => {
    const s = createGame(['Tunde', 'Amaka'], 3);
    expect(renderToStaticMarkup(<Controls state={s} seat={0} send={noop} managing={false} toggleManage={noop} onTrade={noop} />)).toContain('Roll dice');
  });

  it('offers Buy and Auction after landing on an unowned square', () => {
    let s = createGame(['Tunde', 'Amaka'], 3);
    for (let n = 0; n < 40 && s.phase !== 'buy'; n++) {
      s = reduce(s, { type: 'ROLL' });
      if (s.phase === 'end') s = reduce(s, { type: 'END_TURN' });
      else if (s.phase === 'debt' || s.phase === 'auction' || s.phase === 'trade') break;
    }
    expect(s.phase).toBe('buy');
    const html = renderToStaticMarkup(<Controls state={s} seat={s.turn} send={noop} managing={false} toggleManage={noop} onTrade={noop} />);
    expect(html).toContain('Buy ₦');
    expect(html).toContain('Auction');
  });

  it('lists owned squares in Manage', () => {
    let s = createGame(['Tunde', 'Amaka'], 3);
    for (let n = 0; n < 40 && s.phase !== 'buy'; n++) { s = reduce(s, { type: 'ROLL' }); if (s.phase === 'end') s = reduce(s, { type: 'END_TURN' }); }
    const seat = s.turn; s = reduce(s, { type: 'BUY' });
    const html = renderToStaticMarkup(<Manage state={s} seat={seat} send={noop} onClose={noop} />);
    expect(html).toContain('Mortgage');
  });

  it('renders the trade builder with both sides', () => {
    const s = createGame(['Tunde', 'Amaka'], 3);
    const html = renderToStaticMarkup(<TradeBuilder state={s} seat={0} colors={COLORS} send={noop} onClose={noop} />);
    expect(html).toContain('Trade with Amaka');
    expect(html).toContain('You give');
    expect(html).toContain('You get');
  });

  it('asks the invited player to accept or reject an offer', () => {
    let s = createGame(['Tunde', 'Amaka'], 3);
    s.holdings[1] = { owner: 0, houses: 0, mortgaged: false };
    s = reduce(s, { type: 'PROPOSE_TRADE', to: 1, give: { cash: 0, squares: [1], jailCards: 0 }, get: { cash: 100, squares: [], jailCards: 0 } });
    const html = renderToStaticMarkup(<Controls state={s} seat={1} send={noop} managing={false} toggleManage={noop} onTrade={noop} />);
    expect(html).toContain('Tunde offers a trade');
    expect(html).toContain('Mushin');
    expect(html).toContain('Accept');
    expect(html).toContain('Reject');
  });
});
