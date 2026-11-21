# Garage Marlot — « Réparé juste, payé juste »

Application de démo pour un garage indépendant (données fictives) : pièces d'occasion trouvées par l'IA, contrôle technique, atelier en glisser-déposer, factures en vocal, rappels, agenda, clients.
React + Vite + TypeScript, Tailwind, Framer Motion, dnd-kit, Recharts · Supabase (Postgres, Storage, Edge Functions) · API Anthropic (`claude-sonnet-5-5`, `claude-haiku-5-5`).

## Les 5 designs

Mêmes fonctionnalités, cinq habillages complets. Chacun a sa navigation, son écran de code, ses en-têtes et ses animations (`src/designs/<nom>/`) ; les pages communes prennent ses couleurs, ses polices et ses formes via son `theme.css`.

| Design | Univers | En ligne |
|---|---|---|
| `edition` | Magazine : papier, encre, vermillon, sommaire numéroté | https://garage-marlot-edition.vercel.app |
| `grandprix` | Course auto : vert anglais, jaune, damier, feux de départ | https://garage-marlot-grandprix.vercel.app |
| `blueprint` | Plan technique : bleu de tirage, cotes, cartouche, voitures en fil de fer | https://garage-marlot-blueprint.vercel.app |
| `email` | Plaques émaillées années 50 : pancarte Fermé → Ouvert | https://garage-marlot-email.vercel.app |
| `carbone` | Noir et laiton, studio photo, menu plein écran | https://garage-marlot-carbone.vercel.app |

- **Code d'accès** : à la première ouverture, on choisit un code à 4 chiffres (et on le confirme). Il est redemandé à chaque nouvelle session. « Code oublié ? » efface le code et repart des données de démo, sur cet appareil.
- **En local** : `npm run dev` puis `http://localhost:5173/?design=carbone` (le choix reste en mémoire pour l'onglet).
- **En ligne** : un projet Vercel par design, avec la variable `VITE_DESIGN` (`edition`, `grandprix`, `blueprint`, `email` ou `carbone`). Les 5 projets sont reliés à ce dépôt : un push sur `main` met les 5 liens à jour.

## 1. Lancer l'application

```bash
npm install
npm run dev
```

Sans configuration, l'app tourne en **mode démo** : elle fait semblant de marcher, pour filmer.
Lecture de carte grise et de PV, recherche de pièces (sites fictifs), factures dictées, messages, réponses et SMS sont **simulés** dans le navigateur (`src/lib/simulation/`), avec un rythme réaliste ; rien n'est envoyé. Les données restent dans le navigateur (Réglages → « Réinitialiser la démo » pour repartir de zéro).
Le vrai fonctionnement (Supabase + IA + SMS, sections 2 et 3) s'active dès que `VITE_SUPABASE_URL` est renseigné.

## 2. Brancher Supabase (données, photos, IA, SMS)

1. Crée un projet sur supabase.com, puis dans ce dossier :

```bash
npx supabase login
npx supabase link --project-ref TON_REF_PROJET
npx supabase db push
```

2. Mets les clés **dans les secrets Supabase** (jamais dans le front) :

| Secret | Rôle |
|---|---|
| `GARAGE_PIN` | Code d'accès de l'app (6 chiffres). Sans lui, toutes les fonctions refusent les appels. |
| `ANTHROPIC_API_KEY` | Toutes les fonctions IA. |
| `BREVO_API_KEY` (+ `SMS_EXPEDITEUR`, 11 caractères max) | Envoi des SMS par Brevo. |
| ou `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` | Envoi par Twilio, et réception des réponses des clients. |
| `DUREE_MAX_RECHERCHE_S` (facultatif) | Durée max d'une recherche de pièces, 135 s par défaut (offre gratuite : 150 s ; offre payante : jusqu'à 400 s). |

```bash
npx supabase secrets set GARAGE_PIN=482915 ANTHROPIC_API_KEY=sk-ant-...
npx supabase secrets set BREVO_API_KEY=xkeysib-... SMS_EXPEDITEUR=Marlot
```

3. Déploie les fonctions, puis remplis la base :

```bash
npx supabase functions deploy garage --no-verify-jwt
npx supabase functions deploy sms-entrant --no-verify-jwt
cp .env.example .env.local      # puis remplis VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY et GARAGE_PIN
npm run seed
```

(La base vide propose aussi un bouton « Remplir avec les données de démo », et Réglages → « Réinitialiser la démo » remet tout à la date du jour.)

**Réponses SMS des clients (Twilio)** : dans la console Twilio, numéro → *A message comes in* → `https://TON_REF_PROJET.supabase.co/functions/v1/sms-entrant` (POST). « STOP » désinscrit le client.

## 3. Déployer en HTTPS (micro et appareil photo du téléphone)

**Vercel**

```bash
npx vercel link
npx vercel env add VITE_SUPABASE_URL production
npx vercel env add VITE_SUPABASE_ANON_KEY production
npx vercel --prod
```

**ou Netlify**

```bash
npx netlify-cli init
npx netlify-cli env:set VITE_SUPABASE_URL https://TON_REF_PROJET.supabase.co
npx netlify-cli env:set VITE_SUPABASE_ANON_KEY ta_cle_publique
npx netlify-cli deploy --build --prod
```

Puis, dans l'app : Réglages → « Adresse publique de l'app » = l'URL Vercel/Netlify (pour les liens photo et réservation des SMS).
Test sur le téléphone en local : `npm run dev:https` (certificat auto-signé, à accepter une fois).

## Pour filmer

- Sur le téléphone, ouvre l'app puis « Ajouter à l'écran d'accueil » : elle s'ouvre en plein écran, sans barre du navigateur.
- Réglages → Documents de démo : carte grise et PV de contrôle technique **SPÉCIMEN** (infos inventées). Affiche-les en grand sur un écran et prends-les en photo, ou utilise les liens « SPÉCIMEN (démo) ».
- Les numéros des clients de démo sont dans la tranche réservée à la fiction par l'Arcep (06 39 98…) : mets **ton** numéro sur Sophie Lambert (Clio orange, « En réparation ») pour recevoir le SMS « Votre Clio est prête ».
- Atelier → interrupteur « Envoi automatique » : le SMS part seul dès qu'il est écrit.
- Une recherche de pièces prend 30 s à 2 min : les sites consultés défilent pendant ce temps.

## Garde-fous

- Aucune clé API dans le navigateur ; tables verrouillées (RLS) ; tout passe par l'Edge Function `garage`, protégée par le PIN.
- Les offres de pièces viennent uniquement de la recherche web : une offre dont le lien n'a pas été vu pendant la recherche est rejetée, chaque annonce est ouverte par le serveur (lien mort = offre retirée), chaque prix affiche « vu à [heure] sur [site] ».
- Un SMS n'est « envoyé » que si Brevo/Twilio l'a accepté. Sans clé SMS : bouton WhatsApp avec le message prêt.
- Vérifs : `npm run typecheck`, `npm run check:functions`, `npm run build`.
