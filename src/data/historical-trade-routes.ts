/**
 * Schematic overland trade corridors around 1650. These describe linked markets,
 * not a surveyed road centerline or a promise of safe/uninterrupted passage.
 */
export interface TradeRouteStop {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

export interface HistoricalTradeRoute {
  id: string;
  name: string;
  period: readonly [from: number, through: number];
  mode: 'caravan';
  goods: readonly string[];
  stops: readonly TradeRouteStop[];
  sourceUrls: readonly string[];
  confidence: 'documented-corridor' | 'schematic-connection';
}

const iranicaCommerce = 'https://www.iranicaonline.org/articles/commerce-vi/';
const iranicaCaravan = 'https://www.iranicaonline.org/articles/aravan-pers/';
const iranicaTravel = 'https://www.iranicaonline.org/articles/france-vii-french-travelers-in-persia-1600-1730/';

export const historicalTradeRoutes: readonly HistoricalTradeRoute[] = [
  {
    id: 'persian-silk-to-aleppo',
    name: 'Persische Seide nach Aleppo',
    period: [1500, 1700],
    mode: 'caravan',
    goods: ['Rohseide', 'Wolltuch', 'Silber'],
    stops: [
      { id: 'isfahan', name: 'Isfahan', latitude: 32.6546, longitude: 51.668 },
      { id: 'hamadan', name: 'Hamadan', latitude: 34.798, longitude: 48.515 },
      { id: 'baghdad', name: 'Bagdad', latitude: 33.3152, longitude: 44.3661 },
      { id: 'mosul', name: 'Mosul', latitude: 36.34, longitude: 43.13 },
      { id: 'aleppo', name: 'Aleppo', latitude: 36.2021, longitude: 37.1343 },
    ],
    sourceUrls: [iranicaCommerce, iranicaCaravan],
    confidence: 'documented-corridor',
  },
  {
    id: 'tabriz-erzurum-aleppo',
    name: 'Seidenstraße Tabriz–Erzurum–Aleppo',
    period: [1500, 1700],
    mode: 'caravan',
    goods: ['Rohseide', 'Gewürze'],
    stops: [
      { id: 'tabriz', name: 'Tabriz', latitude: 38.08, longitude: 46.2919 },
      { id: 'erzurum', name: 'Erzurum', latitude: 39.9055, longitude: 41.2658 },
      { id: 'diyarbakir', name: 'Diyarbakır', latitude: 37.9144, longitude: 40.2306 },
      { id: 'aleppo', name: 'Aleppo', latitude: 36.2021, longitude: 37.1343 },
    ],
    sourceUrls: [iranicaCommerce, iranicaCaravan],
    confidence: 'documented-corridor',
  },
  {
    id: 'istanbul-tabriz',
    name: 'Anatolien–Persien',
    period: [1600, 1700],
    mode: 'caravan',
    goods: ['Seide', 'Textilien', 'Handelswaren'],
    stops: [
      { id: 'istanbul', name: 'Istanbul', latitude: 41.0082, longitude: 28.9784 },
      { id: 'ankara', name: 'Ankara', latitude: 39.9334, longitude: 32.8597 },
      { id: 'erzurum', name: 'Erzurum', latitude: 39.9055, longitude: 41.2658 },
      { id: 'yerevan', name: 'Jerewan', latitude: 40.1792, longitude: 44.4991 },
      { id: 'tabriz', name: 'Tabriz', latitude: 38.08, longitude: 46.2919 },
    ],
    sourceUrls: [iranicaTravel],
    confidence: 'schematic-connection',
  },
  {
    id: 'via-regia-frankfurt-leipzig',
    name: 'Via Regia: Frankfurt–Erfurt–Leipzig',
    period: [1500, 1700],
    mode: 'caravan',
    goods: ['Metalle', 'Textilien', 'Salz', 'Agrarwaren'],
    stops: [
      { id: 'frankfurt', name: 'Frankfurt am Main', latitude: 50.1109, longitude: 8.6821 },
      { id: 'erfurt', name: 'Erfurt', latitude: 50.9848, longitude: 11.0299 },
      { id: 'naumburg', name: 'Naumburg', latitude: 51.152, longitude: 11.809 },
      { id: 'leipzig', name: 'Leipzig', latitude: 51.3397, longitude: 12.3731 },
    ],
    sourceUrls: ['https://reise.isgv.de/reisen/'],
    confidence: 'documented-corridor',
  },
];
