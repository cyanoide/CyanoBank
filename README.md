# CyanoBank

Suivi des dépenses, des entrées d’argent et des abonnements, avec vue calendrier. Site statique, sans étape de build.

- Usage personnel, avec un projet Supabase (`js/config.js`).
- Sans connexion, les données restent dans le navigateur ; une fois connecté, Réglages permet de les envoyer vers Supabase.
- Pensé pour l’iPhone (« Ajouter à l’écran d’accueil »).
- Banque d’icônes (marques, recherche App Store, pictogrammes) et import de logos dans Réglages.
- Montants en euros.

## Lancer en local

```bash
python3 -m http.server 8723
```

## Supabase

Exécuter `supabase/schema.sql` sur le projet (tables `cyanobank_*`, protégées par RLS).

## Tests

```bash
node --test tests/*.test.mjs
```

## En ligne

https://cyanoide.github.io/CyanoBank/

GitHub Pages publie la branche `gh-pages`. Pour mettre le site à jour :

```bash
git push origin main main:gh-pages
```
