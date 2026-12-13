# KORA

Application de découverte musicale, frontend Vite/React, backend serverless Vercel et comptes/favoris Supabase.

## Démarrer
```bash
npm install
npm run dev
```

## Variables Vercel
- `VITE_SUPABASE_URL`: URL du projet Supabase.
- `VITE_SUPABASE_ANON_KEY`: clé publishable Supabase (clé publique, utilisable côté navigateur).
- `RAPIDAPI_KEY`: clé RapidAPI secrète, uniquement utilisée par la fonction serverless.

Configurer les variables pour Production, Preview et Development, puis redéployer.

## Recherche musicale
La recherche appelle `POST https://audio-music-streaming.p.rapidapi.com/api/spotify_direct/search` depuis `/api/spotify_direct/search` côté serveur. Les résultats sont des métadonnées et liens Spotify ; cette API ne fournit pas nécessairement de flux audio intégral. La lecture se poursuit via Spotify.

## Supabase
L'authentification e-mail/mot de passe et les favoris utilisent les tables `profiles` et `favorites` sécurisées par RLS.
