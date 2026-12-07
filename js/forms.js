// Formulaires d'ajout et d'édition (dépense, entrée, abonnement).
import { h, sheet, segmented, toast, isTouch } from './ui.js';
import { icon, pickIcon, CATEGORIES, COLORS, defaultColor } from './icons.js';
import { CYCLES, today, addDays } from './dates.js';
import { CURRENCIES, baseCurrency, known } from './currency.js';
import { dateField } from './datepicker.js';
import * as store from './store.js';
import { reload } from './state.js';

const field = (label, input) => h('label', { class: 'field' }, h('span', {}, label), input);

export const parseAmount = s => {
  const n = Number(String(s).replace(/[\s€$¥]/g, '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 && n < 1e10 && String(s).trim() ? Math.round(n * 100) / 100 : null;
};

/** type : 'transaction' | 'subscription' */
export function editEntry(type, row = {}, defaults = {}) {
  const isNew = !row.id;
  const isSub = type === 'subscription';
  const v = { kind: 'expense', cycle: 'monthly', category: isSub ? 'Logiciels' : 'Autre', ...defaults, ...row };
  let chosenIcon = row.icon || null, chosenColor = row.color || null;

  const cat = () => CATEGORIES.find(c => c.name === v.category) || CATEGORIES.at(-1);
  const preview = h('button', { type: 'button', class: 'icon-preview' });
  const drawPreview = () => preview.replaceChildren(
    icon(chosenIcon || cat().icon, chosenColor || defaultColor(chosenIcon) || cat().color, 72),
    h('small', {}, 'Changer l’icône'));
  const nameInput = h('input', { required: true, maxLength: 80, value: (isSub ? v.name : v.title) || '', placeholder: isSub ? 'Netflix, loyer, Supabase…' : 'Courses, facture client…' });
  preview.onclick = () => pickIcon(chosenColor || cat().color, (ref, color, name) => {
    chosenIcon = ref;
    chosenColor = color || chosenColor;
    if (!nameInput.value && /^[btu]:/.test(ref)) nameInput.value = name;
    drawPreview();
  });
  drawPreview();

  const amount = h('input', { required: true, inputMode: 'decimal', class: 'amount', placeholder: '0,00', value: v.amount != null ? String(v.amount).replace('.', ',') : '' });
  let currency = row.id ? known(row.currency) : baseCurrency();
  // Un abonnement en entrée, c'est un revenu récurrent (salaire…) : les libellés suivent.
  const income = v.kind === 'income';
  const date = dateField(isSub ? (income ? 'Premier versement' : 'Premier prélèvement') : 'Date', (isSub ? v.start_date : v.date) || today());
  const endDate = isSub ? dateField('Fin (optionnel)', v.end_date || '', { optional: true }) : null;
  const category = h('select', { onchange: e => { v.category = e.target.value; drawPreview(); } },
    CATEGORIES.map(c => h('option', { value: c.name, selected: c.name === v.category }, c.name)));
  const cycle = h('select', {}, Object.entries(CYCLES).map(([k, c]) => h('option', { value: k, selected: k === v.cycle }, c.label)));
  const note = h('textarea', { rows: 2, maxLength: 500, value: v.note || '' });
  const swatches = h('div', { class: 'swatches' }, COLORS.map(c => h('button', {
    type: 'button', style: `background:${c}`, 'aria-label': `Couleur ${c}`,
    onclick: () => { chosenColor = c; drawPreview(); },
  })));

  const noun = isSub ? (income ? 'revenu récurrent' : 'abonnement') : income ? 'entrée' : 'dépense';
  const newTitle = !isSub ? 'Nouvelle opération' : !income ? 'Nouvel abonnement' : v.category === 'Salaire' ? 'Salaire' : 'Revenu récurrent';
  sheet(isNew ? newTitle : `Modifier : ${noun}`, close => {
    const run = async (fn, done) => {
      for (const b of form.querySelectorAll('button')) b.disabled = true;
      try { await fn(); close(); await reload(); toast(done); }
      catch (e) { toast(e.message); }
      finally { for (const b of form.querySelectorAll('button')) b.disabled = false; }
    };

    const submit = e => {
      e.preventDefault();
      const value = parseAmount(amount.value);
      if (value === null) return toast('Montant invalide.');
      if (isSub && endDate.value && endDate.value < date.value) return toast('La fin doit être après le début.');
      const base = {
        ...row, kind: v.kind, amount: value, currency, category: v.category, note: note.value.trim() || null,
        icon: chosenIcon || cat().icon, color: chosenColor || defaultColor(chosenIcon) || cat().color,
      };
      const out = isSub
        ? { ...base, name: nameInput.value.trim(), cycle: cycle.value, start_date: date.value, end_date: endDate.value || null }
        : { ...base, title: nameInput.value.trim(), date: date.value };
      run(() => store.save(`${type}s`, out), 'Enregistré');
    };

    const form = h('form', { onsubmit: submit },
      segmented([['expense', 'Dépense'], ['income', 'Entrée']], v.kind, k => { v.kind = k; }),
      preview,
      swatches,
      amount,
      segmented(Object.entries(CURRENCIES), currency, c => { currency = c; }),
      h('div', { class: 'group' },
        field('Nom', nameInput),
        field('Catégorie', category),
        isSub && field('Fréquence', cycle),
        date,
        endDate,
        field('Note', note)),
      h('button', { class: 'primary', type: 'submit' }, isNew ? 'Ajouter' : 'Enregistrer'),
      !isNew && isSub && !(row.end_date && row.end_date < today()) && h('button', {
        class: 'secondary', type: 'button',
        onclick: () => run(() => store.save('subscriptions', { ...row, end_date: addDays(today(), -1) < row.start_date ? row.start_date : addDays(today(), -1) }), 'Abonnement arrêté'),
      }, `Arrêter ${income ? 'ce revenu' : 'l’abonnement'} (garde l’historique)`),
      !isNew && h('button', {
        class: 'danger', type: 'button',
        onclick: () => confirm(isSub ? `Supprimer ce ${noun} et tout son historique ?`.replace('ce abonnement', 'cet abonnement') : 'Supprimer cette opération ?')
          && run(() => store.remove(`${type}s`, row.id), 'Supprimé'),
      }, 'Supprimer'));
    return form;
  });
  if (isNew && !isTouch()) amount.focus();
}

export const addSalary = (defaults = {}) => editEntry('subscription', {}, {
  kind: 'income', category: 'Salaire', name: 'Salaire', ...(defaults.date && { start_date: defaults.date }),
});

export function addMenu(defaults = {}) {
  sheet('Ajouter', close => h('div', { class: 'group menu' },
    [['Salaire (chaque mois)', 'g:banknote', '#34C759', () => addSalary(defaults)],
      ['Dépense', 'g:shopping-bag', '#FF3B30', () => editEntry('transaction', {}, { ...defaults, kind: 'expense' })],
      ['Entrée d’argent', 'g:trending-up', '#34C759', () => editEntry('transaction', {}, { ...defaults, kind: 'income', category: 'Salaire' })],
      ['Abonnement', 'g:repeat', '#007AFF', () => editEntry('subscription', {}, defaults.date ? { start_date: defaults.date } : {})],
    ].map(([label, ref, color, open]) => h('button', { type: 'button', class: 'row', onclick: () => { close(); open(); } },
      icon(ref, color), h('span', { class: 'grow' }, label), h('span', { class: 'chev' }, '›')))));
}
