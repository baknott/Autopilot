# ⛏ Autopilot

Tableau de bord gamifié façon « arbre de succès » Minecraft : arbre de succès en glisser-déposer, quêtes
quotidiennes / hebdomadaires / mensuelles, tâches ponctuelles, Kekocoins et boutique de récompenses,
synchronisation multi-appareils via Firebase (Google + Firestore).

**Stack :** React 19 · Vite · TypeScript · Firebase (auth + Firestore). Données locales dans le navigateur (`localStorage`).

## Courses & recettes

- **Liste de courses** : saisie avec suggestions ; un article inconnu est classé *Alimentaire* ou *Autre* (les « Autre » ne sont jamais proposés dans les recettes). Cocher grise la ligne, « Terminer les courses » vide la liste quand tout est coché.
- **Livre de recettes** (tuile en bas à droite) : liste alphabétique, sélection multiple, « Ajouter à ma liste de courses » (sans doublon).
- **Catalogue d'ingrédients** : les nouveaux ingrédients saisis dans une recette sont ajoutés automatiquement (marqués `*` seulement dans la fenêtre de création). Les recettes de départ sont dans `src/lib/seed.ts`.
- Tout est synchronisé via Firebase comme le reste.

## Thèmes

Roue de choix dans le menu burger : Classique, Backrooms, Nether, Océan, Forêt. Le thème est enregistré sur le compte (synchronisé). Les thèmes sont définis par des variables CSS dans `src/themes.css` ; les textures sont générées dans `src/lib/themes.ts`.

## Démarrer

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # vérifie les types puis génère dist/
npm run preview
```

## Structure

```
src/
  main.tsx, App.tsx        point d'entrée et mise en page
  store.ts                 état de l'appli + sauvegarde locale (mutate / replaceState)
  actions.ts               actions métier (valider un succès, quêtes, boutique, import/export…)
  ui.ts                    états d'interface : fenêtre modale, menu au clic, infobulle, toasts, glisser-déposer
  lib/                     logique pure : état & migration, périodes, arbre, fusion de synchro, sprites pixel-art
  cloud/                   contrôleur de synchro + adaptateur Firebase
  components/              composants React
  styles.css               thème Minecraft (VT323, pixels)
firestore.rules            règles de sécurité à publier dans Firebase
.github/workflows          déploiement GitHub Pages
```

## Firebase

La configuration web est dans `src/cloud/firebase.ts`. Elle n'est **pas secrète** : la protection vient des règles
Firestore (`firestore.rules`, un utilisateur ne voit que son document `users/{uid}`). Ne mets jamais de clé privée / compte de service dans ce dépôt.

Dans la console Firebase :
1. Authentication → connexion Google activée.
2. Firestore → publier `firestore.rules`.
3. Authentication → Paramètres → **Domaines autorisés** : ajouter `<ton-user>.github.io` (et `localhost` pour le dev).

## Publier sur GitHub Pages

1. Pousse le projet sur GitHub (branche `main`).
2. Dépôt → Settings → Pages → Source : **GitHub Actions**.
3. Chaque push sur `main` lance `.github/workflows/deploy.yml` (build + déploiement).
   `base: './'` dans `vite.config.ts` rend le site indépendant du nom du dépôt.
