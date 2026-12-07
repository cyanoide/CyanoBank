// État partagé de l'application.
import * as store from './store.js';
import { setCustomIcons } from './icons.js';
import { toast } from './ui.js';
import { setBaseCurrency } from './currency.js';

const now = new Date();

export const state = {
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
  try {
    const user = await store.currentUser();
    const data = await store.load();
    if (mine !== ticket) return; // un rechargement plus récent est en cours
    Object.assign(state, { user, data, error: null });
    const preferred = user?.user_metadata?.cyanobank_currency; // suit le compte d'un appareil à l'autre
    if (preferred) setBaseCurrency(preferred);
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
