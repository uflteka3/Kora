# KORA

KORA est une expérience musicale orientée découverte, pensée mobile-first avec une identité visuelle originale.

## Démarrer
```bash
npm install
npm run dev
```

## Catalogue Boomplay (API officielle)
La recherche utilise le **Boomplay Open API**, pas le scraping du site consommateur.

1. Demande l'accès développeur auprès de Boomplay et crée une application.
2. Récupère les identifiants officiels `app_id` et `app_secret`.
3. Configure dans Vercel (Production, Preview et Development si nécessaire) :
   - `BOOMPLAY_APP_ID`
   - `BOOMPLAY_APP_SECRET`
4. Redéploie le projet.

Le serveur échange les identifiants contre un jeton OAuth, puis recherche titres, artistes, albums et playlists dans le marché BF. Les secrets restent côté serveur. Les résultats contiennent des métadonnées et des liens Boomplay ; ils ne donnent pas automatiquement une licence de streaming.

## Spotify
KORA ne scrape pas Spotify. Les conditions développeur de Spotify interdisent le crawling/scraping et limitent l'utilisation de sa plateforme et de ses contenus. Toute intégration Spotify éventuelle doit respecter les autorisations, les règles de marque et les restrictions applicables. Les lecteurs Spotify officiels peuvent être utilisés pour des contenus précis lorsque cela est autorisé, mais ils ne constituent pas une licence de catalogue pour KORA.

## Supabase
Le client est initialisé si `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` sont fournis.

## Déploiement
Compatible Vercel. Les variables `BOOMPLAY_APP_ID` et `BOOMPLAY_APP_SECRET` sont des secrets serveur : ne jamais les préfixer par `VITE_` ni les exposer au navigateur.
