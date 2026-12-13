# KORA 🎵
Une expérience musicale web responsive pour découvrir, rechercher et organiser sa musique.

## Démarrer
```bash
npm install
npm run dev
```
Copie `.env.example` vers `.env` pour connecter Supabase.

## RapidAPI
Le point serveur `/api/music/search?q=...` attend `RAPIDAPI_KEY` et `RAPIDAPI_HOST`. Il utilise un adaptateur initial `/search?q=` : adapte ce chemin et la normalisation au fournisseur choisi. Ne place jamais la clé RapidAPI dans une variable `VITE_*`.

## Supabase
Le client est initialisé si `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` sont fournis. Sans ces variables, l'application reste utilisable en mode local.

## Déploiement
Compatible Vercel. Configure les variables d'environnement serveur et client nécessaires avant le déploiement.

**Droits musicaux :** l'accès à une API ne donne pas automatiquement le droit de diffuser ses morceaux. Utilise uniquement des flux et métadonnées que ton fournisseur t'autorise à exploiter.
