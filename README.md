# KORA

Lecteur de musique personnel : Vite/React, fonctions serveur Vercel, comptes et favoris Supabase.

## Sources
| Source | Lecture | Configuration |
|---|---|---|
| Mes MP3 | Audio, fichiers gardés dans le navigateur | Aucune |
| Audius | Audio en titres complets | `VITE_AUDIUS_API_KEY` si nécessaire |
| YouTube | Lecteur vidéo officiel, visible, en pause si la page est masquée | `YOUTUBE_API_KEY` (100 recherches par jour par défaut) |

## Mise en route
1. Variables Vercel : voir `.env.example`.
2. Supabase : exécuter `supabase/favorites.sql` dans le SQL Editor.
3. `npm install` puis `npm run dev` (les fonctions `/api` demandent `vercel dev`).

## Clé YouTube
Google Cloud Console > nouveau projet > activer « YouTube Data API v3 » > Identifiants > Créer une clé API. La restreindre à cette API.

## Installation sur téléphone
Android : bouton « Installer » sur l'accueil. iPhone : Safari > Partager > Sur l'écran d'accueil.
