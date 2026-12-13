import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import { albumTracks, artistDetails, searchAudius, searchSpotify, searchYouTube, trending } from "./lib/sources";
import { importFiles, listLocal, removeLocal } from "./lib/local";
import { useStored } from "./lib/storage";
import { usePlayer } from "./player/usePlayer";
import { FullPlayer, MiniPlayer, VideoDock } from "./player/PlayerViews";
import { ArtistRow, Cover, Section, TrackList } from "./components";
import { Icon, type IconName } from "./icons";
import { trackKey, type Artist, type Source, type Track } from "./types";

type View = "home" | "explore" | "library" | "profile" | "artist";

const PLAYLISTS = ["Afrobeats", "Coupé-décalé", "Gospel", "Rap burkinabè", "Amapiano", "Mandingue"];
const MOODS: { label: string; genre?: string; icon: IconName }[] = [
  { label: "Tendances", icon: "trend" },
  { label: "Hip-hop", genre: "Hip-Hop/Rap", icon: "drum" },
  { label: "R&B", genre: "R&B/Soul", icon: "moon" },
  { label: "Électro", genre: "Electronic", icon: "spark" }
];
const NAV: { view: View; label: string; icon: IconName }[] = [
  { view: "home", label: "Accueil", icon: "home" },
  { view: "explore", label: "Explorer", icon: "compass" },
  { view: "library", label: "Bibliothèque", icon: "library" },
  { view: "profile", label: "Profil", icon: "user" }
];
const SEARCH_SOURCES: { source: Source; label: string }[] = [
  { source: "audius", label: "Audius" },
  { source: "youtube", label: "YouTube" },
  { source: "spotify", label: "Spotify" }
];

export default function App() {
  const [view, setView] = useState<View>("home");
  const [expanded, setExpanded] = useState(false);
  const [recent, setRecent] = useStored<Track[]>("kora.recent", []);
  const [favorites, setFavorites] = useStored<Track[]>("kora.favorites", []);
  const [follows, setFollows] = useStored<string[]>("kora.follows", []);
  const player = usePlayer((track) =>
    setRecent((list) => [track, ...list.filter((t) => trackKey(t) !== trackKey(track))].slice(0, 12)));

  const [mood, setMood] = useState(MOODS[0]);
  const [home, setHome] = useState<{ tracks: Track[]; artists: Artist[] }>({ tracks: [], artists: [] });
  const [homeState, setHomeState] = useState("Chargement des titres…");

  const [query, setQuery] = useState("");
  const [source, setSource] = useState<Source>("audius");
  const [results, setResults] = useState<{ tracks: Track[]; artists: Artist[] }>({ tracks: [], artists: [] });
  const [searchState, setSearchState] = useState("");
  const searchId = useRef(0);

  const [artist, setArtist] = useState<Artist | null>(null);
  const [artistData, setArtistData] = useState<{ tracks: Track[]; albums: { id: string; name: string; image: string }[] }>({ tracks: [], albums: [] });
  const [artistState, setArtistState] = useState("");

  const [local, setLocal] = useState<Track[]>([]);
  const [libraryState, setLibraryState] = useState("");

  const [session, setSession] = useState<Session | null>(null);
  const [auth, setAuth] = useState({ email: "", password: "", signup: false, message: "", busy: false });

  const play = (list: Track[], at: number) => {
    player.play(list, at);
    // Vidéo et Spotify ont besoin d'être à l'écran : on ouvre le grand lecteur.
    if (list[at].source === "youtube" || list[at].source === "spotify") setExpanded(true);
  };

  const go = (next: View) => { setView(next); setExpanded(false); window.scrollTo(0, 0); };

  useEffect(() => {
    let live = true;
    setHomeState("Chargement des titres…");
    setHome((h) => ({ ...h, tracks: [] }));
    trending(mood.genre)
      .then((data) => { if (live) { setHome(data); setHomeState(data.tracks.length ? "" : "Aucun titre pour cette humeur."); } })
      .catch(() => live && setHomeState("Audius est injoignable. Vérifie ta connexion, ou importe tes MP3."));
    return () => { live = false; };
  }, [mood]);

  const runSearch = async (text: string, from: Source) => {
    const id = ++searchId.current;
    setResults({ tracks: [], artists: [] });
    if (text.trim().length < 2) return setSearchState("");
    setSearchState("Recherche…");
    try {
      const data = from === "audius"
        ? await searchAudius(text.trim())
        : { tracks: await (from === "youtube" ? searchYouTube : searchSpotify)(text.trim()), artists: [] };
      if (id !== searchId.current) return;
      setResults(data);
      setSearchState(data.tracks.length || data.artists.length ? "" : "Aucun résultat. Essaie une autre source ou un autre nom.");
    } catch (error) {
      if (id === searchId.current) setSearchState(error instanceof Error ? error.message : "Recherche indisponible.");
    }
  };

  // Audius cherche pendant la saisie. YouTube et Spotify attendent la validation (quotas limités).
  useEffect(() => {
    if (source !== "audius") return;
    const timer = window.setTimeout(() => runSearch(query, "audius"), 400);
    return () => window.clearTimeout(timer);
  }, [query, source]);

  const chooseSource = (next: Source) => {
    setSource(next);
    searchId.current++;
    setResults({ tracks: [], artists: [] });
    setSearchState("");
    if (next !== "audius") runSearch(query, next);
  };

  const searchFor = (text: string, from: Source = "audius") => {
    setQuery(text); setSource(from); go("explore");
    if (from !== "audius") runSearch(text, from);
  };

  const openArtist = async (next: Artist) => {
    setArtist(next); setArtistData({ tracks: [], albums: [] }); setArtistState("Chargement…"); go("artist");
    try {
      const data = await artistDetails(next.id);
      setArtistData(data);
      setArtistState(data.tracks.length ? "" : "Aucun titre disponible.");
    } catch {
      setArtistState("Impossible de charger cet artiste.");
    }
  };

  const openAlbum = async (id: string) => {
    try {
      const tracks = await albumTracks(id);
      if (tracks.length) play(tracks, 0);
    } catch {
      setArtistState("Impossible de charger cet album.");
    }
  };

  const reloadLocal = () => listLocal().then(setLocal).catch(() => setLibraryState("Ce navigateur bloque l'enregistrement des fichiers."));
  useEffect(() => { reloadLocal(); }, []);

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setLibraryState("Importation…");
    try {
      await importFiles([...files]);
      await reloadLocal();
      setLibraryState("");
      navigator.storage?.persist?.();
    } catch {
      setLibraryState("Importation impossible : la mémoire du navigateur est peut-être pleine.");
    }
  };

  const deleteLocal = async (track: Track) => {
    await removeLocal(track.id);
    setFavorites((list) => list.filter((t) => trackKey(t) !== trackKey(track)));
    setRecent((list) => list.filter((t) => trackKey(t) !== trackKey(track)));
    reloadLocal();
  };

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session) return;
    supabase.from("favorites").select("provider,provider_item_id,title,subtitle,artwork_url,item_url").eq("user_id", session.user.id)
      .then(({ data }) => data && setFavorites((mine) => {
        const merged = new Map(mine.map((t) => [trackKey(t), t]));
        data.forEach((row: any) => {
          const track: Track = { source: row.provider, id: row.provider_item_id, title: row.title, artist: row.subtitle || "", image: row.artwork_url || "", url: row.item_url || undefined };
          merged.set(trackKey(track), track);
        });
        return [...merged.values()];
      }));
  }, [session?.user.id]);

  const isLiked = (track?: Track) => !!track && favorites.some((t) => trackKey(t) === trackKey(track));

  // Favoris gardés sur l'appareil, et copiés dans Supabase quand on est connecté.
  const toggleLike = async () => {
    const track = player.track;
    if (!track) return;
    const was = isLiked(track);
    setFavorites((list) => was ? list.filter((t) => trackKey(t) !== trackKey(track)) : [track, ...list]);
    if (!supabase || !session || track.source === "local") return;
    const table = supabase.from("favorites");
    const { error } = was
      ? await table.delete().eq("user_id", session.user.id).eq("provider", track.source).eq("provider_item_id", track.id)
      : await table.insert({ user_id: session.user.id, provider: track.source, provider_item_id: track.id, item_type: "track", title: track.title, subtitle: track.artist, artwork_url: track.image || null, item_url: track.url || null });
    if (error) console.warn("Favori non synchronisé :", error.message);
  };

  const submitAuth = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return setAuth((a) => ({ ...a, message: "Supabase n'est pas configuré dans Vercel." }));
    setAuth((a) => ({ ...a, busy: true, message: "" }));
    const credentials = { email: auth.email, password: auth.password };
    const { data, error } = auth.signup ? await supabase.auth.signUp(credentials) : await supabase.auth.signInWithPassword(credentials);
    const message = error ? error.message : auth.signup && !data.session ? "Compte créé. Confirme ton e-mail." : "";
    setAuth((a) => ({ ...a, busy: false, message, password: error ? a.password : "" }));
  };

  const importButton = (
    <label className="button">
      <Icon name="upload" size={18} /> Importer des MP3
      <input type="file" accept="audio/*,.mp3,.m4a" multiple onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
    </label>
  );

  const searchBox = (
    <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); if (view !== "explore") go("explore"); runSearch(query, source); }}>
      <Icon name="search" size={18} />
      <input type="search" value={query} placeholder="Titre ou artiste" aria-label="Rechercher"
        onChange={(e) => { setQuery(e.target.value); if (view !== "explore") go("explore"); }} />
    </form>
  );

  return (
    <div className={`app${player.track ? " has-track" : ""}${player.track?.source === "youtube" ? " has-video" : ""}`}>
      <nav className="nav" aria-label="Navigation">
        <b className="brand">KORA</b>
        {NAV.map((item) => (
          <button key={item.view} className={view === item.view ? "active" : ""} onClick={() => go(item.view)}>
            <Icon name={item.icon} size={22} /><span>{item.label}</span>
          </button>
        ))}
      </nav>

      <main className="page">
        {(view === "home" || view === "explore") && (
          <>
            {view === "home" ? (
              <header className="hello">
                <h1>Ton son,<br />ton monde</h1>
                <button className="avatar" onClick={() => go("profile")} aria-label="Mon profil">
                  {session ? session.user.email?.[0].toUpperCase() : <Icon name="user" />}
                </button>
              </header>
            ) : <h1>Explorer</h1>}
            {searchBox}
          </>
        )}

        {view === "home" && (
          <>
            <Section title="Playlists à explorer">
              <div className="scroller">
                {PLAYLISTS.map((name, i) => (
                  <button key={name} className={`playlist tone-${i % 4}`} onClick={() => searchFor(name)}>
                    <Icon name="music" size={30} /><span>{name}</span>
                  </button>
                ))}
              </div>
            </Section>
            <Section title="Tes sources">
              <div className="categories">
                <button className="tone-1" onClick={() => go("library")}><Icon name="music" size={20} />Mes MP3</button>
                <button className="tone-2" onClick={() => searchFor(query || "Afrobeats")}><Icon name="compass" size={20} />Audius</button>
                <button className="tone-3" onClick={() => searchFor(query, "youtube")}><Icon name="video" size={20} />YouTube</button>
              </div>
            </Section>
            <Section title="Selon ton humeur">
              <div className="moods">
                {MOODS.map((m) => (
                  <button key={m.label} className={mood === m ? "active" : ""} aria-pressed={mood === m} onClick={() => setMood(m)}>
                    <i><Icon name={m.icon} size={24} /></i>{m.label}
                  </button>
                ))}
              </div>
            </Section>
            <Section title="Titres du moment" action={home.tracks.length ? "Tout lire" : undefined} onAction={() => play(home.tracks, 0)}>
              {homeState && <p className="notice">{homeState}</p>}
              <div className="scroller">
                {home.tracks.slice(0, 10).map((track, i) => (
                  <button key={track.id} className="release" onClick={() => play(home.tracks, i)}>
                    <Cover src={track.image} seed={track.title} /><b>{track.title}</b><small>{track.artist}</small>
                  </button>
                ))}
              </div>
            </Section>
            {home.artists.length > 0 && <Section title="Artistes à découvrir"><ArtistRow artists={home.artists} onOpen={openArtist} /></Section>}
            {recent.length > 0 && (
              <Section title="Écoutés récemment" action="Effacer" onAction={() => setRecent([])}>
                <TrackList tracks={recent.slice(0, 5)} current={player.track} onPlay={(i) => play(recent, i)} />
              </Section>
            )}
          </>
        )}

        {view === "explore" && (
          <>
            <div className="tabs" role="tablist">
              {SEARCH_SOURCES.map((s) => (
                <button key={s.source} role="tab" aria-selected={source === s.source} onClick={() => chooseSource(s.source)}>{s.label}</button>
              ))}
            </div>
            {source !== "audius" && <button className="button wide" onClick={() => runSearch(query, source)}>Chercher sur {source === "youtube" ? "YouTube" : "Spotify"}</button>}
            {searchState && <p className="notice" role="status">{searchState}</p>}
            {results.artists.length > 0 && <Section title="Artistes"><ArtistRow artists={results.artists} onOpen={openArtist} /></Section>}
            {results.tracks.length > 0 && (
              <Section title="Titres">
                <TrackList tracks={results.tracks} current={player.track} onPlay={(i) => play(results.tracks, i)}
                  onArtist={(t) => openArtist({ source: "audius", id: t.artistId!, name: t.artist, image: t.image })} />
              </Section>
            )}
            {!query && <p className="notice">Tape un nom pour chercher.</p>}
          </>
        )}

        {view === "artist" && artist && (
          <div className="artist">
            <div className="hero">
              <Cover src={artist.cover || artist.image} seed={artist.name} />
              <button className="round" onClick={() => go("home")} aria-label="Retour"><Icon name="back" /></button>
              <h1>{artist.name}</h1>
            </div>
            <button className="pill" aria-pressed={follows.includes(artist.id)}
              onClick={() => setFollows((list) => list.includes(artist.id) ? list.filter((x) => x !== artist.id) : [...list, artist.id])}>
              {follows.includes(artist.id) ? "Suivi" : "Suivre"}
            </button>
            {artist.followers !== undefined && <p className="muted">{artist.followers.toLocaleString("fr-FR")} abonnés sur Audius</p>}
            {artistData.albums.length > 0 && (
              <Section title="Discographie">
                <div className="scroller">
                  {artistData.albums.map((album) => (
                    <button key={album.id} className="release" onClick={() => openAlbum(album.id)}>
                      <Cover src={album.image} seed={album.name} /><b>{album.name}</b><small>Album</small>
                    </button>
                  ))}
                </div>
              </Section>
            )}
            {artistState && <p className="notice">{artistState}</p>}
            {artistData.tracks.length > 0 && (
              <Section title="Titres populaires">
                <TrackList tracks={artistData.tracks} current={player.track} onPlay={(i) => play(artistData.tracks, i)} />
                <button className="button wide play-all" onClick={() => play(artistData.tracks, 0)}><Icon name="play" size={16} /> Tout lire</button>
              </Section>
            )}
          </div>
        )}

        {view === "library" && (
          <>
            <h1>Bibliothèque</h1>
            {importButton}
            <p className="muted">Tes fichiers restent sur cet appareil. Nomme-les « Artiste - Titre » pour un classement automatique.</p>
            {libraryState && <p className="notice" role="status">{libraryState}</p>}
            <Section title="Mes MP3" action={local.length ? "Tout lire" : undefined} onAction={() => play(local, 0)}>
              {local.length
                ? <TrackList tracks={local} current={player.track} onPlay={(i) => play(local, i)} onRemove={deleteLocal} />
                : <p className="notice">Aucun fichier pour le moment. Importe tes morceaux pour les écouter sans connexion internet tant que cette page reste ouverte.</p>}
            </Section>
            <Section title="Favoris">
              {favorites.length
                ? <TrackList tracks={favorites} current={player.track} onPlay={(i) => play(favorites, i)} />
                : <p className="notice">Touche le cœur dans le lecteur pour garder un titre ici.</p>}
            </Section>
          </>
        )}

        {view === "profile" && (
          <>
            <h1>Profil</h1>
            {session ? (
              <>
                <p>{session.user.email}</p>
                <button className="button" onClick={() => supabase?.auth.signOut()}>Se déconnecter</button>
              </>
            ) : (
              <form className="auth" onSubmit={submitAuth}>
                <p className="muted">Connecte-toi pour retrouver tes favoris sur tes autres appareils.</p>
                <input type="email" required autoComplete="email" placeholder="Adresse e-mail" value={auth.email} onChange={(e) => setAuth({ ...auth, email: e.target.value })} />
                <input type="password" required minLength={6} placeholder="Mot de passe" autoComplete={auth.signup ? "new-password" : "current-password"} value={auth.password} onChange={(e) => setAuth({ ...auth, password: e.target.value })} />
                {auth.message && <p className="notice" role="alert">{auth.message}</p>}
                <button className="button" disabled={auth.busy}>{auth.signup ? "Créer mon compte" : "Se connecter"}</button>
                <button type="button" className="link" onClick={() => setAuth({ ...auth, signup: !auth.signup, message: "" })}>{auth.signup ? "J'ai déjà un compte" : "Créer un compte"}</button>
              </form>
            )}
          </>
        )}
      </main>

      {!expanded && <MiniPlayer player={player} onOpen={() => setExpanded(true)} />}
      {expanded && <FullPlayer player={player} liked={isLiked(player.track)} onLike={toggleLike} onClose={() => setExpanded(false)} />}
      <VideoDock player={player} expanded={expanded} />
    </div>
  );
}
