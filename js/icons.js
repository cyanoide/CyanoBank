// Banque d'icônes façon iOS.
// Référence stockée : "g:nom" (pictogramme), "b:slug" (marque), "t:TXT" (monogramme), "c:id" (logo importé),
// "u:url" (icône d'application de l'App Store).
import { h, sheet, segmented } from './ui.js';

const GLYPH_CDN = 'https://cdn.jsdelivr.net/npm/lucide-static@0.460.0/icons/';
const BRAND_CDN = 'https://cdn.jsdelivr.net/npm/simple-icons@11.14.0/icons/';

export const COLORS = ['#007AFF', '#34C759', '#FF3B30', '#FF9500', '#FFCC00', '#AF52DE', '#5856D6', '#FF2D55', '#32ADE6', '#00C7BE', '#A2845E', '#8E8E93', '#1C1C1E'];

// [slug, nom, couleur]
export const BRANDS = Object.entries({
  'Vidéo & musique': 'netflix:Netflix:E50914|primevideo:Prime Video:1F2E3E|appletv:Apple TV+:1C1C1E|youtube:YouTube:FF0000|crunchyroll:Crunchyroll:F47521|max:Max:002BE7|paramountplus:Paramount+:0064FF|mubi:MUBI:001489|dazn:DAZN:1C1C1E|plex:Plex:E5A00D|twitch:Twitch:9146FF|spotify:Spotify:1DB954|applemusic:Apple Music:FA243C|youtubemusic:YouTube Music:FF0000|tidal:TIDAL:1C1C1E|soundcloud:SoundCloud:FF5500|audible:Audible:F8991C',
  'IA & développement': 'openai:OpenAI / ChatGPT:10A37F|anthropic:Anthropic / Claude:D97757|googlegemini:Gemini:6E78F0|perplexity:Perplexity:1FB8CD|githubcopilot:GitHub Copilot:1C1C1E|github:GitHub:181717|gitlab:GitLab:FC6D26|supabase:Supabase:249D6B|vercel:Vercel:000000|netlify:Netlify:00A8A0|cloudflare:Cloudflare:F38020|ovh:OVHcloud:123F6D|digitalocean:DigitalOcean:0080FF|amazonaws:AWS:232F3E|googlecloud:Google Cloud:4285F4|microsoftazure:Azure:0078D4|alibabacloud:Alibaba Cloud:FF6A00|jetbrains:JetBrains:000000|docker:Docker:2496ED|postman:Postman:FF6C37|replit:Replit:F26207|hostinger:Hostinger:673DE6|namecheap:Namecheap:DE3723|godaddy:GoDaddy:1BA8B5',
  'Travail & outils': 'apple:Apple:1C1C1E|icloud:iCloud:3693F3|google:Google:4285F4|googledrive:Google Drive:1FA463|microsoft:Microsoft:5E5E5E|dropbox:Dropbox:0061FF|notion:Notion:1C1C1E|slack:Slack:4A154B|zoom:Zoom:0B5CFF|figma:Figma:F24E1E|canva:Canva:00C4CC|adobe:Adobe:FF0000|adobecreativecloud:Creative Cloud:DA1F26|framer:Framer:0055FF|linear:Linear:5E6AD2|trello:Trello:0052CC|asana:Asana:F06A6A|jira:Jira:0052CC|airtable:Airtable:18BFFF|zapier:Zapier:FF4F00|make:Make:6D00CC|mailchimp:Mailchimp:FFE01B|brevo:Brevo:0B996E|hubspot:HubSpot:FF7A59|salesforce:Salesforce:00A1E0|quickbooks:QuickBooks:2CA01C|xero:Xero:13B5EA|odoo:Odoo:714B67|shopify:Shopify:5A8F29|wix:Wix:0C6EFC|wordpress:WordPress:21759B|squarespace:Squarespace:1C1C1E',
  'Sécurité & banque': 'proton:Proton:6D4AFF|protonmail:Proton Mail:6D4AFF|protonvpn:Proton VPN:56B366|nordvpn:NordVPN:4687FF|expressvpn:ExpressVPN:DA3940|1password:1Password:0572EC|bitwarden:Bitwarden:175DDC|dashlane:Dashlane:0E353D|paypal:PayPal:003087|revolut:Revolut:191C1F|n26:N26:36A18B|wise:Wise:163300|stripe:Stripe:635BFF|visa:Visa:1A1F71|mastercard:Mastercard:EB001B|applepay:Apple Pay:000000|alipay:Alipay:1677FF',
  'Jeux & social': 'playstation:PlayStation:003791|xbox:Xbox:107C10|nintendoswitch:Nintendo:E60012|steam:Steam:171A21|epicgames:Epic Games:313131|ea:EA:1C1C1E|ubisoft:Ubisoft:1C1C1E|roblox:Roblox:1C1C1E|applearcade:Apple Arcade:FF5A5F|discord:Discord:5865F2|telegram:Telegram:26A5E4|whatsapp:WhatsApp:25D366|wechat:WeChat:07C160|snapchat:Snapchat:FFFC00|x:X:000000|instagram:Instagram:E4405F|facebook:Facebook:0866FF|tiktok:TikTok:000000|linkedin:LinkedIn:0A66C2|reddit:Reddit:FF4500|patreon:Patreon:1C1C1E|medium:Medium:000000|substack:Substack:FF6719',
  'Vie quotidienne': 'amazon:Amazon:FF9900|aliexpress:AliExpress:FF4747|alibabadotcom:Alibaba:FF6A00|ebay:eBay:E53238|ikea:IKEA:0058A3|carrefour:Carrefour:004E9F|lidl:Lidl:0050AA|aldinord:Aldi:00205B|mcdonalds:McDonald’s:DA291C|burgerking:Burger King:D62300|starbucks:Starbucks:006241|uber:Uber:000000|ubereats:Uber Eats:06A94D|deliveroo:Deliveroo:00AFA0|justeat:Just Eat:F36D00|airbnb:Airbnb:FF5A5F|sncf:SNCF:CA0A83|tesla:Tesla:CC0000|shell:Shell:DD1D21|orange:Orange:FF7900|nike:Nike:111111|adidas:Adidas:000000|zara:Zara:000000|duolingo:Duolingo:58CC02|strava:Strava:FC4C02|headspace:Headspace:F47D31|coursera:Coursera:0056D2|udemy:Udemy:A435F0',
}).map(([group, list]) => [group, list.split('|').map(s => { const [slug, name, c] = s.split(':'); return { ref: `b:${slug}`, name, color: `#${c}` }; })]);

const MONOGRAMS = [
  ['D+', 'Disney+', '#113CCF'], ['dz', 'Deezer', '#A238FF'], ['free', 'Free', '#CD1E25'], ['SFR', 'SFR', '#E2001A'],
  ['byt', 'Bouygues Telecom', '#00467F'], ['EDF', 'EDF', '#FE5815'], ['lbc', 'Leboncoin', '#EC5A13'], ['V', 'Vinted', '#007782'],
  ['C+', 'Canal+', '#1C1C1E'], ['G1', 'Google One', '#4285F4'], ['365', 'Microsoft 365', '#D83B01'],
].map(([txt, name, color]) => ({ ref: `t:${txt}`, name, color }));

// nom:mots-clés (recherche en français)
export const GLYPHS = ('house:maison loyer|building-2:immeuble bureau entreprise|sofa:meubles|bed:lit hôtel|lamp:lampe|washing-machine:lave-linge|refrigerator:frigo|hammer:travaux|wrench:réparation|paint-roller:peinture|zap:électricité énergie|flame:gaz chauffage|droplets:eau|wifi:internet box|smartphone:mobile forfait|phone:téléphone|laptop:ordinateur|monitor:écran|printer:imprimante|server:serveur hébergement|database:base de données|cloud:cloud stockage|globe:domaine site web|code:développement|bot:ia robot|sparkles:ia premium|shopping-cart:courses supermarché|shopping-bag:shopping achats|store:magasin boutique|utensils:restaurant repas|coffee:café|pizza:pizza livraison|beer:bière bar|wine:vin|apple:fruits|cake:gâteau anniversaire|car:voiture|fuel:essence carburant|square-parking:parking|car-taxi-front:taxi vtc|bus:bus|train-front:train métro|plane:avion voyage|ship:bateau fret|bike:vélo|truck:livraison transport|package:colis marchandise|map-pin:lieu|tent:camping|mountain:montagne|umbrella:assurance|sun:vacances|heart-pulse:santé mutuelle|pill:pharmacie|stethoscope:médecin|dumbbell:sport salle|volleyball:ballon sport|scissors:coiffeur|shirt:vêtements|baby:bébé enfant|paw-print:animaux|dog:chien|cat:chat|flower:fleurs jardin|trees:nature|gift:cadeau|party-popper:fête|ticket:billet sortie|film:cinéma|tv:télé|music:musique|headphones:casque audio|gamepad-2:jeux|camera:photo|palette:art design|book-open:livre|graduation-cap:études école|newspaper:presse journal|mail:courrier email|shield:sécurité assurance|lock:vpn mot de passe|key:clé licence|briefcase:travail salaire|factory:usine|users:équipe|user:personne|wallet:portefeuille|banknote:argent espèces|coins:pièces|piggy-bank:épargne|credit-card:carte|landmark:banque impôts|receipt:facture|badge-euro:euro|hand-coins:remboursement prêt|percent:intérêts remise|trending-up:revenus placement|trending-down:perte|chart-pie:comptabilité|cigarette:tabac|calendar:calendrier|repeat:abonnement|star:favori|tag:autre divers')
  .split('|').map(s => { const [slug, words] = s.split(':'); return { ref: `g:${slug}`, name: words }; });

export const CATEGORIES = [
  ['Logement', 'g:house', '#5856D6'], ['Courses', 'g:shopping-cart', '#34C759'], ['Restaurants', 'g:utensils', '#FF9500'],
  ['Transport', 'g:car', '#007AFF'], ['Loisirs', 'g:gamepad-2', '#AF52DE'], ['Santé', 'g:heart-pulse', '#FF2D55'],
  ['Shopping', 'g:shopping-bag', '#FF3B30'], ['Logiciels', 'g:cloud', '#32ADE6'], ['Télécom', 'g:wifi', '#00C7BE'],
  ['Factures', 'g:receipt', '#A2845E'], ['Voyage', 'g:plane', '#007AFF'], ['Salaire', 'g:briefcase', '#34C759'],
  ['Ventes', 'g:package', '#00C7BE'], ['Autre', 'g:tag', '#8E8E93'],
].map(([name, icon, color]) => ({ name, icon, color }));

const STORE = 'u:https://is1-ssl.mzstatic.com/image/thumb/';
const APPS = [
  ['TunnelBear VPN', `${STORE}Purple221/v4/1e/75/97/1e75974c-1f97-8f57-d219-2a24af3421d4/app-icon-regular-0-0-1x_U007emarketing-0-8-0-85-220.png/256x256bb.jpg`],
  ['China Telecom 中国电信', `${STORE}Purple211/v4/c4/96/6f/c4966fee-d805-077e-db34-947d34b1487f/AppIcon-0-0-1x_U007ephone-0-1-0-sRGB-85-220.png/256x256bb.jpg`],
  ['China Unicom 中国联通', `${STORE}Purple221/v4/e4/35/9c/e4359c01-dc63-4772-4134-443103cbdb21/AppIcon-0-0-1x_U007epad-0-11-0-85-220.png/256x256bb.jpg`],
  ['Pokémon TCG Pocket', `${STORE}Purple221/v4/cc/36/be/cc36be7e-34a8-367e-5ebb-343175027e2a/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/256x256bb.jpg`],
].map(([name, ref]) => ({ ref, name }));
const isStoreUrl = url => /^https:\/\/[a-z0-9-]+\.mzstatic\.com\/[\w\/.~%-]+$/i.test(url);

async function searchStore(term) {
  const country = /[\u3400-\u9fff]/.test(term) ? 'cn' : 'fr';
  const res = await fetch(`https://itunes.apple.com/search?entity=software&limit=24&country=${country}&term=${encodeURIComponent(term)}`);
  if (!res.ok) throw new Error(res.status);
  return (await res.json()).results
    .map(r => ({ name: r.trackName.split(/\s*[:|\-–—（(]\s*/)[0] || r.trackName, ref: `u:${String(r.artworkUrl512).replace('512x512', '256x256')}` }))
    .filter(i => isStoreUrl(i.ref.slice(2)));
}

const brandColor = new Map([...BRANDS.flatMap(([, l]) => l), ...MONOGRAMS].map(b => [b.ref, b.color]));
export const defaultColor = ref => brandColor.get(ref) || null;

let custom = new Map();
export const setCustomIcons = list => { custom = new Map(list.map(i => [i.id, i])); };

const isLight = hex => {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 175;
};

/** Pastille "icône d'app" iOS. */
export function icon(ref, color, size = 40) {
  const [type, value] = (ref || 'g:tag').split(/:(.*)/s);
  const bg = /^#[0-9a-f]{6}$/i.test(color) ? color : defaultColor(ref) || '#8E8E93';
  const box = h('span', { class: 'app-icon', style: `--s:${size}px;--bg:${bg};--fg:${isLight(bg) ? '#1c1c1e' : '#fff'}` });
  if (type === 'c' && custom.has(value)) {
    box.classList.add('photo');
    box.append(h('img', { src: custom.get(value).data, alt: custom.get(value).name }));
  } else if (type === 'u' && isStoreUrl(value)) {
    box.classList.add('photo');
    box.append(h('img', { src: value, alt: '', loading: 'lazy' }));
  } else if ((type === 'g' || type === 'b') && /^[a-z0-9-]+$/.test(value)) {
    const url = `url("${type === 'g' ? GLYPH_CDN : BRAND_CDN}${value}.svg")`;
    box.append(h('i', { style: `mask-image:${url};-webkit-mask-image:${url}` }));
  } else {
    box.append(h('b', {}, type === 't' ? value.slice(0, 4) : '?'));
  }
  return box;
}

/** Grille de la banque, filtrable. */
export function iconBank({ onPick, color }) {
  const grid = h('div', { class: 'bank' });
  let tab = 'brands', query = '', timer, ticket = 0;
  const section = (title, items) => items.length ? [
    h('h3', {}, title),
    h('div', { class: 'icon-grid' }, items.map(i => h('button', {
      type: 'button', title: i.name, onclick: () => onPick?.(i.ref, i.color || color || null, i.name),
    }, icon(i.ref, i.color || color || '#007AFF', 52), h('small', {}, i.name)))),
  ] : [];
  const show = (content, empty) => grid.replaceChildren(...(content.length ? content : [h('p', { class: 'empty' }, empty)]));

  const store = () => {
    const term = query.trim(), mine = ++ticket;
    clearTimeout(timer);
    if (term.length < 2) return show([], 'Tapez le nom d’une app ou d’un service : son icône iOS apparaît ici.');
    show([], 'Recherche…');
    timer = setTimeout(async () => {
      try {
        const results = await searchStore(term);
        if (mine === ticket && tab === 'store') show(section('App Store', results), 'Aucun résultat.');
      } catch {
        if (mine === ticket && tab === 'store') show([], 'App Store injoignable, réessayez.');
      }
    }, 350);
  };

  const draw = () => {
    if (tab === 'store') return store();
    ticket++;
    const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(); // « pokemon » trouve « Pokémon »
    const q = plain(query.trim());
    const match = i => !q || plain(i.name).includes(q) || (!i.ref.startsWith('u:') && i.ref.includes(q));
    const mine = [...custom.values()].map(i => ({ ref: `c:${i.id}`, name: i.name }));
    const content = tab === 'mine' ? section('Mes logos', mine.filter(match))
      : tab === 'glyphs' ? section('Pictogrammes', GLYPHS.filter(match))
      : [...section('Applications', APPS.filter(match)), ...BRANDS.flatMap(([g, l]) => section(g, l.filter(match))), ...section('Autres marques', MONOGRAMS.filter(match))];
    show(content, tab === 'mine' ? 'Aucun logo importé. Ajoutez-en dans Réglages.' : 'Aucun résultat : essayez l’onglet App Store.');
  };
  draw();
  return h('div', {},
    segmented([['brands', 'Marques'], ['store', 'App Store'], ['glyphs', 'Pictos'], ['mine', 'Mes logos']], tab, v => { tab = v; draw(); }),
    h('input', { type: 'search', placeholder: 'Rechercher une icône…', enterKeyHint: 'search', oninput: e => { query = e.target.value; draw(); } }),
    grid);
}

export function pickIcon(color, onPick) {
  sheet('Choisir une icône', close => iconBank({ color, onPick: (...a) => { onPick(...a); close(); } }));
}
