// Données : Supabase si connecté, sinon stockage local de ce navigateur.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { uid } from './ui.js';

export const TABLES = ['transactions', 'subscriptions', 'icons'];

let sb;
export function client() {
  if (!window.supabase) return null; // CDN injoignable : mode local
  return sb ||= window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'cyanobank.auth.perso' },
  });
}

export async function currentUser() {
  const c = client();
  if (!c) return null;
  const { data } = await c.auth.getSession();
  return data.session?.user || null;
}

const LOCAL_KEY = 'cyanobank.data.perso';
export function readLocal() {
  let data = {};
  try { data = JSON.parse(localStorage.getItem(LOCAL_KEY)) || {}; } catch { /* données illisibles : on repart à vide */ }
  return Object.fromEntries(TABLES.map(t => [t, Array.isArray(data[t]) ? data[t] : []]));
}
const writeLocal = data => localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
export const clearLocal = () => localStorage.removeItem(LOCAL_KEY);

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

export async function load() {
  if (!await currentUser()) return readLocal();
  const c = client();
  const lists = await Promise.all(TABLES.map(t => fetchAll(c, t)));
  return Object.fromEntries(TABLES.map((t, i) => [t, lists[i]]));
}

/** Crée ou met à jour des lignes. */
export async function save(table, rows) {
  const list = [rows].flat().map(({ user_id, ...r }) => ({
    ...r, id: r.id || uid(), created_at: r.created_at || new Date().toISOString(),
    ...(table !== 'icons' && { currency: r.currency || 'EUR' }), // anciennes lignes et sauvegardes : en euros
  }));
  if (!list.length) return;
  if (await currentUser()) {
    check(await client().from(`cyanobank_${table}`).upsert(list));
    return;
  }
  const data = readLocal();
  const byId = new Map(data[table].map(r => [r.id, r]));
  for (const r of list) byId.set(r.id, r);
  data[table] = [...byId.values()];
  writeLocal(data);
}

export async function remove(table, id) {
  if (await currentUser()) {
    check(await client().from(`cyanobank_${table}`).delete().eq('id', id));
    return;
  }
  const data = readLocal();
  data[table] = data[table].filter(r => r.id !== id);
  writeLocal(data);
}
