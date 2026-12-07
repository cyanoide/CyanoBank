// Écrans : Résumé, Calendrier, Opérations, Abonnements.
import { h, money, moneyShort, signed, fmtDate, segmented } from './ui.js';
import { icon, CATEGORIES } from './icons.js';
import { CYCLES, iso, toDate, today, addDays, addMonth, monthRange, daysInMonth, occurrences, nextOccurrence } from './dates.js';
import { editEntry, addMenu, addSalary } from './forms.js';
import { convert, known, baseCurrency } from './currency.js';
import { state, refresh } from './state.js';

const monthName = ({ y, m }) => fmtDate(new Date(y, m, 1), { month: 'long', year: 'numeric' });
// Les totaux sont toujours convertis dans la monnaie choisie dans les réglages.
const sum = list => list.reduce((t, x) => t + convert(x.amount, x.currency), 0);

/** Opérations réelles + échéances d'abonnements d'une période. */
export function entries(from, to) {
  const { transactions, subscriptions } = state.data;
  return [
    ...transactions.filter(t => t.date >= from && t.date <= to).map(t => ({ ...t, label: t.title, row: t, type: 'transaction' })),
    ...subscriptions.flatMap(s => occurrences(s, from, to).map(date => ({ ...s, date, label: s.name, row: s, type: 'subscription' }))),
  ].sort((a, b) => a.date.localeCompare(b.date) || a.label.localeCompare(b.label));
}

const isActive = s => nextOccurrence(s) !== null;
const monthlyCost = subs => subs.filter(s => s.kind === 'expense' && isActive(s))
  .reduce((t, s) => t + convert(s.amount, s.currency) * CYCLES[s.cycle].perMonth, 0);

function row(e, subtitle) {
  return h('button', { type: 'button', class: 'row', onclick: () => editEntry(e.type, e.row) },
    icon(e.icon, e.color),
    h('span', { class: 'grow' },
      h('strong', {}, e.label),
      h('small', {}, subtitle ?? [e.category, e.type === 'subscription' ? (e.kind === 'income' ? 'Récurrent' : 'Abonnement') : null].filter(Boolean).join(' · '))),
    h('span', { class: 'amounts' },
      h('span', { class: `value ${e.kind}` }, signed(e.amount, e.kind, known(e.currency))),
      known(e.currency) !== baseCurrency() && h('small', {}, `≈ ${money(convert(e.amount, e.currency))}`)));
}

const group = (items, empty) => h('div', { class: 'group' }, items.length ? items : h('p', { class: 'empty' }, empty));

const go = n => { state.month = addMonth(state.month, n); state.day = null; refresh(); };

/** Balayage horizontal : mois suivant / précédent. */
function swipeMonths(el) {
  let x = null, y = 0;
  el.addEventListener('touchstart', e => { x = e.touches.length === 1 ? e.touches[0].clientX : null; y = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', e => {
    if (x === null) return;
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) go(dx < 0 ? 1 : -1);
  });
  return el;
}

function monthNav() {
  return h('div', { class: 'month-nav' },
    h('button', { class: 'round', onclick: () => go(-1), 'aria-label': 'Mois précédent' }, '‹'),
    h('button', {
      class: 'month-label', title: 'Revenir à aujourd’hui',
      onclick: () => { const n = new Date(); state.month = { y: n.getFullYear(), m: n.getMonth() }; state.day = null; refresh(); },
    }, monthName(state.month)),
    h('button', { class: 'round', onclick: () => go(1), 'aria-label': 'Mois suivant' }, '›'));
}

const stat = (label, value, cls = '') => h('div', { class: 'card stat' }, h('small', {}, label), h('strong', { class: cls }, value));

function history() {
  const months = [-5, -4, -3, -2, -1, 0].map(n => {
    const month = addMonth(state.month, n);
    const list = entries(...monthRange(month));
    return { month, income: sum(list.filter(e => e.kind === 'income')), expense: sum(list.filter(e => e.kind === 'expense')) };
  });
  const max = Math.max(1, ...months.flatMap(m => [m.income, m.expense]));
  const bar = (value, cls, label) => h('i', { class: cls, style: `height:${(value / max) * 100}%`, title: `${label} : ${money(value)}` });
  return h('div', { class: 'card' },
    h('div', { class: 'legend' }, h('span', { class: 'income' }, 'Entrées'), h('span', { class: 'expense' }, 'Dépenses')),
    h('div', { class: 'bars' }, months.map(m => {
      const name = fmtDate(new Date(m.month.y, m.month.m, 1), { month: 'short' });
      return h('div', { 'aria-label': `${monthName(m.month)} : entrées ${money(m.income)}, dépenses ${money(m.expense)}` },
        h('div', {}, bar(m.income, 'income', `Entrées ${name}`), bar(m.expense, 'expense', `Dépenses ${name}`)),
        h('small', {}, name));
    })));
}

export function home() {
  const list = entries(...monthRange(state.month));
  const income = sum(list.filter(e => e.kind === 'income'));
  const expense = sum(list.filter(e => e.kind === 'expense'));
  const upcoming = entries(today(), addDays(today(), 30)).filter(e => e.type === 'subscription').slice(0, 6);

  const byCategory = CATEGORIES.map(c => ({ ...c, total: sum(list.filter(e => e.kind === 'expense' && (e.category || 'Autre') === c.name)) }))
    .filter(c => c.total > 0).sort((a, b) => b.total - a.total);

  return [
    monthNav(),
    h('div', { class: 'card hero' },
      h('small', {}, 'Solde du mois (prévu, abonnements inclus)'),
      h('strong', {}, money(income - expense))),
    h('div', { class: 'stats' },
      stat('Entrées', money(income), 'income'),
      stat('Dépenses', money(expense), 'expense'),
      stat('Abonnements / mois', money(monthlyCost(state.data.subscriptions)))),
    h('div', { class: 'columns' },
      h('section', {},
        h('h2', {}, 'Prochaines échéances'),
        group(upcoming.map(e => row(e, fmtDate(toDate(e.date), { weekday: 'short', day: 'numeric', month: 'long' }))), 'Rien dans les 30 prochains jours.')),
      h('section', {},
        h('h2', {}, 'Dépenses par catégorie'),
        group(byCategory.map(c => h('div', { class: 'row' },
          icon(c.icon, c.color, 32),
          h('span', { class: 'grow' }, h('strong', {}, c.name),
            h('span', { class: 'meter' }, h('i', { style: `width:${(c.total / byCategory[0].total) * 100}%;background:${c.color}` }))),
          h('span', { class: 'value' }, money(c.total)))), 'Aucune dépense ce mois-ci.'))),
    h('h2', {}, '6 derniers mois'),
    history(),
  ];
}

export function calendar() {
  const { y, m } = state.month;
  const list = entries(...monthRange(state.month));
  const byDay = Map.groupBy ? Map.groupBy(list, e => e.date) : list.reduce((map, e) => map.set(e.date, [...(map.get(e.date) || []), e]), new Map());
  const now = today();
  const selected = state.day || (now.startsWith(iso(y, m, 1).slice(0, 7)) ? now : iso(y, m, 1));
  const lead = (new Date(y, m, 1).getDay() + 6) % 7; // semaine commençant le lundi

  const cells = [
    ...['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(d => h('div', { class: 'dow' }, d)),
    ...Array.from({ length: lead }, () => h('div', { class: 'blank' })),
    ...Array.from({ length: daysInMonth(y, m) }, (_, i) => {
      const date = iso(y, m, i + 1);
      const items = byDay.get(date) || [];
      // Les abonnements d'abord : c'est le sujet de cette vue.
      const subs = items.filter(e => e.type === 'subscription');
      const shown = subs.slice(0, subs.length > 3 ? 2 : 3);
      return h('button', {
        type: 'button',
        class: ['day', date === now && 'today', date === selected && 'selected'].filter(Boolean).join(' '),
        'aria-label': `${fmtDate(toDate(date), { day: 'numeric', month: 'long' })}, ${items.length} élément(s)`,
        onclick: () => { state.day = date; refresh(); },
      },
        h('span', { class: 'num' }, i + 1),
        h('span', { class: 'day-icons' },
          shown.map(e => icon(e.icon, e.color, 26)),
          subs.length > shown.length && h('em', {}, `+${subs.length - shown.length}`)),
        items.length > subs.length && h('span', { class: 'dot', title: 'Opérations ce jour' }),
        subs.length > 0 && (subs.some(e => e.kind === 'expense')
          ? h('span', { class: 'day-total' }, moneyShort(sum(subs.filter(e => e.kind === 'expense'))))
          : h('span', { class: 'day-total income' }, `+${moneyShort(sum(subs))}`)));
    }),
  ];

  const dayItems = byDay.get(selected) || [];
  const subsTotal = sum(list.filter(e => e.type === 'subscription' && e.kind === 'expense'));
  return [
    monthNav(),
    h('p', { class: 'caption' }, `Abonnements prélevés ce mois : ${money(subsTotal)}`),
    h('div', { class: 'calendar-layout' },
      swipeMonths(h('div', { class: 'card calendar' }, cells)),
      h('section', {},
        h('h2', {}, fmtDate(toDate(selected), { weekday: 'long', day: 'numeric', month: 'long' })),
        group(dayItems.map(e => row(e)), 'Rien ce jour-là.'),
        h('button', { class: 'primary', onclick: () => editEntry('subscription', {}, { start_date: selected }) }, '+ Abonnement ce jour'),
        h('button', { class: 'secondary', onclick: () => addMenu({ date: selected }) }, '+ Dépense ou entrée'))),
  ];
}

const filter = { kind: 'all', query: '', allMonths: false };

export function operations() {
  const results = h('div', {});
  const draw = () => {
    const q = filter.query.trim().toLowerCase();
    const [from, to] = filter.allMonths ? ['0000-01-01', '9999-12-31'] : monthRange(state.month);
    const list = state.data.transactions
      .filter(t => t.date >= from && t.date <= to)
      .filter(t => filter.kind === 'all' || t.kind === filter.kind)
      .filter(t => !q || `${t.title} ${t.category} ${t.note || ''}`.toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date) || String(b.created_at).localeCompare(String(a.created_at)));
    const days = [...new Set(list.map(t => t.date))];
    results.replaceChildren(...(days.length ? days.flatMap(date => [
      h('h2', {}, fmtDate(toDate(date), { weekday: 'long', day: 'numeric', month: 'long', ...(filter.allMonths && { year: 'numeric' }) })),
      group(list.filter(t => t.date === date).map(t => row({ ...t, label: t.title, row: t, type: 'transaction' }))),
    ]) : [group([], 'Aucune opération. Utilisez le bouton + pour en ajouter.')]));
  };
  draw();
  return [
    !filter.allMonths && monthNav(),
    segmented([['all', 'Tout'], ['expense', 'Dépenses'], ['income', 'Entrées']], filter.kind, k => { filter.kind = k; draw(); }),
    h('div', { class: 'toolbar' },
      h('input', { type: 'search', placeholder: 'Rechercher…', value: filter.query, oninput: e => { filter.query = e.target.value; draw(); } }),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: filter.allMonths, onchange: e => { filter.allMonths = e.target.checked; refresh(); } }), 'Tous les mois')),
    results,
  ];
}

export function subscriptions() {
  const all = state.data.subscriptions.map(s => ({ ...s, label: s.name, row: s, type: 'subscription', next: nextOccurrence(s) }));
  const active = all.filter(s => s.next).sort((a, b) => a.next.localeCompare(b.next));
  const ended = all.filter(s => !s.next);
  const perMonth = monthlyCost(state.data.subscriptions);
  return [
    h('div', { class: 'stats two' }, stat('Par mois', money(perMonth)), stat('Par an', money(perMonth * 12))),
    h('button', { class: 'primary', onclick: () => editEntry('subscription') }, '+ Nouvel abonnement'),
    h('button', { class: 'secondary', onclick: () => addSalary() }, '+ Salaire'),
    h('h2', {}, `Actifs (${active.length})`),
    group(active.map(s => row(s, `${CYCLES[s.cycle].label} · prochain le ${fmtDate(toDate(s.next))}`)), 'Ajoutez votre premier abonnement.'),
    ended.length > 0 && h('h2', {}, 'Terminés'),
    ended.length > 0 && group(ended.map(s => row(s, `Terminé le ${fmtDate(toDate(s.end_date), { day: 'numeric', month: 'short', year: 'numeric' })}`))),
  ];
}
