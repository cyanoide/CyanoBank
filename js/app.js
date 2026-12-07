import { h, segmented } from './ui.js';
import { SPACES } from './config.js';
import { state, onRender, reload, setSpace } from './state.js';
import { home, calendar, operations, subscriptions } from './views.js';
import { settings } from './settings.js';
import { addMenu } from './forms.js';

const VIEWS = {
  resume: ['Résumé', 'chart-pie', home],
  calendrier: ['Calendrier', 'calendar', calendar],
  operations: ['Opérations', 'receipt', operations],
  abonnements: ['Abonnements', 'repeat', subscriptions],
  reglages: ['Réglages', 'settings', settings],
};

const current = () => (Object.hasOwn(VIEWS, location.hash.slice(1)) ? location.hash.slice(1) : 'resume');

const glyph = name => {
  const url = `url("https://cdn.jsdelivr.net/npm/lucide-static@0.460.0/icons/${name}.svg")`;
  return h('i', { class: 'nav-icon', style: `mask-image:${url};-webkit-mask-image:${url}` });
};

let shownView = null;
function render() {
  const id = current();
  const [title, , view] = VIEWS[id];
  const scroll = shownView === id ? window.scrollY : 0;
  shownView = id;

  document.title = `${title} · CyanoBank`;
  document.getElementById('nav').replaceChildren(
    h('div', { class: 'brand' }, h('img', { src: 'icon.svg', alt: '' }), 'CyanoBank'),
    ...Object.entries(VIEWS).map(([key, [label, name]]) =>
      h('a', { href: `#${key}`, class: key === id ? 'on' : '', 'aria-current': key === id ? 'page' : null }, glyph(name), h('span', {}, label))));

  document.getElementById('top').replaceChildren(
    h('h1', {}, title),
    segmented(Object.entries(SPACES).map(([k, s]) => [k, s.label]), state.space, setSpace),
    h('a', { class: `status ${state.user ? 'online' : ''}`, href: '#reglages' }, state.user ? 'Synchronisé' : 'Sur cet appareil'));

  document.getElementById('view').replaceChildren(
    ...(state.loading ? [h('p', { class: 'empty' }, 'Chargement…')]
      : [state.error && h('p', { class: 'banner' }, state.error), ...view()].filter(Boolean)));
  window.scrollTo(0, scroll);
}

document.getElementById('add').addEventListener('click', () => addMenu());
window.addEventListener('hashchange', render);
onRender(render);
render();
reload();
