// Petits utilitaires DOM. Tout le texte passe par textContent : pas d'injection HTML.
import { baseCurrency } from './currency.js';

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== 'list' && k !== 'form') el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...children.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false));
  return el;
}

const formats = new Map();
const format = (n, currency, short) => {
  const key = `${currency}${short ? 0 : ''}`;
  if (!formats.has(key)) formats.set(key, new Intl.NumberFormat('fr-FR', {
    style: 'currency', currency, currencyDisplay: 'narrowSymbol', ...(short && { maximumFractionDigits: 0, minimumFractionDigits: 0 }),
  }));
  return formats.get(key).format(n);
};
export const money = (n, currency = baseCurrency()) => format(n, currency);
export const moneyShort = (n, currency = baseCurrency()) => format(n, currency, true);
export const signed = (n, kind, currency) => (kind === 'income' ? '+' : '−') + money(n, currency);
export const fmtDate = (date, opts = { day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat('fr-FR', opts).format(date);

export const isTouch = () => matchMedia('(pointer: coarse)').matches || /iPhone|iPad|Android/.test(navigator.userAgent);

export const uid = () => crypto.randomUUID?.() ??
  ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));

let toastTimer;
export function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  // Un <dialog> ouvert recouvre la page : le message doit vivre dedans pour rester visible.
  const dialog = [...document.querySelectorAll('dialog[open]')].pop();
  (dialog || document.body).append(el);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

/** Feuille iOS (bas d'écran sur mobile, centrée sur PC). Renvoie close(). */
export function sheet(title, body) {
  const dialog = h('dialog', { class: 'sheet', tabIndex: -1, autofocus: true });
  const close = () => dialog.close();
  dialog.append(
    h('header', { class: 'sheet-head' },
      h('h2', {}, title),
      h('button', { class: 'round', type: 'button', onclick: close, 'aria-label': 'Fermer' }, '✕')),
    h('div', { class: 'sheet-body' }, body(close)));
  dialog.addEventListener('close', () => {
    const t = document.getElementById('toast');
    if (dialog.contains(t)) document.body.append(t);
    dialog.remove();
  });
  dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
  document.body.append(dialog);
  dialog.showModal();
  return close;
}

export function segmented(options, value, onChange) {
  const el = h('div', { class: 'segmented', role: 'group' });
  el.append(...options.map(([val, label]) => h('button', {
    type: 'button',
    class: val === value ? 'on' : '',
    onclick: e => {
      for (const b of el.children) b.classList.toggle('on', b === e.currentTarget);
      onChange(val);
    },
  }, label)));
  return el;
}

export async function download(name, text, type) {
  // Sur iPhone (surtout depuis l'écran d'accueil), la feuille de partage est le seul export fiable.
  const file = new File([text], name, { type });
  if (isTouch() && navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file] }); }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
