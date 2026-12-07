// Devises : euro, dollar, RMB. Taux de la BCE via api.frankfurter.dev, gardés en cache pour le hors-ligne.
export const CURRENCIES = { EUR: '€ Euro', USD: '$ Dollar', CNY: '¥ RMB' };

const RATES_KEY = 'cyanobank.rates';
const BASE_KEY = 'cyanobank.currency';
const storage = globalThis.localStorage;

// Valeurs pour 1 €. Ordre de grandeur seulement : utilisées tant qu'aucun taux réel n'a été reçu.
let current = { date: null, rates: { EUR: 1, USD: 1.08, CNY: 7.2 } };

const valid = r => r && r.USD > 0 && r.CNY > 0;
const apply = (date, rates) => { current = { date, rates: { EUR: 1, USD: rates.USD, CNY: rates.CNY } }; };

try {
  const cached = JSON.parse(storage?.getItem(RATES_KEY));
  if (valid(cached?.rates)) apply(cached.date, cached.rates);
} catch { /* cache illisible : on garde les valeurs par défaut */ }

/** Date des taux utilisés, ou null s'ils sont approximatifs. */
export const ratesDate = () => current.date;

export async function loadRates() {
  try {
    const res = await fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD,CNY');
    if (!res.ok) return false;
    const { date, rates } = await res.json();
    if (!valid(rates)) return false;
    apply(date, rates);
    storage?.setItem(RATES_KEY, JSON.stringify(current));
    return true;
  } catch {
    return false; // hors ligne
  }
}

export const known = code => (Object.hasOwn(CURRENCIES, code) ? code : 'EUR');

/** Monnaie d'affichage des totaux. */
export const baseCurrency = () => known(storage?.getItem(BASE_KEY));
export const setBaseCurrency = code => storage?.setItem(BASE_KEY, known(code));

export const convert = (amount, from, to = baseCurrency()) => (known(from) === known(to)
  ? Number(amount) // pas d'erreur d'arrondi quand rien ne change
  : Number(amount) / current.rates[known(from)] * current.rates[known(to)]);
