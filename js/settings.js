// Réglages (administration) : connexion Supabase, logos, sauvegarde.
import { h, toast, download, uid, fmtDate, isTouch, segmented, money } from './ui.js';
import { CURRENCIES, baseCurrency, setBaseCurrency, ratesDate, convert } from './currency.js';
import { icon, iconBank } from './icons.js';
import { today } from './dates.js';
import * as store from './store.js';
import { state, reload } from './state.js';

const ERRORS = [
  [/invalid login credentials/i, 'E-mail ou mot de passe incorrect.'],
  [/email not confirmed/i, 'E-mail pas encore confirmé : cliquez sur le lien reçu.'],
  [/already registered/i, 'Un compte existe déjà avec cet e-mail.'],
  [/signups? not allowed|signup is disabled/i, 'Les inscriptions sont désactivées sur ce projet.'],
  [/password should be/i, 'Mot de passe trop court.'],
  [/failed to fetch|network/i, 'Pas de connexion au serveur.'],
];
const frError = e => ERRORS.find(([re]) => re.test(e.message))?.[1] || e.message;

const guard = async fn => { try { await fn(); } catch (e) { toast(frError(e)); } };

function account() {
  const c = store.client();
  if (!c) return h('div', { class: 'card' }, h('p', {}, 'Supabase est injoignable (hors ligne ?). Les données restent sur cet appareil.'));

  if (state.user) {
    const local = store.readLocal();
    const pending = store.TABLES.reduce((n, t) => n + local[t].length, 0);
    return h('div', { class: 'card' },
      h('p', {}, `Connecté à Supabase avec ${state.user.email}.`),
      pending > 0 && h('button', {
        class: 'primary',
        onclick: () => guard(async () => {
          for (const t of ['icons', 'transactions', 'subscriptions']) await store.save(t, local[t]);
          store.clearLocal();
          await reload();
          toast('Données envoyées');
        }),
      }, `Envoyer les ${pending} éléments de cet appareil vers Supabase`),
      h('button', { class: 'secondary', onclick: () => guard(async () => { await c.auth.signOut({ scope: 'local' }); await reload(); }) }, 'Se déconnecter'));
  }

  const email = h('input', { type: 'email', required: true, autocomplete: 'username', placeholder: 'E-mail' });
  const password = h('input', { type: 'password', required: true, minLength: 6, autocomplete: 'current-password', placeholder: 'Mot de passe' });
  const auth = signup => guard(async () => {
    if (!email.reportValidity() || !password.reportValidity()) return;
    const credentials = { email: email.value.trim(), password: password.value };
    const { data, error } = signup ? await c.auth.signUp(credentials) : await c.auth.signInWithPassword(credentials);
    if (error) throw error;
    if (!data.session) return toast('Compte créé : confirmez l’e-mail reçu, puis connectez-vous.');
    await reload();
    toast('Connecté');
  });
  return h('form', { class: 'card', onsubmit: e => { e.preventDefault(); auth(false); } },
    h('p', {}, 'Non connecté : les données restent dans ce navigateur.'),
    email, password,
    h('button', { class: 'primary', type: 'submit' }, 'Se connecter'),
    h('button', { class: 'secondary', type: 'button', onclick: () => auth(true) }, 'Créer un compte'));
}

/** Redimensionne en PNG carré 256 px (neutralise aussi le contenu des SVG). */
async function toLogo(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const size = 256, canvas = h('canvas', { width: size, height: size });
    const w = img.naturalWidth || size, hgt = img.naturalHeight || size;
    const k = Math.min(size / w, size / hgt);
    canvas.getContext('2d').drawImage(img, (size - w * k) / 2, (size - hgt * k) / 2, w * k, hgt * k);
    return canvas.toDataURL('image/png');
  } catch {
    throw new Error(`Image illisible : ${file.name}`);
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function addLogos(files) {
  const images = [...files].filter(f => f.type.startsWith('image/'));
  if (!images.length) return toast('Déposez des images (PNG, JPG, SVG, WebP).');
  const rows = [];
  for (const f of images) rows.push({ id: uid(), name: f.name.replace(/\.[^.]+$/, '').slice(0, 60), data: await toLogo(f) });
  await store.save('icons', rows);
  await reload();
  toast(`${rows.length} logo(s) ajouté(s)`);
}

function logos() {
  const input = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: e => guard(() => addLogos(e.target.files)) });
  const drop = h('button', {
    type: 'button', class: 'drop', onclick: () => input.click(),
    ondragover: e => { e.preventDefault(); drop.classList.add('over'); },
    ondragleave: () => drop.classList.remove('over'),
    ondrop: e => { e.preventDefault(); drop.classList.remove('over'); guard(() => addLogos(e.dataTransfer.files)); },
  }, ...(isTouch()
    ? [h('strong', {}, 'Ajouter un logo'), h('small', {}, 'depuis vos photos ou fichiers')]
    : [h('strong', {}, 'Glissez vos logos ici'), h('small', {}, 'ou cliquez pour choisir des fichiers (PNG, JPG, SVG, WebP)')]));

  return h('div', { class: 'card' }, input, drop,
    state.data.icons.length > 0 && h('div', { class: 'icon-grid' }, state.data.icons.map(i => h('button', {
      type: 'button', title: `Supprimer ${i.name}`,
      onclick: () => confirm(`Supprimer le logo « ${i.name} » ?`) && guard(async () => { await store.remove('icons', i.id); await reload(); }),
    }, icon(`c:${i.id}`, null, 48), h('small', {}, `${i.name} ✕`)))));
}

const csvCell = v => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // évite l'exécution de formules dans un tableur
  return `"${s.replaceAll('"', '""')}"`;
};

function backup() {
  const input = h('input', {
    type: 'file', accept: '.json,application/json', hidden: true,
    onchange: e => guard(async () => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      let data;
      try { data = JSON.parse(await file.text()); } catch { throw new Error('Fichier JSON illisible.'); }
      if (data.app !== 'cyanobank') throw new Error('Ce fichier n’est pas une sauvegarde CyanoBank.');
      if (!confirm('Importer cette sauvegarde ?')) return;
      for (const t of ['icons', 'transactions', 'subscriptions']) await store.save(t, data[t] || []);
      await reload();
      toast('Sauvegarde importée');
    }),
  });
  return h('div', { class: 'card' }, input,
    h('button', {
      class: 'secondary',
      onclick: () => download(`cyanobank-${today()}.json`, JSON.stringify({ app: 'cyanobank', ...state.data }, null, 2), 'application/json'),
    }, 'Exporter la sauvegarde (JSON)'),
    h('button', {
      class: 'secondary',
      onclick: () => download('cyanobank-operations.csv', '﻿' + [['Date', 'Type', 'Nom', 'Catégorie', 'Montant', 'Devise', 'Note'],
        ...[...state.data.transactions].sort((a, b) => a.date.localeCompare(b.date))
          .map(t => [fmtDate(new Date(`${t.date}T00:00`), { dateStyle: 'short' }), t.kind === 'income' ? 'Entrée' : 'Dépense', t.title, t.category, String(t.amount).replace('.', ','), t.currency || 'EUR', t.note])]
        .map(r => r.map(csvCell).join(';')).join('\r\n'), 'text/csv'),
    }, 'Exporter les opérations (CSV)'),
    h('button', { class: 'secondary', onclick: () => input.click() }, 'Importer une sauvegarde'));
}

function currency() {
  const date = ratesDate();
  return h('div', { class: 'card' },
    h('p', {}, 'Les totaux et le solde sont convertis dans cette monnaie.'),
    segmented(Object.entries(CURRENCIES), baseCurrency(), code => guard(async () => {
      setBaseCurrency(code);
      if (!state.user) return;
      const { error } = await store.client().auth.updateUser({ data: { cyanobank_currency: code } });
      if (error) throw error;
    })),
    h('small', { class: 'hint' }, date
      ? `1 € = ${money(convert(1, 'EUR', 'USD'), 'USD')} = ${money(convert(1, 'EUR', 'CNY'), 'CNY')} (BCE, ${fmtDate(new Date(`${date}T00:00`))})`
      : 'Taux du jour indisponibles : conversions approximatives.'));
}

export function settings() {
  return [
    h('h2', {}, 'Compte'),
    account(),
    h('h2', {}, 'Monnaie du solde'),
    currency(),
    h('h2', {}, 'Mes logos'),
    logos(),
    h('h2', {}, 'Banque d’icônes'),
    h('div', { class: 'card' }, iconBank({ color: '#007AFF' })),
    h('h2', {}, 'Sauvegarde'),
    backup(),
  ];
}
