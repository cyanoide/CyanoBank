// État partagé de l'application.
import * as store from './store.js';
import { setCustomIcons } from './icons.js';
import { toast } from './ui.js';

const now = new Date();
const savedSpace = localStorage.getItem('cyanobank.space');

export const state = {
  space: savedSpace === 'bamasia' ? 'bamasia' : 'perso',
  month: { y: now.getFullYear(), m: now.getMonth() },
  day: null,
  user: null,
  data: { transactions: [], subscriptions: [], icons: [] },
  loading: true,
  error: null,
};

let render = () => {};
export const onRender = fn => { render = fn; };
export const refresh = () => render();

let ticket = 0;
export async function reload() {
  const mine = ++ticket;
  const space = state.space;
  try {
    const user = await store.currentUser(space);
    const data = await store.load(space);
    if (mine !== ticket) return; // l'espace a changé entre-temps
    Object.assign(state, { user, data, error: null });
  } catch (e) {
    if (mine !== ticket) return;
    state.data = { transactions: [], subscriptions: [], icons: [] };
    state.error = e.message;
    toast(e.message);
  }
  state.loading = false;
  setCustomIcons(state.data.icons);
  render();
}

export function setSpace(space) {
  state.space = space;
  localStorage.setItem('cyanobank.space', space);
  Object.assign(state, { data: { transactions: [], subscriptions: [], icons: [] }, user: null, loading: true, error: null });
  render();
  return reload();
}
