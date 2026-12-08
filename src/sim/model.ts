import type { GoodId, Speed } from '../data/economy';

export const playerId = 'player';
export const shipId = 'fortuna';
export type TradeSide = 'buy' | 'sell';
export type CargoHold = Record<GoodId, { lots: number; costCents: number }>;

export interface DailyMarket {
  day: number;
  stockLots: number;
  buyCents: number | null;
  sellCents: number | null;
  wantedLots: number;
  consumedLots: number;
  shortageLots: number;
  suppliedLots: number;
  playerVolumeLots: number;
  playerTurnoverCents: number;
}
export interface MarketGood {
  stockLots: number;
  targetLots: number;
  demandUnits: number;
  supplyUnits: number;
  demandRemainder: number;
  supplyRemainder: number;
  pendingVolumeLots: number;
  pendingTurnoverCents: number;
  history: DailyMarket[];
}
export interface PortMarket {
  population: number;
  shares: readonly [number, number, number, number];
  cashCents: number;
  dayCashMovementCents: number;
  cashHistory: { day: number; cashCents: number; movementCents: number }[];
  goods: Record<GoodId, MarketGood>;
}
export type ShipLocation =
  | { kind: 'docked'; portId: string }
  | { kind: 'sailing'; from: string; to: string; arrivalHour: number; remainingHours: number };
export interface Ship {
  id: typeof shipId;
  ownerId: typeof playerId;
  name: string;
  type: string;
  crew: number;
  capacityLots: number;
  location: ShipLocation;
  cargo: CargoHold;
}
export type Account = 'external-start' | 'external-households' | 'external-hinterland'
  | 'operating-costs' | typeof playerId | `market:${string}` | `ship:${string}`;
export type Entry = {
  from: Account;
  to: Account;
  cents?: number;
  goodId?: GoodId;
  lots?: number;
};
export interface LedgerBatch {
  id: number;
  hour: number;
  cause: 'start' | TradeSide | 'departure' | 'supply' | 'consumption';
  entries: Entry[];
}
export type GameEvent = { hour: number; portId: string } & (
  | { kind: TradeSide; goodId: GoodId; lots: number; cents: number; profitCents: number; ledgerId: number }
  | { kind: 'departure'; from: string; cents: number; ledgerId: number }
  | { kind: 'arrival' }
);
export interface GameState {
  schemaVersion: 1;
  balanceVersion: 'p02-v0.1';
  seed: number;
  rngState: number;
  clock: { hour: number; speed: Speed };
  markets: Record<string, PortMarket>;
  player: {
    id: typeof playerId;
    cashCents: number;
    purchasesCents: number;
    salesCents: number;
    profitCents: number;
    travelCents: number;
  };
  ship: Ship;
  operatingCostsCents: number;
  ledger: LedgerBatch[];
  events: GameEvent[];
}
export type TradeRequest = { type: TradeSide; shipId: string; portId: string; goodId: GoodId; lots: number };
export type Command =
  | (TradeRequest & { limitCents: number })
  | { type: 'depart'; shipId: string; to: string }
  | { type: 'speed'; speed: Speed };
export type Failure = 'actor' | 'ship' | 'port' | 'good' | 'away' | 'amount' | 'stock' | 'cargo'
  | 'capacity' | 'cash' | 'marketSpace' | 'marketCash' | 'price' | 'route' | 'sailing'
  | 'speed' | 'overflow' | 'command';
export interface TradeQuote {
  lots: number;
  totalCents: number;
  cashAfterCents: number;
  cargoAfterLots: number;
  profitCents: number;
}
export type QuoteResult = { ok: true; quote: TradeQuote } | { ok: false; reason: Failure };
export type CommandResult =
  | { ok: true; events: GameEvent[] }
  | { ok: false; reason: Failure; quote?: TradeQuote };

type ReadonlyTree<T> = T extends object ? { readonly [K in keyof T]: ReadonlyTree<T[K]> } : T;
export type GameView = ReadonlyTree<Omit<GameState, 'ledger'>>;
export type MarketGoodView = ReadonlyTree<MarketGood>;
export type CargoView = ReadonlyTree<CargoHold>;
