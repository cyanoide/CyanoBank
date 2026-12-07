// Sélecteur de date façon iOS, déplié sous sa ligne (remplace celui du navigateur).
import { h, fmtDate } from './ui.js';
import { iso, parts, toDate, today, addMonth, daysInMonth } from './dates.js';

const MONTHS = Array.from({ length: 12 }, (_, m) => fmtDate(new Date(2000, m, 1), { month: 'long' }));

/** Renvoie la ligne de formulaire ; sa propriété `value` vaut "AAAA-MM-JJ" ou "". */
export function dateField(label, initial = '', { optional = false } = {}) {
  let value = initial;
  let view;

  const button = h('button', { type: 'button', class: 'date-value', 'aria-expanded': 'false' });
  const panel = h('div', { class: 'picker', hidden: true });
  const root = h('div', { class: 'datefield' }, h('div', { class: 'field' }, h('span', {}, label), button), panel);
  Object.defineProperty(root, 'value', { get: () => value });

  const showValue = () => {
    button.textContent = value ? fmtDate(toDate(value), { day: 'numeric', month: 'short', year: 'numeric' }) : 'Aucune';
  };
  const close = () => { panel.hidden = true; button.setAttribute('aria-expanded', 'false'); };
  const choose = date => { value = date; showValue(); close(); };

  const draw = () => {
    const { y, m } = view;
    const lead = (new Date(y, m, 1).getDay() + 6) % 7; // semaine commençant le lundi
    const thisYear = new Date().getFullYear();
    const years = [...new Set([y, ...Array.from({ length: 21 }, (_, i) => thisYear - 12 + i)])].sort();
    const move = n => { view = addMonth(view, n); draw(); };

    panel.replaceChildren(
      h('div', { class: 'picker-head' },
        h('select', { 'aria-label': 'Mois', onchange: e => { view = { y, m: Number(e.target.value) }; draw(); } },
          MONTHS.map((name, i) => h('option', { value: i, selected: i === m }, name))),
        h('select', { 'aria-label': 'Année', onchange: e => { view = { y: Number(e.target.value), m }; draw(); } },
          years.map(n => h('option', { value: n, selected: n === y }, String(n)))),
        h('button', { type: 'button', class: 'round', 'aria-label': 'Mois précédent', onclick: () => move(-1) }, '‹'),
        h('button', { type: 'button', class: 'round', 'aria-label': 'Mois suivant', onclick: () => move(1) }, '›')),
      h('div', { class: 'picker-grid' },
        ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => h('small', {}, d)),
        Array.from({ length: lead }, () => h('i', {})),
        Array.from({ length: daysInMonth(y, m) }, (_, i) => {
          const date = iso(y, m, i + 1);
          return h('button', {
            type: 'button',
            class: [date === today() && 'now', date === value && 'on'].filter(Boolean).join(' '),
            'aria-label': fmtDate(toDate(date), { day: 'numeric', month: 'long', year: 'numeric' }),
            onclick: () => choose(date),
          }, String(i + 1));
        })),
      h('div', { class: 'picker-foot' },
        optional && h('button', { type: 'button', onclick: () => choose('') }, 'Effacer'),
        h('button', { type: 'button', onclick: () => choose(today()) }, 'Aujourd’hui')));
  };

  button.addEventListener('click', () => {
    if (!panel.hidden) return close();
    const { y, m } = parts(value || today());
    view = { y, m };
    draw();
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });

  showValue();
  return root;
}
