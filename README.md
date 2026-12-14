# KORA

Lecteur de musique personnel : Vite/React, fonctions serveur Vercel, comptes et favoris Supabase.

## Sources
| Source | Lecture | Configuration |
|---|---|---|
| Mes MP3 | Titres complets, gardés dans le navigateur | Aucune |
| Jamendo | Titres complets (usage non commercial gratuit) | `JAMENDO_CLIENT_ID` |
| Audius | Titres complets | `VITE_AUDIUS_API_KEY` si nécessaire |
| Deezer | Extraits de 30 secondes | Aucune |

## Mise en route
1. Variables Vercel : voir `.env.example`.
2. Supabase : exécuter `supabase/favorites.sql` si la table `favorites` n'existe pas.
3. `npm install` puis `npm run dev` (les fonctions `/api` demandent `vercel dev`).

## Installation sur téléphone
Android : bouton « Installer » sur l'accueil. iPhone : Safari > Partager > Sur l'écran d'accueil.
