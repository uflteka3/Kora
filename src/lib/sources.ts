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
  if (!response.ok) throw new Error(`Audius ne répond pas (${response.status}).`);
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

const youtubeCache = new Map<string, Track[]>();

export async function searchYouTube(query: string): Promise<Track[]> {
  const cacheKey = query.toLowerCase();
  const cached = youtubeCache.get(cacheKey);
  if (cached) return cached;
  const data = await getJson("/api/youtube/search?q=" + encodeURIComponent(query));
  const decode = (text: string) => new DOMParser().parseFromString(text, "text/html").documentElement.textContent || text;
  const tracks: Track[] = (data.items || []).map((item: any) => ({
    ...item,
    source: "youtube",
    title: decode(item.title),
    artist: decode(item.artist),
    url: "https://www.youtube.com/watch?v=" + item.id
  }));
  youtubeCache.set(cacheKey, tracks);
  return tracks;
}

export async function searchSpotify(query: string): Promise<Track[]> {
  const data = await getJson("/api/spotify_direct/search?q=" + encodeURIComponent(query));
  return (data.results?.tracks || []).map((item: any) => ({
    source: "spotify",
    id: item.id,
    title: item.title,
    artist: item.subtitle,
    image: item.image || "",
    duration: Number(item.duration) || undefined,
    url: item.url
  }));
}
