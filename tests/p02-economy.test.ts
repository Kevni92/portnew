import { describe, expect, it } from 'vitest';
import { goodIds, historyDays, shipCapacityLots, startCashCents } from '../src/data/economy';
import { historicalPorts } from '../src/data/ports';
import { RealTimeClock } from '../src/runtime/clock';
import { dailyDemandUnits, lotPriceCents, maximumTrade, quoteTrade, soldCostCents,
  totalPriceCents, unitsPerLot } from '../src/sim/market';
import { playerId, shipId } from '../src/sim/model';
import type { GameState, TradeRequest } from '../src/sim/model';
import { advance, connectionsFrom, createGame, dispatch, snapshot } from '../src/sim/simulation';
import { readLots } from '../src/ui/game-format';

const request: TradeRequest = { type: 'buy', portId: 'amsterdam', shipId, goodId: 'textiles', lots: 10 };
const buy = { ...request, limitCents: 100_000 };

describe('P02 start and market prices', () => {
  it('initializes all 72 ports and twelve goods with documented population, seed and cargo', () => {
    const state = createGame(42);
    expect(Object.keys(state.markets)).toHaveLength(72);
    for (const { id } of historicalPorts) {
      const port = state.markets[id]!;
      expect(Object.keys(port.goods)).toEqual(goodIds);
      expect(port.cashCents).toBe(port.population * 1000);
      for (const good of Object.values(port.goods)) expect(good.stockLots).toBeGreaterThan(0);
    }
    expect(state.markets.amsterdam!.goods.textiles).toMatchObject({ targetLots: 90, stockLots: 180 });
    expect(state.markets.london!.goods.textiles).toMatchObject({ targetLots: 90, stockLots: 40 });
    expect(state.markets.amsterdam!.goods.sugar.supplyUnits).toBe(0);
    expect(state.markets.gdansk!.goods.wine.stockLots).toBe(Math.floor(0.45 * state.markets.gdansk!.goods.wine.targetLots));
    expect(state.ship).toMatchObject({ name: 'Fortuna', crew: 12, capacityLots: 400, location: { portId: 'amsterdam' } });
    expect(state.player.cashCents).toBe(300_000);
    expect(state.clock).toEqual({ speed: 0, hour: 0 });
    expect(state.rngState).toBe(42);
    expect(state).toEqual(createGame(42));
  });

  it('reproduces S01 cent for cent, including ledger and frozen fixture balances', () => {
    const state = createGame();
    const source = state.markets.amsterdam!;
    const destination = state.markets.london!;
    Object.assign(source.goods.textiles, { targetLots: 84, stockLots: 168 });
    Object.assign(destination.goods.textiles, { targetLots: 84, stockLots: 37 });
    expect(totalPriceCents('buy', 'textiles', source.goods.textiles, 20)).toBe(16_954);
    expect(totalPriceCents('sell', 'textiles', destination.goods.textiles, 20)).toBe(32_958);
    const startingCash = source.cashCents + destination.cashCents + state.player.cashCents;
    expect(dispatch(state, { ...buy, lots: 20, limitCents: 16_954 }, playerId).ok).toBe(true);
    expect(state.ship.cargo.textiles).toEqual({ lots: 20, costCents: 16_954 });
    expect(source.goods.textiles.stockLots).toBe(148);
    expect(totalPriceCents('sell', 'textiles', source.goods.textiles, 20)).toBeLessThan(16_954);
    // Put the fixture arrival between day boundaries so its price stays frozen.
    state.clock.hour = 1;
    expect(dispatch(state, { type: 'depart', shipId, to: 'london' }, playerId).ok).toBe(true);
    state.clock.hour = 96;
    advance(state, 1);
    expect(dispatch(state, { ...buy, type: 'sell', portId: 'london', lots: 20, limitCents: 32_958 }, playerId).ok).toBe(true);
    expect(state.player).toMatchObject({ cashCents: 314_804, profitCents: 16_004, travelCents: 1_200 });
    expect(state.ship.cargo.textiles).toEqual({ lots: 0, costCents: 0 });
    expect(destination.goods.textiles.stockLots).toBe(57);
    expect(source.goods.textiles.stockLots + destination.goods.textiles.stockLots + state.ship.cargo.textiles.lots).toBe(205);
    expect(startingCash)
      .toBe(source.cashCents + destination.cashCents + state.player.cashCents + state.operatingCostsCents);
  });

  it('uses the bounded midpoint price with a non-linear quote and a spread', () => {
    const good = createGame().markets.amsterdam!.goods.textiles;
    expect(totalPriceCents('buy', 'textiles', good, 20)).toBeGreaterThan(20 * lotPriceCents('buy', 'textiles', good));
    expect(totalPriceCents('sell', 'textiles', good, 20)).toBeLessThan(20 * lotPriceCents('sell', 'textiles', good));
    expect(lotPriceCents('buy', 'textiles', { ...good, stockLots: 1 }))
      .toBe(lotPriceCents('buy', 'textiles', { ...good, stockLots: 5 }));
    expect(lotPriceCents('sell', 'textiles', { ...good, stockLots: 1000 }))
      .toBe(lotPriceCents('sell', 'textiles', { ...good, stockLots: 2000 }));
  });

  it('matches S03 and changes staple demand by region', () => {
    const regular = [50, 30, 15, 5] as const;
    const elite = [40, 30, 15, 15] as const;
    expect(dailyDemandUnits('textiles', 'Europa', 20_000, regular)).toBe(428_000_000);
    expect(dailyDemandUnits('textiles', 'Europa', 20_000, elite)).toBe(540_000_000);
    for (const id of ['textiles', 'wine', 'sugar', 'spices'] as const) {
      expect(dailyDemandUnits(id, 'Europa', 20_000, elite))
        .toBeGreaterThan(dailyDemandUnits(id, 'Europa', 20_000, regular));
    }
    expect(dailyDemandUnits('rice', 'Asien', 20_000, regular) / dailyDemandUnits('rice', 'Europa', 20_000, regular)).toBe(15);
    expect(dailyDemandUnits('grain', 'Afrika', 20_000, regular) / dailyDemandUnits('grain', 'Europa', 20_000, regular)).toBe(0.5);
  });
});

describe('P02 atomic trade', () => {
  it('rejects invalid quantities, actors, location and stale limits without mutating state', () => {
    const state = createGame();
    const before = snapshot(state);
    for (const lots of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      expect(dispatch(state, { ...buy, lots }, playerId)).toEqual({ ok: false, reason: 'amount' });
    }
    expect(dispatch(state, buy, 'visitor')).toMatchObject({ reason: 'actor' });
    expect(dispatch(state, { ...buy, shipId: 'other' }, playerId)).toMatchObject({ reason: 'ship' });
    expect(dispatch(state, { ...buy, portId: 'toString' }, playerId)).toMatchObject({ reason: 'port' });
    expect(dispatch(state, { ...buy, goodId: '__proto__' as 'textiles' }, playerId)).toMatchObject({ reason: 'good' });
    expect(dispatch(state, { ...buy, portId: 'london' }, playerId)).toMatchObject({ reason: 'away' });
    expect(dispatch(state, { ...buy, limitCents: 1 }, playerId)).toMatchObject({ reason: 'price', quote: { lots: 10 } });
    expect(state).toEqual(before);
  });

  it('checks remaining stock, capacity, both wallets and market space', () => {
    const state = createGame();
    const port = state.markets.amsterdam!;
    expect(quoteTrade(state, { ...buy, lots: 181 }, playerId)).toMatchObject({ reason: 'stock' });
    expect(quoteTrade(state, { ...buy, goodId: 'grain', lots: 401 }, playerId)).toMatchObject({ reason: 'capacity' });
    state.player.cashCents = 1;
    expect(maximumTrade(state, request, playerId)).toBe(0);
    expect(quoteTrade(state, buy, playerId)).toMatchObject({ reason: 'cash' });
    state.player.cashCents = startCashCents;
    expect(maximumTrade(state, { ...request, goodId: 'grain' }, playerId)).toBe(shipCapacityLots);
    expect(dispatch(state, buy, playerId).ok).toBe(true);
    const sell = { ...buy, type: 'sell' as const, limitCents: 0 };
    port.cashCents = 1;
    expect(dispatch(state, sell, playerId)).toMatchObject({ reason: 'marketCash' });
    port.cashCents = 1_000_000;
    port.goods.textiles.stockLots = 4 * port.goods.textiles.targetLots;
    expect(dispatch(state, sell, playerId)).toMatchObject({ reason: 'marketSpace' });
    port.goods.textiles.stockLots = 170;
    expect(dispatch(state, { ...sell, limitCents: 100_000 }, playerId)).toMatchObject({ reason: 'price' });
    expect(dispatch(state, sell, playerId).ok).toBe(true);
    expect(dispatch(state, sell, playerId)).toMatchObject({ reason: 'cargo' });
    expect(state.player.cashCents).toBeLessThan(startCashCents);
  });

  it('allocates integer acquisition cost with no remainder on the last lot', () => {
    expect(soldCostCents({ lots: 3, costCents: 100 }, 1)).toBe(33);
    expect(soldCostCents({ lots: 2, costCents: 67 }, 2)).toBe(67);
    expect(readLots('1,0')).toBe(10);
    expect(readLots('0.10')).toBe(1);
    expect(readLots('0,15')).toBeNull();
    expect(readLots('1e2')).toBeNull();
  });
});

describe('P02 daily economy and crossings', () => {
  it('runs S02, tracks real shortages and caps supply without deleting player stock', () => {
    const state = createGame();
    const port = state.markets.amsterdam!;
    const good = port.goods.textiles;
    Object.assign(good, { stockLots: 10, demandUnits: unitsPerLot * 2.5, supplyUnits: unitsPerLot * 1.25 });
    const shortages = port.goods.spices;
    Object.assign(shortages, { stockLots: 0, demandUnits: unitsPerLot * 2.5 });
    const capped = port.goods.iron;
    Object.assign(capped, { stockLots: 4 * capped.targetLots, demandUnits: 0, supplyUnits: unitsPerLot * 1.25 });
    advance(state, 96);
    expect(good.history.map(day => [day.suppliedLots, day.consumedLots, day.stockLots]))
      .toEqual([[1, 2, 9], [1, 3, 7], [1, 2, 6], [2, 3, 5]]);
    expect(good.demandRemainder + good.supplyRemainder).toBe(0);
    expect(shortages.history.map(day => day.shortageLots)).toEqual([2, 3, 2, 3]);
    expect(capped.stockLots).toBe(4 * capped.targetLots);
    expect(state.ledger.find(entry => entry.cause === 'supply')?.entries[0]?.from).toBe('external-hinterland');
    expect(state.ledger.find(entry => entry.cause === 'consumption')?.entries.some(entry =>
      entry.from === 'external-households' && (entry.cents ?? 0) > 0)).toBe(true);
  });

  it('starts and ends S04 once, with four market days and a serializable voyage', () => {
    let state: GameState = createGame();
    expect(connectionsFrom('amsterdam').map(route => route.to)).toEqual(['rotterdam', 'london', 'hamburg']);
    expect(connectionsFrom('gdansk')[0]?.to).toBe('copenhagen');
    expect(dispatch(state, { type: 'depart', shipId, to: 'riga' }, playerId)).toMatchObject({ reason: 'route' });
    dispatch(state, buy, playerId);
    expect(dispatch(state, { type: 'depart', shipId, to: 'london' }, playerId).ok).toBe(true);
    expect(state.clock.speed).toBe(0);
    expect(dispatch(state, buy, playerId)).toMatchObject({ reason: 'away' });
    expect(dispatch(state, { type: 'depart', shipId, to: 'hamburg' }, playerId)).toMatchObject({ reason: 'sailing' });
    expect(state.player.travelCents).toBe(1200);
    expect(advance(state, 95).events).toEqual([]);
    expect(state.ship.location).toMatchObject({ remainingHours: 1 });
    state = JSON.parse(JSON.stringify(state)) as GameState;
    expect(advance(state, 1).events).toEqual([{ kind: 'arrival', hour: 96, portId: 'london' }]);
    expect(state.ship.location).toEqual({ kind: 'docked', portId: 'london' });
    expect(state.markets.london!.goods.textiles.history).toHaveLength(4);
    expect(state.ship.cargo.textiles.lots).toBe(10);
    expect(dispatch(state, { ...buy, portId: 'london', type: 'sell', limitCents: 0 }, playerId).ok).toBe(true);
    expect(state.ship.cargo.textiles).toEqual({ lots: 0, costCents: 0 });
    expect(state.player.travelCents).toBe(1200);
    expect(advance(state, 1).events).toEqual([]);
  });

  it('retains the last 365 history days and rolls forward actual trade totals', () => {
    const state = createGame();
    advance(state, 24);
    const port = state.markets.amsterdam!;
    const good = port.goods.textiles;
    good.history = Array.from({ length: historyDays }, (_, index) => ({ ...good.history[0]!, day: index + 1 }));
    state.clock.hour = 24 * historyDays;
    dispatch(state, buy, playerId);
    advance(state, 24);
    expect(good.history).toHaveLength(historyDays);
    expect(good.history[0]?.day).toBe(2);
    expect(good.history.at(-1)).toMatchObject({ day: 366, playerVolumeLots: 10, playerTurnoverCents: state.player.purchasesCents });
    expect(port.cashHistory.at(-1)?.cashCents).toBe(port.cashCents);
    expect(good.pendingTurnoverCents).toBe(0);
  });

  it('produces identical 30-day state and ledger at 1x and 30x, with budgeted backlog', () => {
    const play = (speed: 1 | 30) => {
      const state = createGame(42);
      const clock = new RealTimeClock();
      expect(clock.elapse(10_000, 0)).toBe(0);
      dispatch(state, buy, playerId);
      dispatch(state, { type: 'depart', shipId, to: 'london' }, playerId);
      for (let day = 0; day < 30; day++) {
        advance(state, clock.elapse(30_000 / speed, speed, 12));
        advance(state, clock.elapse(0, speed, 12));
      }
      expect(state.clock.hour).toBe(720);
      return state;
    };
    expect(play(1)).toEqual(play(30));
  });
});
