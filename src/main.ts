import { inlandCorridorFor } from './data/inland-waterways';
import { historicalPorts } from './data/ports';
import type { HistoricalPort } from './data/ports';
import { mountGlobe } from './render/globe';
import { mountGame } from './ui/game';
import './ui/styles.css';

const canvas = document.querySelector<HTMLCanvasElement>('#world-canvas');
const viewport = document.querySelector<HTMLElement>('.world-viewport');
const worldLabels = document.querySelector<HTMLElement>('#world-labels');
const mapStatus = document.querySelector<HTMLElement>('#world-error');
const picker = document.querySelector<HTMLSelectElement>('#port-picker');
const detail = document.querySelector<HTMLElement>('.port-detail');
const portSource = document.querySelector<HTMLAnchorElement>('#port-source');
const harborPanel = document.querySelector<HTMLDetailsElement>('#harbor-panel');
const selectedSummary = document.querySelector('#active-port');
const zoomIn = document.querySelector<HTMLButtonElement>('#zoom-in');
const zoomOut = document.querySelector<HTMLButtonElement>('#zoom-out');
const resetView = document.querySelector<HTMLButtonElement>('#reset-view');
const focusPort = document.querySelector<HTMLButtonElement>('#focus-port');
const shipPreview = document.querySelector<HTMLButtonElement>('#ship-preview');
const scale = document.querySelector<HTMLElement>('#map-scale');
const shipCaption = document.querySelector<HTMLElement>('#ship-caption');
const detailStatus = document.querySelector<HTMLElement>('#detail-status');

if (canvas && viewport && worldLabels && mapStatus && picker && detail && portSource
    && harborPanel && zoomIn && zoomOut && resetView && focusPort && shipPreview && scale && shipCaption && detailStatus) {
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
  const wideScreen = window.matchMedia('(min-width: 53rem)');
  harborPanel.open = wideScreen.matches;

  const selectMarket = mountGame(id => portById.get(id)?.name ?? id, id => {
    const port = portById.get(id);
    if (port) {
      displayPort(port, 280);
      harborPanel.open = true;
    }
  });

  const displayPort = (port: HistoricalPort, spanKm?: number): void => {
    selected = port;
    selectMarket(port.id);
    picker.value = port.id;
    if (selectedSummary) selectedSummary.textContent = port.name;
    if (title) title.textContent = port.name;
    if (region) region.textContent = port.region;
    const corridor = inlandCorridorFor(port.id);
    if (water) water.textContent = corridor
      ? `${port.waterAccess}. Binnenhafen für flachgehende Flussboote.`
      : port.waterAccess;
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
    globe?.select(port, spanKm);
  };

  if (selected) displayPort(selected);
  picker.disabled = historicalPorts.length === 0;
  picker.addEventListener('change', () => {
    const port = portById.get(picker.value);
    if (port) displayPort(port, 280);
  });
  zoomIn.addEventListener('click', () => globe?.zoom(0.65));
  zoomOut.addEventListener('click', () => globe?.zoom(1 / 0.65));
  resetView.addEventListener('click', () => globe?.reset());
  focusPort.addEventListener('click', () => {
    if (selected) globe?.select(selected, 52);
    if (!wideScreen.matches) harborPanel.open = false;
    viewport.focus({ preventScroll: true });
  });
  shipPreview.addEventListener('click', () => {
    globe?.showShip();
    harborPanel.open = false;
    viewport.focus({ preventScroll: true });
  });

  const updateAvailability = (message?: string): void => {
    const unavailable = message !== undefined;
    mapStatus.textContent = message ?? '';
    mapStatus.hidden = !unavailable;
    canvas.hidden = unavailable;
    worldLabels.hidden = unavailable;
    scale.hidden = unavailable;
    if (unavailable) {
      shipCaption.hidden = true;
      detailStatus.hidden = true;
    }
    for (const control of [zoomIn, zoomOut, resetView, focusPort, shipPreview]) control.disabled = unavailable;
  };

  updateAvailability('Die Weltkarte wird geladen.');
  void mountGlobe({
    canvas, viewport, labels: worldLabels,
    ports: historicalPorts,
    selectedId: selected?.id ?? '',
    onSelect: (port) => {
      displayPort(port);
      harborPanel.open = true;
    },
    onAvailability: updateAvailability,
    onView: (spanKm, previewVisible, message) => {
      const pixelsPerKm = Math.min(viewport.clientWidth, viewport.clientHeight) / spanKm;
      const limitKm = 105 / pixelsPerKm;
      const decade = 10 ** Math.floor(Math.log10(limitKm));
      const segmentKm = ([5, 2, 1].find((multiple) => multiple * decade <= limitKm) ?? 1) * decade;
      const length = segmentKm >= 1 ? `${numberFormat.format(segmentKm)} km`
        : `${numberFormat.format(segmentKm * 1000)} m`;
      scale.style.width = `${segmentKm * pixelsPerKm}px`;
      if (scale.textContent !== length) scale.textContent = length;
      shipCaption.hidden = !previewVisible;
      if (detailStatus.textContent !== (message ?? '')) detailStatus.textContent = message ?? '';
      detailStatus.hidden = !message;
    },
  }).then((view) => {
    globe = view;
    if (selected) globe?.select(selected, selected.id !== 'amsterdam' ? 280 : undefined);
  }).catch(() => {
    updateAvailability('Die Weltkarte konnte nicht gestartet werden. Die Hafenliste bleibt verfügbar.');
  });
}
