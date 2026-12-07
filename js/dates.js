// Dates au format "AAAA-MM-JJ" (sans fuseau) et calcul des échéances.
const pad = n => String(n).padStart(2, '0');

export const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`; // m : 0-11
export const parts = s => { const [y, m, d] = s.split('-').map(Number); return { y, m: m - 1, d }; };
export const toDate = s => { const { y, m, d } = parts(s); return new Date(y, m, d); };
export const fromDate = d => iso(d.getFullYear(), d.getMonth(), d.getDate());
export const today = () => fromDate(new Date());
export const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
export const addDays = (s, n) => { const { y, m, d } = parts(s); return fromDate(new Date(y, m, d + n)); };

export const addMonth = ({ y, m }, n) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; };
export const monthRange = ({ y, m }) => [iso(y, m, 1), iso(y, m, daysInMonth(y, m))];

export const CYCLES = {
  weekly: { label: 'Chaque semaine', short: '/sem.', perMonth: 52 / 12 },
  monthly: { label: 'Chaque mois', short: '/mois', perMonth: 1, months: 1 },
  quarterly: { label: 'Chaque trimestre', short: '/trim.', perMonth: 1 / 3, months: 3 },
  yearly: { label: 'Chaque année', short: '/an', perMonth: 1 / 12, months: 12 },
};

/** Échéances d'un abonnement entre `from` et `to` inclus. */
export function occurrences(sub, from, to) {
  const out = [];
  const last = sub.end_date && sub.end_date < to ? sub.end_date : to;
  const start = parts(sub.start_date);
  const step = CYCLES[sub.cycle]?.months;
  // Toujours calculé depuis la date de début : un 31 retombe sur le 31 après un mois court.
  const at = i => {
    if (!step) return addDays(sub.start_date, 7 * i);
    const { y, m } = addMonth(start, step * i);
    return iso(y, m, Math.min(start.d, daysInMonth(y, m)));
  };
  let i = 0;
  if (from > sub.start_date) {
    const f = parts(from);
    i = step
      ? Math.max(0, Math.floor(((f.y - start.y) * 12 + f.m - start.m) / step) - 1)
      : Math.max(0, Math.floor((toDate(from) - toDate(sub.start_date)) / 6048e5) - 1);
  }
  for (let d = at(i); d <= last; d = at(++i)) if (d >= from) out.push(d);
  return out;
}

/** Prochaine échéance à partir de `from`, ou null si l'abonnement est terminé. */
export function nextOccurrence(sub, from = today()) {
  const begin = from > sub.start_date ? from : sub.start_date;
  return occurrences(sub, begin, addDays(begin, 400))[0] || null;
}
