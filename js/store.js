// Données d'un espace : Supabase si connecté, sinon stockage local de ce navigateur.
import { SPACES } from './config.js';
import { uid } from './ui.js';

export const TABLES = ['transactions', 'subscriptions', 'icons'];

const clients = {};
export function client(space) {
  if (!window.supabase) return null; // CDN injoignable : mode local
  const { url, key } = SPACES[space];
  return clients[space] ||= window.supabase.createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: `cyanobank.auth.${space}` },
  });
}

export async function currentUser(space) {
  const c = client(space);
  if (!c) return null;
  const { data } = await c.auth.getSession();
  return data.session?.user || null;
}

const localKey = space => `cyanobank.data.${space}`;
export function readLocal(space) {
  let data = {};
  try { data = JSON.parse(localStorage.getItem(localKey(space))) || {}; } catch { /* données illisibles : on repart à vide */ }
  return Object.fromEntries(TABLES.map(t => [t, Array.isArray(data[t]) ? data[t] : []]));
}
const writeLocal = (space, data) => localStorage.setItem(localKey(space), JSON.stringify(data));
export const clearLocal = space => localStorage.removeItem(localKey(space));

const check = ({ data, error }) => {
  if (!error) return data;
  if (/cyanobank_|schema cache/.test(error.message)) throw new Error('Tables CyanoBank absentes : exécutez supabase/schema.sql sur ce projet.');
  throw new Error(error.message);
};

async function fetchAll(c, table) {
  const rows = [];
  for (let from = 0; ; from += 1000) { // PostgREST plafonne à 1000 lignes
    const page = check(await c.from(`cyanobank_${table}`).select('*').order('created_at').order('id').range(from, from + 999));
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

export async function load(space) {
  if (!await currentUser(space)) return readLocal(space);
  const c = client(space);
  const lists = await Promise.all(TABLES.map(t => fetchAll(c, t)));
  return Object.fromEntries(TABLES.map((t, i) => [t, lists[i]]));
}

/** Crée ou met à jour des lignes. */
export async function save(space, table, rows) {
  const list = [rows].flat().map(({ user_id, ...r }) => ({ ...r, id: r.id || uid(), created_at: r.created_at || new Date().toISOString() }));
  if (!list.length) return;
  if (await currentUser(space)) {
    check(await client(space).from(`cyanobank_${table}`).upsert(list));
    return;
  }
  const data = readLocal(space);
  const byId = new Map(data[table].map(r => [r.id, r]));
  for (const r of list) byId.set(r.id, r);
  data[table] = [...byId.values()];
  writeLocal(space, data);
}

export async function remove(space, table, id) {
  if (await currentUser(space)) {
    check(await client(space).from(`cyanobank_${table}`).delete().eq('id', id));
    return;
  }
  const data = readLocal(space);
  data[table] = data[table].filter(r => r.id !== id);
  writeLocal(space, data);
}
