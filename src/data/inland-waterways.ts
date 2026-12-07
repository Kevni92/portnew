/** Modeled restrictions for the 1650 scenario. These corridors are candidates for the P03 route graph. */
export interface InlandCorridor {
  id: 'lower-middle-rhine' | 'upper-danube';
  riverNames: readonly string[];
  /** Port order follows the current. */
  portIds: readonly string[];
  vesselType: 'shallow-riverboat';
  maxDraftMeters: number;
  upstreamTowing: true;
  sourceUrl: string;
}

export const inlandCorridors: readonly InlandCorridor[] = [
  {
    id: 'lower-middle-rhine',
    riverNames: ['Rhine', 'Waal'],
    portIds: ['mainz', 'koblenz', 'cologne', 'wesel', 'dordrecht'],
    vesselType: 'shallow-riverboat',
    maxDraftMeters: 1.15,
    upstreamTowing: true,
    sourceUrl: 'https://etheses.lse.ac.uk/3474/1/Yao_Constructing_the_Ideal_River.pdf#page=71',
  },
  {
    id: 'upper-danube',
    riverNames: ['Danube'],
    portIds: ['regensburg', 'passau', 'linz', 'vienna', 'pressburg'],
    vesselType: 'shallow-riverboat',
    maxDraftMeters: 0.95,
    upstreamTowing: true,
    sourceUrl: 'https://www.europeana.eu/en/exhibitions/the-danube-connecting-europe/travelling-the-danube',
  },
];

export function inlandCorridorFor(portId: string): InlandCorridor | undefined {
  return inlandCorridors.find((corridor) => corridor.portIds.includes(portId));
}


export function inlandLeg(from: string, to: string) {
  const corridor = inlandCorridorFor(from);
  if (!corridor) return undefined;
  const fromIndex = corridor.portIds.indexOf(from);
  const toIndex = corridor.portIds.indexOf(to);
  if (toIndex < 0 || Math.abs(toIndex - fromIndex) !== 1) return undefined;
  return { corridor, requiresTowing: toIndex < fromIndex };
}
