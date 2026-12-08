import { goodIds, goods, kgPerLot, marketRules, portSupply, regionalDemand, regionalSupply } from '../data/economy';
import type { GoodId, Region } from '../data/economy';
import type { CargoView, Failure, GameView, MarketGood, MarketGoodView, QuoteResult, TradeRequest, TradeSide } from './model';

const unitsPerKg = 1_000_000;
export const unitsPerLot = kgPerLot * unitsPerKg;

export function byGood<T>(create: (id: GoodId) => T): Record<GoodId, T> {
  return Object.fromEntries(goodIds.map(id => [id, create(id)])) as Record<GoodId, T>;
}

export function dailyDemandUnits(
  goodId: GoodId, region: Region, population: number, shares: readonly [number, number, number, number],
): number {
  const [basic, craft, wealthy, elite, business] = goods[goodId].rates;
  const [grain, rice] = regionalDemand[region];
  const modifier = goodId === 'grain' ? grain : goodId === 'rice' ? rice : 100;
  const households = basic * shares[0] + craft * shares[1] + wealthy * shares[2] + elite * shares[3];
  // Rates per 1,000 people, shares and regional modifiers both in percent.
  return (households * modifier + business * 10_000) * population / 10;
}

export function createMarketGood(goodId: GoodId, portId: string, region: Region, demandUnits: number): MarketGood {
  const [regionalHigh, regionalLow] = regionalSupply[region];
  const [localHigh, localLow] = portSupply[portId] ?? [[], []];
  const profile = localHigh.includes(goodId) ? 'high' : localLow.includes(goodId) ? 'low'
    : regionalHigh.includes(goodId) ? 'high' : regionalLow.includes(goodId) ? 'low' : 'normal';
  const imported = (region === 'Europa' && (goodId === 'sugar' || goodId === 'spices'))
    || (region === 'Asien' && goodId === 'wine');
  const targetLots = Math.max(marketRules.minTargetLots, Math.ceil(marketRules.targetDays * demandUnits / unitsPerLot));
  return {
    stockLots: Math.floor(targetLots * marketRules.initialPercent[profile] / 100),
    targetLots, demandUnits,
    supplyUnits: demandUnits * marketRules.supplyPercent[imported ? 'import' : profile] / 100,
    demandRemainder: 0, supplyRemainder: 0, pendingVolumeLots: 0, pendingTurnoverCents: 0, history: [],
  };
}

export function coverageDays(good: MarketGoodView): number | null {
  return good.demandUnits ? good.stockLots * unitsPerLot / good.demandUnits : null;
}

export function storageRoom(good: MarketGoodView): number {
  return Math.max(0, Math.max(good.targetLots * marketRules.storageCap, marketRules.minStorageLots) - good.stockLots);
}

export function lotPriceCents(side: TradeSide, goodId: GoodId, good: MarketGoodView, offset = 0): number {
  const target = good.targetLots || marketRules.minTargetLots;
  const midpoint = offset + marketRules.midpoint;
  const stock = good.stockLots + (side === 'buy' ? -midpoint : midpoint);
  const ratio = Math.min(marketRules.ratioMax, Math.max(marketRules.ratioMin,
    (target + marketRules.epsilon) / (stock + marketRules.epsilon)));
  const mid = goods[goodId].baseCents * ratio ** marketRules.exponent;
  return side === 'buy' ? Math.ceil(mid * marketRules.buyMultiplier) : Math.floor(mid * marketRules.sellMultiplier);
}

export function totalPriceCents(side: TradeSide, goodId: GoodId, good: MarketGoodView, lots: number): number {
  let total = 0;
  for (let offset = 0; offset < lots; offset++) total += lotPriceCents(side, goodId, good, offset);
  return total;
}

function affordableLots(side: TradeSide, goodId: GoodId, good: MarketGoodView, limit: number, cashCents: number): number {
  let total = 0;
  let lots = 0;
  while (lots < limit) {
    total += lotPriceCents(side, goodId, good, lots);
    if (total > cashCents) break;
    lots++;
  }
  return lots;
}

export function marketOffer(state: GameView, portId: string, goodId: GoodId, lots: number):
  { ok: true; totalCents: number } | { ok: false; reason: Failure } {
  const port = Object.hasOwn(state.markets, portId) ? state.markets[portId] : undefined;
  if (!port) return { ok: false, reason: 'port' };
  if (!Object.hasOwn(goods, goodId)) return { ok: false, reason: 'good' };
  const good = port.goods[goodId];
  if (!Number.isSafeInteger(lots) || lots <= 0) return { ok: false, reason: 'amount' };
  if (lots > storageRoom(good)) return { ok: false, reason: 'marketSpace' };
  const totalCents = totalPriceCents('sell', goodId, good, lots);
  if (totalCents > port.cashCents) return { ok: false, reason: 'marketCash' };
  return { ok: true, totalCents };
}

export function cargoLots(cargo: CargoView): number {
  return goodIds.reduce((total, id) => total + cargo[id].lots, 0);
}

export function soldCostCents(cargo: CargoView[GoodId], lots: number): number {
  if (lots === cargo.lots) return cargo.costCents;
  return Number(BigInt(cargo.costCents) * BigInt(lots) / BigInt(cargo.lots));
}

export function tradeAccess(state: GameView, request: Omit<TradeRequest, 'lots'>, actorId: string): Failure | null {
  if (state.ship.ownerId !== actorId) return 'actor';
  if (state.ship.id !== request.shipId) return 'ship';
  if (!Object.hasOwn(state.markets, request.portId)) return 'port';
  if (!Object.hasOwn(goods, request.goodId)) return 'good';
  if (state.ship.location.kind !== 'docked' || state.ship.location.portId !== request.portId) return 'away';
  return null;
}

export function maximumTrade(state: GameView, request: Omit<TradeRequest, 'lots'>, actorId: string): number {
  if (tradeAccess(state, request, actorId)) return 0;
  const { type, portId, goodId } = request;
  const port = state.markets[portId]!;
  const good = port.goods[goodId];
  const limit = type === 'buy'
    ? Math.min(good.stockLots, state.ship.capacityLots - cargoLots(state.ship.cargo))
    : Math.min(state.ship.cargo[goodId].lots, storageRoom(good));
  return affordableLots(type, goodId, good, limit, type === 'buy' ? state.player.cashCents : port.cashCents);
}

export function quoteTrade(state: GameView, request: TradeRequest, actorId: string): QuoteResult {
  const failure = tradeAccess(state, request, actorId);
  if (failure) return { ok: false, reason: failure };
  const { type, goodId, portId, lots } = request;
  if (!Number.isSafeInteger(lots) || lots <= 0) return { ok: false, reason: 'amount' };
  const port = state.markets[portId]!;
  const good = port.goods[goodId];
  const cargo = state.ship.cargo[goodId];
  const loaded = cargoLots(state.ship.cargo);
  if (type === 'buy') {
    if (lots > good.stockLots) return { ok: false, reason: 'stock' };
    if (lots > state.ship.capacityLots - loaded) return { ok: false, reason: 'capacity' };
    const totalCents = totalPriceCents(type, goodId, good, lots);
    if (totalCents > state.player.cashCents) return { ok: false, reason: 'cash' };
    if (![port.cashCents + totalCents, cargo.costCents + totalCents, state.player.purchasesCents + totalCents,
      good.pendingTurnoverCents + totalCents, port.dayCashMovementCents + totalCents].every(Number.isSafeInteger)) {
      return { ok: false, reason: 'overflow' };
    }
    return { ok: true, quote: { lots, totalCents, cashAfterCents: state.player.cashCents - totalCents,
      cargoAfterLots: loaded + lots, profitCents: 0 } };
  }
  if (lots > cargo.lots) return { ok: false, reason: 'cargo' };
  const offer = marketOffer(state, portId, goodId, lots);
  if (!offer.ok) return offer;
  const { totalCents } = offer;
  const profitCents = totalCents - soldCostCents(cargo, lots);
  if (![state.player.cashCents + totalCents, state.player.salesCents + totalCents,
    state.player.profitCents + profitCents, good.pendingTurnoverCents + totalCents,
    port.dayCashMovementCents - totalCents].every(Number.isSafeInteger)) return { ok: false, reason: 'overflow' };
  return { ok: true, quote: { lots, totalCents, cashAfterCents: state.player.cashCents + totalCents,
    cargoAfterLots: loaded - lots, profitCents } };
}

export function nextLotPrice(port: { cashCents: number; goods: Readonly<Record<GoodId, MarketGoodView>> },
  goodId: GoodId, side: TradeSide): number | null {
  const good = port.goods[goodId];
  if (side === 'buy' && !good.stockLots) return null;
  const cents = lotPriceCents(side, goodId, good);
  return side === 'sell' && (!storageRoom(good) || cents > port.cashCents) ? null : cents;
}
