// Portnew P02 balance, B-01 through B-04 in docs/gameplay/BALANCING.md.
export const hoursPerDay = 24;
export const millisecondsPerDayAt1x = 30_000;
export const speeds = [0, 1, 2, 5, 10, 30] as const;
export type Speed = typeof speeds[number];
export const startDate = Date.UTC(1650, 0, 1);
export const startPortId = 'amsterdam';
export const startCashCents = 300_000;
export const shipCapacityLots = 400;
export const shipCrew = 12;
export const kgPerLot = 100;
export const historyDays = 365;

export const goods = {
  fish: { name: 'Fisch (konserviert)', baseCents: 500, rates: [100, 120, 140, 160, 0] },
  grain: { name: 'Getreide', baseCents: 300, rates: [450, 400, 350, 300, 0] },
  iron: { name: 'Eisen', baseCents: 900, rates: [1, 3, 5, 8, 40] },
  rice: { name: 'Reis', baseCents: 400, rates: [220, 200, 180, 150, 0] },
  salt: { name: 'Salz', baseCents: 300, rates: [15, 20, 25, 30, 15] },
  spices: { name: 'Gewürze (Sammelgut P02)', baseCents: 2800, rates: [0, 1, 5, 18, 0] },
  sugar: { name: 'Zucker', baseCents: 1600, rates: [2, 5, 20, 60, 0] },
  textiles: { name: 'Tuch', baseCents: 1200, rates: [12, 20, 40, 68, 0] },
  timber: { name: 'Holz', baseCents: 500, rates: [20, 30, 40, 60, 100] },
  tools: { name: 'Werkzeuge', baseCents: 1400, rates: [2, 5, 8, 12, 25] },
  wine: { name: 'Wein', baseCents: 1000, rates: [5, 15, 40, 100, 0] },
  wool: { name: 'Wolle', baseCents: 800, rates: [2, 4, 6, 8, 40] },
} as const;
export type GoodId = keyof typeof goods;
export const goodIds = Object.keys(goods).sort() as GoodId[];
export const demographics = {
  1: { population: 1000, shares: [75, 20, 4, 1] },
  2: { population: 5000, shares: [65, 25, 8, 2] },
  3: { population: 20000, shares: [50, 30, 15, 5] },
} as const;
export type Region = 'Europa' | 'Amerika' | 'Afrika' | 'Asien';
export const regionalDemand: Record<Region, readonly [number, number]> = {
  Europa: [100, 10], Amerika: [80, 25], Afrika: [50, 80], Asien: [30, 150],
};
type SupplyProfile = readonly [high: readonly GoodId[], low: readonly GoodId[]];
export const regionalSupply: Record<Region, SupplyProfile> = {
  Europa: [['grain', 'wool'], ['rice', 'sugar', 'spices']],
  Amerika: [['timber', 'sugar'], ['iron', 'tools', 'textiles']],
  Afrika: [['salt', 'timber'], ['textiles', 'iron', 'tools']],
  Asien: [['rice', 'spices', 'textiles'], ['wine', 'tools']],
};
const baltic: SupplyProfile = [['grain', 'timber'], ['wine']];
const winePorts: SupplyProfile = [['wine'], ['textiles']];
const sugarPorts: SupplyProfile = [['sugar'], ['textiles', 'tools']];
export const portSupply: Readonly<Record<string, SupplyProfile | undefined>> = {
  amsterdam: [['textiles', 'timber'], ['sugar', 'spices']],
  london: [['wool'], ['textiles']],
  gdansk: baltic, riga: baltic,
  stockholm: [['iron', 'timber'], ['textiles']],
  bordeaux: winePorts, nantes: winePorts, lisbon: winePorts, cadiz: winePorts,
  bridgetown: sugarPorts, 'recife-mauritsstad': sugarPorts, salvador: sugarPorts,
};
export const marketRules = {
  targetDays: 21, minTargetLots: 10,
  initialPercent: { high: 200, normal: 100, low: 45 },
  supplyPercent: { high: 120, normal: 100, low: 50, import: 0 },
  supplyCap: 3, storageCap: 4, minStorageLots: 50,
  ratioMin: 0.45, ratioMax: 3.5, exponent: 0.65, epsilon: 1, midpoint: 0.5,
  buyMultiplier: 1.06, sellMultiplier: 0.94,
  cashPerInhabitantCents: 1000, scarceDays: 7, goodDays: 21,
} as const;
export const crossings = [
  ['amsterdam', 'rotterdam', 1], ['amsterdam', 'london', 4],
  ['amsterdam', 'hamburg', 3], ['hamburg', 'copenhagen', 4],
  ['copenhagen', 'gdansk', 3], ['london', 'bordeaux', 8],
] as const;
export const crossingCentsPerDay = 300;
