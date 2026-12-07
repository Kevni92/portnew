import { historicalPorts } from './data/ports';
import type { HistoricalPort } from './data/ports';
import { mountGlobe } from './render/globe';
import './ui/styles.css';

const canvas = document.querySelector<HTMLCanvasElement>('#world-canvas');
const viewport = document.querySelector<HTMLElement>('.world-viewport');
const worldLabels = document.querySelector<HTMLElement>('#world-labels');
const mapStatus = document.querySelector<HTMLElement>('#world-error');
const picker = document.querySelector<HTMLSelectElement>('#port-picker');
const detail = document.querySelector<HTMLElement>('.port-detail');
const portSource = document.querySelector<HTMLAnchorElement>('#port-source');
const zoomIn = document.querySelector<HTMLButtonElement>('#zoom-in');
const zoomOut = document.querySelector<HTMLButtonElement>('#zoom-out');
const resetView = document.querySelector<HTMLButtonElement>('#reset-view');

if (canvas && viewport && worldLabels && mapStatus && picker && detail && portSource && zoomIn && zoomOut && resetView) {
  const title = document.querySelector('#port-title');
  const region = document.querySelector('#port-region');
  const water = document.querySelector('#port-water');
  const area = document.querySelector('#port-area');
  const hinterland = document.querySelector('#port-hinterland');
  const climate = document.querySelector('#port-climate');
  const coordinates = document.querySelector('#port-coordinates');

  const portById = new Map(historicalPorts.map((port) => [port.id, port]));
  const groups = new Map<string, HTMLOptGroupElement>();
  const numberFormat = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
  for (const port of [...historicalPorts].sort((a, b) => a.name.localeCompare(b.name, 'de'))) {
    let group = groups.get(port.region);
    if (!group) {
      group = document.createElement('optgroup');
      group.label = port.region;
      groups.set(port.region, group);
    }
    group.append(new Option(port.name, port.id));
  }
  picker.append(...groups.values());

  let globe: Awaited<ReturnType<typeof mountGlobe>>;
  let selected = portById.get('amsterdam') ?? historicalPorts[0];

  const displayPort = (port: HistoricalPort, center = false): void => {
    selected = port;
    picker.value = port.id;
    if (title) title.textContent = port.name;
    if (region) region.textContent = port.region;
    if (water) water.textContent = port.waterAccess;
    if (area) area.textContent = port.tradeArea;
    if (hinterland) hinterland.textContent = port.hinterland;
    if (climate) climate.textContent = port.climate;
    if (coordinates) {
      const latitude = `${numberFormat.format(Math.abs(port.latitude))}° ${port.latitude >= 0 ? 'N' : 'S'}`;
      const longitude = `${numberFormat.format(Math.abs(port.longitude))}° ${port.longitude >= 0 ? 'O' : 'W'}`;
      coordinates.textContent = `${latitude} · ${longitude}`;
    }
    portSource.href = port.sourceUrl;
    detail.hidden = false;
    globe?.select(port, center);
  };

  if (selected) displayPort(selected);
  picker.disabled = historicalPorts.length === 0;
  picker.addEventListener('change', () => {
    const port = portById.get(picker.value);
    if (port) displayPort(port, true);
  });
  zoomIn.addEventListener('click', () => globe?.zoom(0.82));
  zoomOut.addEventListener('click', () => globe?.zoom(1.22));
  resetView.addEventListener('click', () => globe?.reset());

  const updateAvailability = (message?: string): void => {
    const unavailable = message !== undefined;
    mapStatus.textContent = message ?? '';
    mapStatus.hidden = !unavailable;
    canvas.hidden = unavailable;
    worldLabels.hidden = unavailable;
    zoomIn.disabled = unavailable;
    zoomOut.disabled = unavailable;
    resetView.disabled = unavailable;
  };

  updateAvailability('Die Weltkarte wird geladen.');
  void mountGlobe({
    canvas, viewport, labels: worldLabels,
    ports: historicalPorts,
    selectedId: selected?.id ?? '',
    onSelect: displayPort,
    onAvailability: updateAvailability,
  }).then((view) => {
    globe = view;
    if (selected) globe?.select(selected, selected.id !== 'amsterdam');
  }).catch(() => {
    updateAvailability('Die Weltkarte konnte nicht gestartet werden. Die Hafenliste bleibt verfügbar.');
  });
}
