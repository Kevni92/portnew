import { goods, hoursPerDay, speeds } from '../data/economy';
import { calendarDate } from '../runtime/clock';
import { startLocalGame } from '../runtime/local';
import { cargoLots } from '../sim/market';
import type { GameEvent, GameView } from '../sim/model';
import { connectionsFrom } from '../sim/simulation';
import { cash, gameElement, stamp, tons } from './game-format';
import { failureText, mountMarketPanel } from './market-panel';

export function mountGame(portName: (id: string) => string, selectPort: (id: string) => void) {
  const time = gameElement<HTMLTimeElement>('game-date');
  const money = gameElement('player-cash');
  const locationLabel = gameElement('ship-location');
  const crossing = gameElement<HTMLDialogElement>('crossing-dialog');
  const crossingPort = gameElement<HTMLSelectElement>('crossing-port');
  const crossingButton = gameElement<HTMLButtonElement>('plan-crossing');
  const confirm = gameElement<HTMLButtonElement>('confirm-crossing');
  const log = gameElement('game-log');
  const latest = gameElement('game-event');
  const runtime = startLocalGame(render);
  const market = mountMarketPanel(runtime.read, runtime.dispatch, portName);
  const speedButtons = speeds.map(speed => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = speed ? `${speed}x` : 'Pause';
    button.addEventListener('click', () => runtime.dispatch({ type: 'speed', speed }));
    return button;
  });
  gameElement('game-speeds').append(...speedButtons);
  let renderedEvents = -1;
  let renderedDay = -1;

  function render(state: GameView): void {
    const { clock, ship } = state;
    const location = ship.location;
    time.textContent = stamp(clock.hour);
    time.dateTime = calendarDate(clock.hour).toISOString();
    money.textContent = cash(state.player.cashCents);
    speedButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(clock.speed === speeds[index])));
    locationLabel.textContent = location.kind === 'docked'
      ? `${ship.type} · Im Hafen: ${portName(location.portId)}`
      : `${ship.type} · Unterwegs nach ${portName(location.to)} · noch ${location.remainingHours} h`;
    gameElement('ship-cargo').textContent = `Ladung ${tons(cargoLots(ship.cargo)).replace(' t', '')} / ${tons(ship.capacityLots)} · ${ship.crew} Crew`;
    const available = location.kind === 'docked' && !!connectionsFrom(location.portId).length;
    crossingButton.disabled = !available;
    const explanation = gameElement('crossing-availability');
    explanation.hidden = available;
    explanation.textContent = location.kind === 'sailing' ? `Ankunft ${stamp(location.arrivalHour)}` : 'Hier gibt es keine P02-Überfahrt.';
    const day = Math.floor(clock.hour / hoursPerDay);
    if (renderedDay !== day || renderedEvents !== state.events.length) market.refresh();
    if (renderedEvents !== state.events.length) {
      const event = state.events.at(-1);
      if (event) latest.textContent = eventText(event);
      log.replaceChildren(...state.events.slice(-8).reverse().map(entry => {
        const item = document.createElement('li');
        item.textContent = `${stamp(entry.hour)} · ${eventText(entry)}`;
        return item;
      }));
      if (!event) {
        const item = document.createElement('li');
        item.textContent = 'Noch keine Handels- oder Reiseereignisse.';
        log.append(item);
      }
    }
    renderedDay = day;
    renderedEvents = state.events.length;
    if (crossing.open) renderCrossing();
  }

  function eventText(event: GameEvent): string {
    if (event.kind === 'arrival') return `Fortuna ist in ${portName(event.portId)} angekommen.`;
    if (event.kind === 'departure') {
      return `Aus ${portName(event.from)} nach ${portName(event.portId)} abgelegt · ${cash(event.cents)} bezahlt.`;
    }
    return `${tons(event.lots)} ${goods[event.goodId].name} in ${portName(event.portId)} für ${cash(event.cents)} ${event.kind === 'buy' ? 'gekauft' : 'verkauft'}.`;
  }

  function renderCrossing(): void {
    const state = runtime.read();
    const location = state.ship.location;
    const route = location.kind === 'docked' ? connectionsFrom(location.portId).find(item => item.to === crossingPort.value) : undefined;
    confirm.disabled = !route || state.player.cashCents < route.costCents;
    gameElement('crossing-summary').textContent = route
      ? `${route.days} ${route.days === 1 ? 'Tag' : 'Tage'} · Kosten ${cash(route.costCents)} · Ankunft ${stamp(state.clock.hour + route.hours)}.${confirm.disabled ? ' Das Bargeld reicht nicht aus.' : ''}`
      : 'Keine Überfahrt verfügbar.';
    gameElement('crossing-pause').hidden = state.clock.speed !== 0;
  }

  crossingButton.addEventListener('click', () => {
    const location = runtime.read().ship.location;
    if (location.kind !== 'docked') return;
    crossingPort.replaceChildren(...connectionsFrom(location.portId).map(route => new Option(portName(route.to), route.to)));
    gameElement('crossing-message').textContent = '';
    crossing.showModal();
    renderCrossing();
  });
  crossingPort.addEventListener('change', renderCrossing);
  confirm.addEventListener('click', () => {
    const result = runtime.dispatch({ type: 'depart', shipId: runtime.read().ship.id, to: crossingPort.value });
    if (result.ok) {
      crossing.close();
      gameElement('player-ship').focus({ preventScroll: true });
    } else gameElement('crossing-message').textContent = failureText[result.reason];
  });
  gameElement('player-ship').addEventListener('click', () => {
    const location = runtime.read().ship.location;
    selectPort(location.kind === 'docked' ? location.portId : location.from);
  });
  for (const close of document.querySelectorAll<HTMLButtonElement>('[data-close-dialog]')) {
    close.addEventListener('click', () => close.closest('dialog')?.close());
  }
  render(runtime.read());
  return market.select;
}
