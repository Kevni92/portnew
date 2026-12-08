import {
  crossingCentsPerDay, crossings, demographics, goodIds, historyDays, hoursPerDay,
  marketRules, shipCapacityLots, shipCrew, speeds, startCashCents, startPortId,
} from '../data/economy';
import { historicalPorts } from '../data/ports';
import type { GoodId, Region } from '../data/economy';
import { byGood, createMarketGood, dailyDemandUnits, nextLotPrice, quoteTrade, soldCostCents,
  totalPriceCents, unitsPerLot } from './market';
import { playerId, shipId } from './model';
import type { Command, CommandResult, Entry, GameEvent, GameState, LedgerBatch, PortMarket } from './model';

const ports = [...historicalPorts].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const marketAccount = (portId: string): `market:${string}` => `market:${portId}`;
const cargoAccount = `ship:${shipId}` as const;

export function createGame(seed = 1650): GameState {
  if (!Number.isSafeInteger(seed)) throw new RangeError('Invalid simulation seed');
  const markets: GameState['markets'] = {};
  const initialEntries: Entry[] = [{ from: 'external-start', to: playerId, cents: startCashCents }];
  for (const { id, region, importance } of ports) {
    const { population, shares } = demographics[importance];
    const cashCents = population * marketRules.cashPerInhabitantCents;
    const port: PortMarket = {
      population, shares: [...shares], cashCents, dayCashMovementCents: 0, cashHistory: [],
      goods: byGood(goodId => createMarketGood(goodId, id, region as Region,
        dailyDemandUnits(goodId, region as Region, population, shares))),
    };
    markets[id] = port;
    const to = marketAccount(id);
    initialEntries.push({ from: 'external-start', to, cents: cashCents });
    for (const goodId of goodIds) {
      initialEntries.push({ from: 'external-start', to, goodId, lots: port.goods[goodId].stockLots });
    }
  }
  return {
    schemaVersion: 1, balanceVersion: 'p02-v0.1', seed, rngState: seed,
    clock: { hour: 0, speed: 0 }, markets,
    player: { id: playerId, cashCents: startCashCents, purchasesCents: 0, salesCents: 0, profitCents: 0, travelCents: 0 },
    ship: { id: shipId, ownerId: playerId, name: 'Fortuna', type: 'Pinasse', crew: shipCrew, capacityLots: shipCapacityLots,
      location: { kind: 'docked', portId: startPortId }, cargo: byGood(() => ({ lots: 0, costCents: 0 })) },
    operatingCostsCents: 0,
    ledger: [{ id: 1, hour: 0, cause: 'start', entries: initialEntries }], events: [],
  };
}

function post(state: GameState, cause: LedgerBatch['cause'], entries: Entry[]): number {
  const id = state.ledger.length + 1;
  state.ledger.push({ id, hour: state.clock.hour, cause, entries });
  return id;
}

function record(state: GameState, event: GameEvent): GameEvent {
  state.events.push(event);
  return event;
}

export function connectionsFrom(portId: string) {
  return crossings.flatMap(([a, b, days]) => {
    if (portId !== a && portId !== b) return [];
    return [{ to: portId === a ? b : a, days, hours: days * hoursPerDay, costCents: days * crossingCentsPerDay }];
  });
}

function depart(state: GameState, command: Extract<Command, { type: 'depart' }>): CommandResult {
  const { location } = state.ship;
  if (location.kind !== 'docked') return { ok: false, reason: 'sailing' };
  const connection = connectionsFrom(location.portId).find(route => route.to === command.to);
  if (!connection) return { ok: false, reason: 'route' };
  const { hours, costCents } = connection;
  if (costCents > state.player.cashCents) return { ok: false, reason: 'cash' };
  const arrivalHour = state.clock.hour + hours;
  if (![arrivalHour, state.operatingCostsCents + costCents, state.player.travelCents + costCents].every(Number.isSafeInteger)) {
    return { ok: false, reason: 'overflow' };
  }
  state.player.cashCents -= costCents;
  state.player.travelCents += costCents;
  state.operatingCostsCents += costCents;
  state.ship.location = { kind: 'sailing', from: location.portId, to: command.to, arrivalHour, remainingHours: hours };
  const ledgerId = post(state, 'departure', [{ from: playerId, to: 'operating-costs', cents: costCents }]);
  return { ok: true, events: [record(state, { kind: 'departure', hour: state.clock.hour,
    portId: command.to, from: location.portId, cents: costCents, ledgerId })] };
}

function trade(state: GameState, command: Extract<Command, { limitCents: number }>, actorId: string): CommandResult {
  if (!Number.isSafeInteger(command.limitCents) || command.limitCents < 0) return { ok: false, reason: 'price' };
  const result = quoteTrade(state, command, actorId);
  if (!result.ok) return result;
  const { type, portId, goodId, lots, limitCents } = command;
  const { totalCents, cashAfterCents, profitCents } = result.quote;
  const buying = type === 'buy';
  if (buying ? totalCents > limitCents : totalCents < limitCents) {
    return { ok: false, reason: 'price', quote: result.quote };
  }
  const port = state.markets[portId]!;
  const good = port.goods[goodId];
  const cargo = state.ship.cargo[goodId];
  const movement = buying ? totalCents : -totalCents;
  state.player.cashCents = cashAfterCents;
  port.cashCents += movement;
  port.dayCashMovementCents += movement;
  good.pendingVolumeLots += lots;
  good.pendingTurnoverCents += totalCents;
  cargo.costCents += buying ? totalCents : -soldCostCents(cargo, lots);
  cargo.lots += buying ? lots : -lots;
  good.stockLots += buying ? -lots : lots;
  if (buying) state.player.purchasesCents += totalCents;
  else {
    state.player.salesCents += totalCents;
    state.player.profitCents += profitCents;
  }
  const market = marketAccount(portId);
  const ledgerId = post(state, type, [
    { from: buying ? playerId : market, to: buying ? market : playerId, cents: totalCents },
    { from: buying ? market : cargoAccount, to: buying ? cargoAccount : market, goodId, lots },
  ]);
  return { ok: true, events: [record(state, { kind: type, hour: state.clock.hour, portId, goodId, lots,
    cents: totalCents, profitCents, ledgerId })] };
}

export function dispatch(state: GameState, command: Command, actorId: string): CommandResult {
  if (actorId !== state.player.id) return { ok: false, reason: 'actor' };
  if (command.type === 'speed') {
    if (!speeds.includes(command.speed)) return { ok: false, reason: 'speed' };
    state.clock.speed = command.speed;
    return { ok: true, events: [] };
  }
  if (command.shipId !== state.ship.id || state.ship.ownerId !== actorId) return { ok: false, reason: 'ship' };
  switch (command.type) {
    case 'depart': return depart(state, command);
    case 'buy':
    case 'sell': return trade(state, command, actorId);
    default: return { ok: false, reason: 'command' };
  }
}

function appendDay<T>(history: T[], day: T): void {
  if (history.length === historyDays) history.shift();
  history.push(day);
}

function closeDay(state: GameState): void {
  const day = state.clock.hour / hoursPerDay;
  const supplied = new Map<string, Partial<Record<GoodId, number>>>();
  const supplyEntries: Entry[] = [];
  for (const { id } of ports) {
    const port = state.markets[id]!;
    const to = marketAccount(id);
    const amounts: Partial<Record<GoodId, number>> = {};
    supplied.set(id, amounts);
    for (const goodId of goodIds) {
      const good = port.goods[goodId];
      const availableUnits = good.supplyRemainder + good.supplyUnits;
      good.supplyRemainder = availableUnits % unitsPerLot;
      const lots = Math.min(Math.floor(availableUnits / unitsPerLot),
        Math.max(0, good.targetLots * marketRules.supplyCap - good.stockLots));
      if (!lots) continue;
      good.stockLots += lots;
      amounts[goodId] = lots;
      supplyEntries.push({ from: 'external-hinterland', to, goodId, lots });
    }
  }
  if (supplyEntries.length) post(state, 'supply', supplyEntries);

  // The closing figures are collected during consumption and published after the full job.
  const consumptionEntries: Entry[] = [];
  for (const { id } of ports) {
    const port = state.markets[id]!;
    const market = marketAccount(id);
    for (const goodId of goodIds) {
      const good = port.goods[goodId];
      const units = good.demandRemainder + good.demandUnits;
      good.demandRemainder = units % unitsPerLot;
      const wantedLots = Math.floor(units / unitsPerLot);
      const consumedLots = Math.min(wantedLots, good.stockLots);
      if (consumedLots) {
        const cents = totalPriceCents('buy', goodId, good, consumedLots);
        good.stockLots -= consumedLots;
        port.cashCents += cents;
        port.dayCashMovementCents += cents;
        consumptionEntries.push({ from: market, to: 'external-households', goodId, lots: consumedLots },
          { from: 'external-households', to: market, cents });
      }
      appendDay(good.history, {
        day, stockLots: good.stockLots, wantedLots, consumedLots, shortageLots: wantedLots - consumedLots,
        suppliedLots: supplied.get(id)?.[goodId] ?? 0,
        buyCents: nextLotPrice(port, goodId, 'buy'), sellCents: null,
        playerVolumeLots: good.pendingVolumeLots, playerTurnoverCents: good.pendingTurnoverCents,
      });
      good.pendingVolumeLots = 0;
      good.pendingTurnoverCents = 0;
    }
  }
  if (consumptionEntries.length) post(state, 'consumption', consumptionEntries);
  for (const { id } of ports) {
    const port = state.markets[id]!;
    for (const goodId of goodIds) {
      port.goods[goodId].history.at(-1)!.sellCents = nextLotPrice(port, goodId, 'sell');
    }
    appendDay(port.cashHistory, { day, cashCents: port.cashCents, movementCents: port.dayCashMovementCents });
    port.dayCashMovementCents = 0;
  }
}

export function advance(state: GameState, hours: number): { state: GameState; events: GameEvent[] } {
  if (!Number.isSafeInteger(hours) || hours < 0 || !Number.isSafeInteger(state.clock.hour + hours)) {
    throw new RangeError('Invalid simulation hours');
  }
  const events: GameEvent[] = [];
  for (let elapsed = 0; elapsed < hours; elapsed++) {
    state.clock.hour++;
    const voyage = state.ship.location;
    if (voyage.kind === 'sailing') {
      voyage.remainingHours = voyage.arrivalHour - state.clock.hour;
      if (voyage.remainingHours === 0) {
        state.ship.location = { kind: 'docked', portId: voyage.to };
        events.push(record(state, { kind: 'arrival', hour: state.clock.hour, portId: voyage.to }));
      }
    }
    if (state.clock.hour % hoursPerDay === 0) closeDay(state);
  }
  return { state, events };
}

export function snapshot(state: GameState): GameState {
  return structuredClone(state);
}
