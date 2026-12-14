import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import { albumPage, artistPage, fullTracks, hits, searchAll } from "./lib/sources";
import { importFiles, listLocal, removeLocal } from "./lib/local";
import { useStored } from "./lib/storage";
import { usePlayer } from "./player/usePlayer";
import { FullPlayer, MiniPlayer } from "./player/PlayerViews";
import { ArtistRow, Cover, Section, Shelf, TrackList } from "./components";
import { Icon, type IconName } from "./icons";
import { trackKey, type Artist, type Track } from "./types";
import { useInstall } from "./lib/pwa";

type View = "home" | "explore" | "library" | "profile" | "artist";

const GENRES = ["Afrobeats", "Coupé-décalé", "Rap burkinabè", "Gospel", "Amapiano", "Mandingue", "Reggae", "Zouglou"];
const FILTERS = [["all", "Tout"], ["full", "Titres complets"], ["hits", "Hits"], ["mine", "Mes MP3"]] as const;
const MOODS: { label: string; tag?: string; genre?: string; icon: IconName }[] = [
  { label: "Tendances", icon: "trend" },
  { label: "Hip-hop", tag: "hiphop", genre: "Hip-Hop/Rap", icon: "drum" },
  { label: "R&B", tag: "rnb", genre: "R&B/Soul", icon: "moon" },
  { label: "Électro", tag: "electronic", genre: "Electronic", icon: "spark" }
];
const NAV: { view: View; label: string; icon: IconName }[] = [
  { view: "home", label: "Accueil", icon: "home" },
  { view: "explore", label: "Rechercher", icon: "search" },
  { view: "library", label: "Bibliothèque", icon: "library" },
  { view: "profile", label: "Profil", icon: "user" }
];
const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Bonjour" : hour < 18 ? "Bon après-midi" : "Bonsoir";
};

export default function App() {
  const [view, setView] = useState<View>("home");
  const [expanded, setExpanded] = useState(false);
  const [savedRecent, setRecent] = useStored<Track[]>("kora.recent", []);
  const [savedFavorites, setFavorites] = useStored<Track[]>("kora.favorites", []);
  const [follows, setFollows] = useStored<string[]>("kora.follows", []);
  const player = usePlayer((track) =>
    setRecent((list) => [track, ...list.filter((t) => trackKey(t) !== trackKey(track))].slice(0, 12)));

  // Les anciens titres d'une source retirée ne sont plus lisibles.
  const readable = (t: Track) => ["audius", "jamendo", "deezer", "local"].includes(t.source);
  const recent = savedRecent.filter(readable);
  const favorites = savedFavorites.filter(readable);
  const install = useInstall();

  const [sleep, setSleep] = useState(0);
  useEffect(() => {
    if (!sleep) return;
    const timer = window.setTimeout(() => { player.pause(); setSleep(0); }, sleep * 60000);
    return () => window.clearTimeout(timer);
  }, [sleep]);

  const [mood, setMood] = useState(MOODS[0]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const [full, setFull] = useState<Track[]>([]);
  const [fullState, setFullState] = useState("Chargement des titres…");
  const [top, setTop] = useState<{ tracks: Track[]; artists: Artist[] }>({ tracks: [], artists: [] });
  const [topState, setTopState] = useState("Chargement des hits…");

  const [local, setLocal] = useState<Track[]>([]);
  const [query, setQuery] = useState("");
  const empty = { full: [] as Track[], previews: [] as Track[], artists: [] as Artist[] };
  const [results, setResults] = useState(empty);
  const [searchState, setSearchState] = useState("");
  const searchId = useRef(0);

  const [artist, setArtist] = useState<Artist | null>(null);
  const [artistData, setArtistData] = useState<{ tracks: Track[]; albums: { id: string; name: string; image: string }[] }>({ tracks: [], albums: [] });
  const [artistState, setArtistState] = useState("");

  const [libraryState, setLibraryState] = useState("");

  const [session, setSession] = useState<Session | null>(null);
  const [auth, setAuth] = useState({ email: "", password: "", signup: false, message: "", busy: false });

  const play = (list: Track[], at: number) => player.play(list, at);

  const go = (next: View) => { setView(next); setExpanded(false); window.scrollTo(0, 0); };

  useEffect(() => {
    let live = true;
    setFull([]);
    setFullState("Chargement des titres…");
    fullTracks(mood)
      .then((tracks) => { if (live) { setFull(tracks); setFullState(tracks.length ? "" : "Aucun titre pour cette humeur."); } })
      .catch(() => live && setFullState("Pas de connexion aux morceaux. Tes MP3 restent disponibles dans la bibliothèque."));
    return () => { live = false; };
  }, [mood]);

  useEffect(() => {
    hits()
      .then((data) => { setTop(data); setTopState(""); })
      .catch(() => setTopState("Les hits ne se chargent pas pour le moment."));
  }, []);

  const search = async (text: string) => {
    const id = ++searchId.current;
    setResults(empty);
    if (text.length < 2) return setSearchState("");
    setSearchState("Recherche…");
    try {
      const data = await searchAll(text);
      if (id !== searchId.current) return;
      setResults(data);
      setSearchState(data.full.length || data.previews.length || data.artists.length ? "" : "Aucun résultat à ce nom.");
    } catch (error) {
      if (id === searchId.current) setSearchState(error instanceof Error ? error.message : "Recherche indisponible.");
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => search(query.trim()), 400);
    return () => window.clearTimeout(timer);
  }, [query]);

  const searchFor = (text: string) => { setQuery(text); go("explore"); };
  const featured = full[0];

  const text = query.trim();
  const mine = text.length >= 2 ? local.filter((t) => `${t.title} ${t.artist}`.toLowerCase().includes(text.toLowerCase())) : [];

  // Un mélange de titres complets : mes fichiers, mes favoris et ceux du moment.
  const playMix = () => {
    const pool = [...new Map([...local, ...favorites, ...full].filter((t) => t.source !== "deezer").map((t) => [trackKey(t), t])).values()];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    if (pool.length) play(pool, 0);
  };

  const openArtist = async (next: Artist) => {
    setArtist(next); setArtistData({ tracks: [], albums: [] }); setArtistState("Chargement…"); go("artist");
    try {
      const data = await artistPage(next);
      setArtistData(data);
      setArtistState(data.tracks.length ? "" : "Aucun titre disponible.");
    } catch {
      setArtistState("Impossible de charger cet artiste.");
    }
  };

  const openAlbum = async (id: string) => {
    try {
      const tracks = await albumPage(artist!, id);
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
    <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement)?.blur(); }}>
      <Icon name="search" size={18} />
      <input type="search" value={query} placeholder="Un titre, un artiste…" aria-label="Rechercher"
        onChange={(e) => setQuery(e.target.value)} />
    </form>
  );

  return (
    <div className={`app${player.track ? " has-track" : ""}`}>
      <nav className="nav" aria-label="Navigation">
        <b className="brand">KORA</b>
        {NAV.map((item) => (
          <button key={item.view} className={view === item.view ? "active" : ""} onClick={() => go(item.view)}>
            <Icon name={item.icon} size={22} /><span>{item.label}</span>
          </button>
        ))}
      </nav>

      <main className="page">
        {view === "home" && (
          <>
            <header className="hello">
              <h1>{greeting()}</h1>
              <button className="avatar" onClick={() => go("profile")} aria-label="Mon profil">
                {session ? session.user.email?.[0].toUpperCase() : <Icon name="user" />}
              </button>
            </header>
            <div className="filters">
              {FILTERS.map(([id, label]) => <button key={id} className="pill" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}
            </div>

            {filter === "all" && recent.length > 0 && (
              <div className="quick">
                {recent.slice(0, 6).map((track, i) => (
                  <button key={trackKey(track)} onClick={() => play(recent, i)}><Cover src={track.image} seed={track.title} /><b>{track.title}</b></button>
                ))}
              </div>
            )}

            {(filter === "all" || filter === "full") && (
              <>
                {featured && (
                  <div className="featured">
                    <Cover src={featured.image} seed={featured.title} />
                    <div>
                      <small>À la une, en entier</small>
                      <h2>{featured.title}</h2>
                      <p>{featured.artist}</p>
                      <span>
                        <button className="button" onClick={() => play(full, 0)}><Icon name="play" size={16} /> Écouter</button>
                        <button className="pill" onClick={playMix}><Icon name="shuffle" size={16} /> Mon mélange</button>
                      </span>
                    </div>
                  </div>
                )}
                <div className="filters">
                  {MOODS.map((m) => <button key={m.label} className="pill" aria-pressed={mood === m} onClick={() => setMood(m)}>{m.label}</button>)}
                </div>
                <Section title="Titres complets" action={full.length ? "Tout lire" : undefined} onAction={() => play(full, 0)}>
                  {fullState && <p className="notice">{fullState}</p>}
                  <Shelf tracks={full.slice(1, 15)} current={player.track} onPlay={(i) => play(full, i + 1)} />
                  <p className="credit">Jamendo et Audius</p>
                </Section>
              </>
            )}

            {install.available && (
              <div className="install">
                <span><b>Installe Kora</b><small>{install.hint || "Une icône sur ton écran, comme une vraie application."}</small></span>
                {!install.hint && <button className="pill" onClick={install.prompt}>Installer</button>}
                <button className="chip" onClick={install.dismiss} aria-label="Masquer">✕</button>
              </div>
            )}

            {(filter === "all" || filter === "hits") && (
              <>
                <Section title="Top 10 des hits">
                  <p className="credit">Extraits de 30 secondes, fournis par Deezer</p>
                  {topState && <p className="notice">{topState}</p>}
                  <div className="ranking">
                    <TrackList tracks={top.tracks.slice(0, 10)} current={player.track} onPlay={(i) => play(top.tracks, i)} />
                  </div>
                </Section>
                {top.artists.length > 0 && <Section title="Artistes populaires"><ArtistRow artists={top.artists} onOpen={openArtist} /></Section>}
              </>
            )}

            {filter === "mine" && (
              <Section title="Mes MP3" action="Gérer" onAction={() => go("library")}>
                {local.length
                  ? <TrackList tracks={local} current={player.track} onPlay={(i) => play(local, i)} />
                  : <p className="notice">Aucun fichier. Importe tes morceaux depuis la bibliothèque.</p>}
              </Section>
            )}
          </>
        )}

        {view === "explore" && (
          <>
            <h1>Rechercher</h1>
            {searchBox}
            {!text && (
              <Section title="Parcourir">
                <div className="genres">
                  {GENRES.map((name, i) => <button key={name} className={`tone-${i % 4}`} onClick={() => searchFor(name)}>{name}<Icon name="music" size={44} /></button>)}
                </div>
              </Section>
            )}
            {searchState && <p className="notice" role="status">{searchState}</p>}
            {mine.length > 0 && <Section title="Dans tes fichiers"><TrackList tracks={mine} current={player.track} onPlay={(i) => play(mine, i)} /></Section>}
            {results.full.length > 0 && (
              <Section title="Titres complets">
                <TrackList tracks={results.full.slice(0, 8)} current={player.track} onPlay={(i) => play(results.full, i)}
                  onArtist={(t) => openArtist({ source: t.source, id: t.artistId!, name: t.artist, image: t.image })} />
                <p className="credit">Jamendo et Audius</p>
              </Section>
            )}
            {results.artists.length > 0 && <Section title="Artistes"><ArtistRow artists={results.artists} onOpen={openArtist} /></Section>}
            {results.previews.length > 0 && (
              <Section title="Hits en extrait">
                <p className="credit">Extraits de 30 secondes, fournis par Deezer</p>
                <TrackList tracks={results.previews.slice(0, 10)} current={player.track} onPlay={(i) => play(results.previews, i)}
                  onArtist={(t) => openArtist({ source: "deezer", id: t.artistId!, name: t.artist, image: t.image })} />
              </Section>
            )}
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
            {artist.followers !== undefined && <p className="muted">{artist.followers.toLocaleString("fr-FR")} abonnés</p>}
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

      {!expanded && <MiniPlayer player={player} liked={isLiked(player.track)} onLike={toggleLike} onOpen={() => setExpanded(true)} />}
      {expanded && <FullPlayer sleep={sleep} onSleep={setSleep} player={player} liked={isLiked(player.track)} onLike={toggleLike} onClose={() => setExpanded(false)} />}
    </div>
  );
}
