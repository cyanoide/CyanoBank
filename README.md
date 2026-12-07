# CyanoBank

Suivi des dépenses, des entrées d’argent et des abonnements, avec vue calendrier. Site statique, sans étape de build.

- Deux espaces : **Perso** et **BAMASIA**, chacun avec son projet Supabase (`js/config.js`).
- Sans connexion, les données restent dans le navigateur ; une fois connecté, Réglages permet de les envoyer vers Supabase.
- Banque d’icônes (marques et pictogrammes) et import de logos dans Réglages.
- Montants en euros.

## Lancer en local

```bash
python3 -m http.server 8723
```

## Supabase

Exécuter `supabase/schema.sql` sur chaque projet (tables `cyanobank_*`, protégées par RLS).

## Tests

```bash
node --test tests/*.test.mjs
```
