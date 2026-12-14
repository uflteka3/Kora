import type { Artist, Track } from "../types";

const AUDIUS = "https://api.audius.co/v1";
const audiusKey = (import.meta as any).env?.VITE_AUDIUS_API_KEY as string | undefined;

function audiusUrl(path: string, params: Record<string, string> = {}) {
  const url = new URL(AUDIUS + path);
  url.searchParams.set("app_name", "KORA");
  if (audiusKey) url.searchParams.set("api_key", audiusKey);
  Object.entries(params).forEach(([name, value]) => url.searchParams.set(name, value));
  return url.toString();
}

async function audius(path: string, params?: Record<string, string>): Promise<any[]> {
  const response = await fetch(audiusUrl(path, params));
  if (!response.ok) throw new Error(`Les morceaux ne se chargent pas (${response.status}).`);
  return (await response.json()).data || [];
}

const picture = (images: any) => images?.["480x480"] || images?.["1000x1000"] || images?.["150x150"] || "";

export const audiusStream = (id: string) => audiusUrl(`/tracks/${encodeURIComponent(id)}/stream`);

const toTrack = (item: any): Track => ({
  source: "audius",
  id: String(item.id),
  title: item.title || "Sans titre",
  artist: item.user?.name || "Artiste inconnu",
  artistId: item.user?.id,
  image: picture(item.artwork) || picture(item.user?.profile_picture),
  duration: item.duration,
  url: item.permalink ? `https://audius.co${item.permalink}` : undefined
});

export const toArtist = (user: any): Artist => ({
  source: "audius",
  id: String(user.id),
  name: user.name || "Artiste",
  image: picture(user.profile_picture),
  cover: user.cover_photo?.["2000x"] || user.cover_photo?.["640x"] || "",
  followers: user.follower_count
});

const playable = (item: any) => item?.id && item.is_streamable !== false;

export async function trending(genre?: string) {
  const items = await audius("/tracks/trending", genre ? { genre, time: "month" } : { time: "week" });
  const users = new Map<string, Artist>();
  items.forEach((item) => item.user?.id && users.set(item.user.id, toArtist(item.user)));
  return { tracks: items.filter(playable).slice(0, 20).map(toTrack), artists: [...users.values()].slice(0, 12) };
}

export async function searchAudius(query: string) {
  const [tracks, users] = await Promise.all([
    audius("/tracks/search", { query }),
    audius("/users/search", { query }).catch(() => [])
  ]);
  return { tracks: tracks.filter(playable).slice(0, 20).map(toTrack), artists: users.slice(0, 8).map(toArtist) };
}

export async function artistDetails(id: string) {
  const [tracks, albums] = await Promise.all([
    audius(`/users/${encodeURIComponent(id)}/tracks`, { sort: "plays" }),
    audius(`/users/${encodeURIComponent(id)}/albums`).catch(() => [])
  ]);
  return {
    tracks: tracks.filter(playable).slice(0, 30).map(toTrack),
    albums: albums.map((album) => ({ id: String(album.id), name: album.playlist_name || "Album", image: picture(album.artwork) }))
  };
}

export const albumTracks = async (id: string) =>
  (await audius(`/playlists/${encodeURIComponent(id)}/tracks`)).filter(playable).map(toTrack);

async function getJson(url: string) {
  const response = await fetch(url);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Recherche indisponible.");
  return data;
}

// L'adresse d'écoute est celle que Jamendo renvoie pour ce titre.
export async function jamendoStream(id: string): Promise<string> {
  const data = await getJson("/api/jamendo?id=" + encodeURIComponent(id));
  const audio = data.tracks?.[0]?.audio;
  if (!audio) throw new Error("Ce titre n'est plus disponible.");
  return audio;
}

const jamendoTrack = (item: any): Track => ({
  source: "jamendo",
  id: String(item.id),
  title: item.name || "Sans titre",
  artist: item.artist_name || "Artiste inconnu",
  artistId: String(item.artist_id || ""),
  image: item.image || item.album_image || "",
  duration: Number(item.duration) || undefined,
  url: item.shareurl || `https://www.jamendo.com/track/${item.id}`
});

const deezerTrack = (item: any): Track => ({
  source: "deezer",
  id: String(item.id),
  title: item.title || "Sans titre",
  artist: item.artist?.name || "Artiste inconnu",
  artistId: item.artist?.id ? String(item.artist.id) : undefined,
  image: item.album?.cover_big || item.album?.cover_medium || "",
  duration: 30,
  url: item.link
});

const deezerArtists = (items: any[]) => [...new Map<string, Artist>(items.filter((item) => item.artist?.id).map((item) =>
  [String(item.artist.id), { source: "deezer", id: String(item.artist.id), name: item.artist.name, image: item.artist.picture_medium || "", cover: item.artist.picture_xl || "" }]
)).values()];

// Les adresses d'extraits expirent, on en demande une neuve avant chaque lecture.
export async function deezerPreview(id: string): Promise<string> {
  const data = await getJson("/api/deezer?track=" + encodeURIComponent(id));
  const preview = data.tracks?.[0]?.preview;
  if (!preview) throw new Error("Pas d'extrait pour ce titre.");
  return preview;
}

export async function hits() {
  const data = await getJson("/api/deezer");
  return { tracks: data.tracks.filter((item: any) => item.preview).map(deezerTrack) as Track[], artists: deezerArtists(data.tracks).slice(0, 12) };
}

// Titres complets : Jamendo et Audius, en alternance. Une source en panne n'arrête pas l'autre.
const alternate = (a: Track[], b: Track[]) => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter(Boolean);

export async function fullTracks(mood: { tag?: string; genre?: string }) {
  const [jamendo, open] = await Promise.allSettled([
    getJson("/api/jamendo" + (mood.tag ? `?tag=${mood.tag}` : "")),
    trending(mood.genre)
  ]);
  if (jamendo.status === "rejected" && open.status === "rejected") throw new Error("Les titres complets ne se chargent pas.");
  return alternate(
    jamendo.status === "fulfilled" ? jamendo.value.tracks.map(jamendoTrack) : [],
    open.status === "fulfilled" ? open.value.tracks : []
  );
}

export async function searchAll(query: string) {
  const [deezer, jamendo, open] = await Promise.allSettled([
    getJson("/api/deezer?q=" + encodeURIComponent(query)),
    getJson("/api/jamendo?q=" + encodeURIComponent(query)),
    searchAudius(query)
  ]);
  const full = alternate(
    jamendo.status === "fulfilled" ? jamendo.value.tracks.map(jamendoTrack) : [],
    open.status === "fulfilled" ? open.value.tracks : []
  );
  const previews: Track[] = deezer.status === "fulfilled" ? deezer.value.tracks.filter((item: any) => item.preview).map(deezerTrack) : [];
  const artists: Artist[] = [
    ...(deezer.status === "fulfilled" ? deezerArtists(deezer.value.tracks).slice(0, 5) : []),
    ...(jamendo.status === "fulfilled" ? jamendo.value.artists.map((item: any): Artist => ({ source: "jamendo", id: String(item.id), name: item.name, image: item.image || "" })) : []),
    ...(open.status === "fulfilled" ? open.value.artists.slice(0, 4) : [])
  ];
  const failed = [deezer, jamendo, open].every((r) => r.status === "rejected");
  if (failed) throw new Error("Recherche indisponible. Vérifie ta connexion.");
  return { full, previews, artists };
}

export async function artistPage(artist: Artist) {
  if (artist.source === "deezer") {
    const data = await getJson("/api/deezer?artist=" + encodeURIComponent(artist.id));
    return { tracks: data.tracks.filter((item: any) => item.preview).map(deezerTrack) as Track[], albums: [] };
  }
  if (artist.source === "jamendo") {
    const data = await getJson("/api/jamendo?artist=" + encodeURIComponent(artist.id));
    return {
      tracks: data.tracks.map(jamendoTrack) as Track[],
      albums: data.albums.map((album: any) => ({ id: String(album.id), name: album.name, image: album.image }))
    };
  }
  return artistDetails(artist.id);
}

export async function albumPage(artist: Artist, id: string): Promise<Track[]> {
  if (artist.source !== "jamendo") return albumTracks(id);
  return (await getJson("/api/jamendo?album=" + encodeURIComponent(id))).tracks.map(jamendoTrack);
}
