import { goodIds, goods, marketRules } from '../data/economy';
import type { GoodId } from '../data/economy';
import { coverageDays, marketOffer, maximumTrade, nextLotPrice, quoteTrade, soldCostCents, storageRoom } from '../sim/market';
import { playerId } from '../sim/model';
import type { Command, CommandResult, Failure, GameView, TradeRequest } from '../sim/model';
import { connectionsFrom } from '../sim/simulation';
import { cash, cells, days, gameElement, readLots, tons } from './game-format';
import { renderHistory } from './market-history';

export const failureText: Record<Failure, string> = {
  actor: 'Dieser Akteur darf das Schiff nicht steuern.', ship: 'Dieses Schiff ist nicht verfügbar.',
  port: 'Hafen nicht verfügbar.', good: 'Ware nicht verfügbar.', away: 'Das Schiff liegt nicht in diesem Hafen.',
  amount: 'Gib eine positive Menge in Schritten von 0,1 t ein.', stock: 'Der Hafen hat nicht genug Ware.',
  cargo: 'Es ist nicht genug Ware an Bord.', capacity: 'Der freie Frachtraum reicht nicht aus.',
  cash: 'Das Bargeld reicht nicht aus.', marketSpace: 'Der Markt hat nicht genug freien Lagerplatz.',
  marketCash: 'Die Marktkasse reicht für diese Menge nicht aus.', price: 'Das Angebot hat sich geändert. Prüfe die neue Quote und bestätige erneut.',
  route: 'Von diesem Hafen gibt es keine solche P02-Verbindung.', sailing: 'Die Fortuna ist bereits unterwegs.',
  speed: 'Diese Geschwindigkeit ist nicht verfügbar.', overflow: 'Die Buchung überschreitet den zulässigen Wertebereich.',
  command: 'Diese Aktion ist nicht verfügbar.',
};

export function mountMarketPanel(
  read: () => GameView, send: (command: Command) => CommandResult, portName: (id: string) => string,
) {
  const dialog = gameElement<HTMLDialogElement>('market-dialog');
  const body = gameElement<HTMLTableSectionElement>('market-goods');
  const side = gameElement<HTMLSelectElement>('trade-side');
  const sort = gameElement<HTMLSelectElement>('goods-sort');
  const filter = gameElement<HTMLSelectElement>('goods-filter');
  const amount = gameElement<HTMLInputElement>('trade-amount');
  const max = gameElement<HTMLButtonElement>('trade-max');
  const confirm = gameElement<HTMLButtonElement>('trade-confirm');
  const feedback = gameElement('trade-message');
  const comparison = gameElement<HTMLSelectElement>('comparison-port');
  const comparisonPanel = gameElement<HTMLDetailsElement>('comparison-panel');
  const historyPanel = gameElement<HTMLDetailsElement>('history-panel');
  const financePanel = gameElement<HTMLDetailsElement>('finance-panel');
  const period = gameElement<HTMLSelectElement>('market-period');
  let goodId: GoodId = 'textiles';
  let portId = 'amsterdam';
  let confirmed: Extract<Command, { limitCents: number }> | undefined;
  let submitting = false;
  const rows = new Map<GoodId, HTMLTableRowElement>();
  const emptyRow = body.insertRow();
  const emptyCell = emptyRow.insertCell();
  emptyCell.colSpan = 6;
  emptyCell.textContent = 'Keine Waren für diesen Filter.';

  for (const id of goodIds) {
    const row = body.insertRow();
    const label = document.createElement('th');
    label.scope = 'row';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = goods[id].name;
    button.addEventListener('click', () => {
      if (goodId !== id) amount.value = '0,1';
      goodId = id;
      feedback.textContent = '';
      refresh();
    });
    label.append(button);
    row.append(label);
    cells(row, ['', '', '', '', '']);
    rows.set(id, row);
  }

  const request = (): TradeRequest => ({
    type: side.value === 'sell' ? 'sell' : 'buy',
    shipId: read().ship.id, portId, goodId, lots: readLots(amount.value) ?? 0,
  });

  function refresh(): void {
    if (!dialog.open) return;
    const state = read();
    const port = state.markets[portId]!;
    const local = state.ship.location.kind === 'docked' && state.ship.location.portId === portId;
    gameElement('market-title').textContent = `Markt · ${portName(portId)}`;
    gameElement('market-access').textContent = local ? 'Die Fortuna liegt im Hafen.'
      : 'Markt ansehen — Schiff nicht vor Ort. Handel nur am Liegeplatz der Fortuna.';
    const view = goodIds.map(id => ({
      id, coverage: coverageDays(port.goods[id]),
      buy: nextLotPrice(port, id, 'buy'), sell: nextLotPrice(port, id, 'sell'),
    }));
    const order = sort.value;
    view.sort((a, b) => {
      if (order === 'buy' || order === 'sell' || order === 'coverage') {
        const first = a[order] ?? Infinity;
        const second = b[order] ?? Infinity;
        if (first !== second) return first - second;
      }
      return goods[a.id].name.localeCompare(goods[b.id].name, 'de');
    });
    let cursor = body.firstElementChild;
    let visible = 0;
    for (const item of view) {
      const row = rows.get(item.id)!;
      const good = port.goods[item.id];
      const cargo = state.ship.cargo[item.id];
      const scarce = item.coverage !== null && item.coverage < marketRules.scarceDays;
      const coverage = item.coverage === null ? 'Kein regelmäßiger Bedarf'
        : `${days(item.coverage)} · ${scarce ? 'knapp' : item.coverage < marketRules.goodDays ? 'ausreichend' : 'gut versorgt'}`;
      const values = [tons(good.stockLots), tons(cargo.lots), item.buy === null ? 'Ausverkauft' : cash(item.buy),
        item.sell === null ? (storageRoom(good) ? 'Marktkasse zu klein' : 'Marktlager voll') : cash(item.sell), coverage];
      values.forEach((value, index) => {
        const cell = row.cells[index + 1]!;
        if (cell.textContent !== value) cell.textContent = value;
      });
      row.hidden = (filter.value === 'cargo' && !cargo.lots) || (filter.value === 'scarce' && !scarce);
      if (!row.hidden) visible++;
      row.querySelector('button')!.setAttribute('aria-pressed', String(item.id === goodId));
      if (row === cursor) cursor = cursor.nextElementSibling;
      else {
        const active = row.contains(document.activeElement) ? document.activeElement as HTMLElement : null;
        body.insertBefore(row, cursor);
        active?.focus({ preventScroll: true });
      }
    }
    emptyRow.hidden = visible > 0;
    renderQuote();
    if (historyPanel.open) renderHistory(port.goods[goodId].history, Number(period.value));
    if (financePanel.open) renderFinances(state);
  }

  function renderQuote(): void {
    const state = read();
    const trade = request();
    const maximum = maximumTrade(state, trade, playerId);
    const quote = quoteTrade(state, trade, playerId);
    const buying = trade.type === 'buy';
    const verb = buying ? 'Kaufen' : 'Verkaufen';
    const port = state.markets[portId]!;
    gameElement('trade-title').textContent = goods[goodId].name;
    gameElement('trade-limit').textContent = buying ? `Maximaler Einkauf: ${tons(maximum)}.`
      : `Maximaler Verkauf: ${tons(maximum)}. Freies Marktlager: ${tons(storageRoom(port.goods[goodId]))}. Marktkasse: ${cash(port.cashCents)}.`;
    max.disabled = !maximum;
    confirm.disabled = !quote.ok || submitting;
    confirmed = undefined;
    if (quote.ok) {
      const { totalCents, lots, cashAfterCents, cargoAfterLots, profitCents } = quote.quote;
      confirmed = { ...trade, limitCents: totalCents };
      confirm.textContent = `${verb} für ${cash(totalCents)}`;
      gameElement('trade-quote').textContent = `${tons(lots)} · Ø ${cash(totalCents / lots)} je 100 kg · Gesamt ${cash(totalCents)} · Danach Kasse ${cash(cashAfterCents)}, Ladung ${tons(cargoAfterLots)}${buying ? '' : ` · Handelsgewinn ${cash(profitCents)}`}.`;
    } else {
      confirm.textContent = verb;
      gameElement('trade-quote').textContent = failureText[quote.reason];
    }
    if (comparisonPanel.open) renderComparison(state, trade);
  }

  function renderComparison(state: GameView, trade: TradeRequest): void {
    const location = state.ship.location;
    const routes = location.kind === 'docked' && location.portId === portId ? connectionsFrom(portId) : [];
    const key = routes.map(route => route.to).join(',');
    if (comparison.dataset.routes !== key) {
      comparison.dataset.routes = key;
      comparison.replaceChildren(...routes.map(route => new Option(portName(route.to), route.to)));
    }
    comparison.disabled = !routes.length;
    const route = routes.find(candidate => candidate.to === comparison.value);
    const target = gameElement('comparison-result');
    if (!route || !trade.lots) {
      target.textContent = 'Schätzung bei heutigen Preisen · Nicht verfügbar. Wähle am eigenen Liegeplatz eine gültige Menge und ein erreichbares Ziel.';
      return;
    }
    const cargo = state.ship.cargo[goodId];
    const loadedLots = Math.min(cargo.lots, trade.lots);
    const toBuy = trade.lots - loadedLots;
    const purchase = toBuy ? quoteTrade(state, { ...trade, type: 'buy', lots: toBuy }, playerId) : null;
    const offer = marketOffer(state, route.to, goodId, trade.lots);
    const purchaseCents = purchase?.ok ? purchase.quote.totalCents : 0;
    if ((purchase && !purchase.ok) || !offer.ok || state.player.cashCents - purchaseCents < route.costCents) {
      const reason = purchase && !purchase.ok ? purchase.reason : !offer.ok ? offer.reason : 'cash';
      target.textContent = `Schätzung bei heutigen Preisen · Nicht verfügbar. ${failureText[reason]}`;
      return;
    }
    const basis = loadedLots ? soldCostCents(cargo, loadedLots) : 0;
    const gross = offer.totalCents - purchaseCents - basis;
    target.textContent = `Schätzung bei heutigen Preisen · Zielerlös ${cash(offer.totalCents)} · Einkauf ${cash(purchaseCents)} · Kostenbasis an Bord ${cash(basis)} · Fahrt ${cash(route.costCents)} · Brutto ${cash(gross)} · Netto ${cash(gross - route.costCents)}. Angebot und Preise können sich während der Reise ändern.`;
  }

  function renderFinances(state: GameView): void {
    const { player, ship } = state;
    const location = ship.location;
    const reference = location.kind === 'docked' ? location.portId : location.from;
    let estimated = 0;
    let bookValue = 0;
    for (const id of goodIds) {
      const cargo = ship.cargo[id];
      if (!cargo.lots) continue;
      const offer = marketOffer(state, reference, id, cargo.lots);
      if (offer.ok) estimated += offer.totalCents;
      else bookValue += cargo.costCents;
    }
    const referenceLabel = location.kind === 'sailing' ? 'letzter Hafen' : 'Liegeplatz';
    const figures: [string, string][] = [
      ['Bargeld', cash(player.cashCents)], ['Einkäufe', cash(player.purchasesCents)], ['Verkaufserlöse', cash(player.salesCents)],
      ['Realisierter Handelsgewinn', cash(player.profitCents)], ['Reisekosten', cash(player.travelCents)],
      ['Netto-Cashflow', cash(player.salesCents - player.purchasesCents - player.travelCents)],
      [`Geschätzter Frachtwert · ${referenceLabel} ${portName(reference)}`, cash(estimated + bookValue)],
    ];
    if (bookValue) figures.push(['Davon Buchwert ohne vollständiges Absatzangebot', cash(bookValue)]);
    gameElement('game-finances').replaceChildren(...figures.flatMap(([label, value]) => {
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = label;
      description.textContent = value;
      return [term, description];
    }));
  }

  confirm.addEventListener('click', () => {
    if (!confirmed || submitting) return;
    submitting = true;
    confirm.disabled = true;
    const command = confirmed;
    confirmed = undefined;
    const result = send(command);
    submitting = false;
    const event = result.ok ? result.events[0] : undefined;
    if (event?.kind === 'buy' || event?.kind === 'sell') {
      feedback.textContent = `${tons(event.lots)} ${goods[event.goodId].name} für ${cash(event.cents)} ${event.kind === 'buy' ? 'gekauft' : 'verkauft'}.`;
    } else if (!result.ok) {
      feedback.textContent = `${failureText[result.reason]}${result.quote ? ` Neue Quote: ${cash(result.quote.totalCents)}.` : ''}`;
    }
    renderQuote();
  });
  max.addEventListener('click', () => {
    const lots = maximumTrade(read(), request(), playerId);
    if (!lots) return;
    amount.value = (lots / 10).toFixed(1).replace('.', ',');
    feedback.textContent = '';
    renderQuote();
  });
  for (const control of [amount, side, comparison]) {
    control.addEventListener(control === amount ? 'input' : 'change', () => {
      feedback.textContent = '';
      renderQuote();
    });
  }
  for (const control of [sort, filter, period]) control.addEventListener('change', refresh);
  for (const panel of [historyPanel, comparisonPanel, financePanel]) panel.addEventListener('toggle', refresh);

  gameElement('open-market').addEventListener('click', () => {
    feedback.textContent = '';
    dialog.showModal();
    refresh();
  });
  return {
    select(id: string) {
      portId = id;
      refresh();
    },
    refresh,
  };
}
