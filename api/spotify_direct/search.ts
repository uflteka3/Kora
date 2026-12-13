type RawItem = Record<string, any>;
const empty = { tracks: [], artists: [], albums: [], playlists: [] };
const unwrap = (payload: any): any[] => {
  const roots = [payload, payload?.data, payload?.result, payload?.results, payload?.response, payload?.data?.data];
  for (const root of roots) {
    if (Array.isArray(root)) return root;
    for (const key of ["items", "tracks", "artists", "albums", "playlists", "data"]) {
      const value = root?.[key];
      if (Array.isArray(value)) return value;
      if (Array.isArray(value?.items)) return value.items;
    }
  }
  return [];
};
const collection = (payload: any, key: string): RawItem[] => {
  const roots = [payload, payload?.data, payload?.result, payload?.results, payload?.response];
  for (const root of roots) {
    const value = root?.[key];
    if (Array.isArray(value)) return value;
    if (Array.isArray(value?.items)) return value.items;
    if (Array.isArray(value?.data)) return value.data;
  }
  return [];
};
const firstImage = (item: RawItem) => item?.images?.[0]?.url || item?.album?.images?.[0]?.url || item?.album_image || item?.album_image_url || item?.album_artwork || item?.artwork_url || item?.thumbnail || item?.image_url || item?.image || item?.artwork || item?.cover || item?.cover_url || "";
const artistsText = (item: RawItem) => {
  const direct = item?.artist_name || item?.artist_names || item?.artists_names || item?.subtitle || item?.album_artist;
  if (typeof direct === "string" && direct.trim()) return direct;
  const artists = item?.artists || item?.artist || item?.creator || [];
  if (typeof artists === "string") return artists;
  if (!Array.isArray(artists)) return artists?.name || "";
  return artists.map((artist: any) => typeof artist === "string" ? artist : artist?.name || "").filter(Boolean).join(", ");
};const normalize = (item: RawItem, kind: string) => ({
  id: String(item?.id || item?.uri || item?.spotify_id || item?.url || item?.permalink_url || ""),
  title: String(item?.name || item?.title || item?.track_name || "Sans titre"),
  subtitle: artistsText(item) || item?.album?.name || item?.album_name || item?.owner?.display_name || item?.description || "Artiste à découvrir",
  image: firstImage(item),
  url: item?.external_urls?.spotify || item?.spotify_url || item?.spotify_link || item?.track_url || item?.url || item?.permalink_url || (item?.id && kind === "Titre" ? `https://open.spotify.com/track/${item.id}` : item?.id && kind === "Artiste" ? `https://open.spotify.com/artist/${item.id}` : item?.id && kind === "Album" ? `https://open.spotify.com/album/${item.id}` : ""),
  preview: item?.preview_url || item?.preview || item?.audio_preview_url || "",
  kind,
  duration: item?.duration_ms ? String(Math.round(item.duration_ms / 1000)) : ""
});
export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=300");
  if (req.method !== "GET") return res.status(405).json({ error: "Méthode non autorisée." });
  const q = String(req.query.q || "").trim().slice(0, 100);
  if (q.length < 2) return res.status(400).json({ error: "Saisis au moins deux caractères." });
  const key = (globalThis as any).process?.env?.RAPIDAPI_KEY;
  if (!key) return res.status(503).json({ error: "La recherche musicale n'est pas configurée : ajoute RAPIDAPI_KEY dans Vercel." });
  try {
    const upstream = await fetch("https://audio-music-streaming.p.rapidapi.com/api/spotify_direct/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-rapidapi-host": "audio-music-streaming.p.rapidapi.com", "x-rapidapi-key": key },
      body: JSON.stringify({ query: q, limit: 20 })
    });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return res.status(upstream.status === 429 ? 429 : 502).json({ error: payload?.message || payload?.error || "Le catalogue musical est temporairement indisponible." });
    const tracks = collection(payload, "tracks").concat(collection(payload, "items")).map((item: RawItem) => normalize(item, "Titre")).filter((item: any) => item.id && item.title !== "Sans titre");
    const artists = collection(payload, "artists").map((item: RawItem) => normalize(item, "Artiste")).filter((item: any) => item.id);
    const albums = collection(payload, "albums").map((item: RawItem) => normalize(item, "Album")).filter((item: any) => item.id);
    const playlists = collection(payload, "playlists").map((item: RawItem) => normalize(item, "Playlist")).filter((item: any) => item.id);
    for (const track of tracks) {
      if (track.image) continue;
      const matchingArtist = artists.find((artist: any) => artist.image && track.subtitle.toLowerCase().includes(artist.title.toLowerCase()));
      if (matchingArtist) track.image = matchingArtist.image;
    }
    if (!tracks.length && !artists.length && !albums.length && !playlists.length) {
      const fallback = unwrap(payload).map((item: RawItem) => normalize(item, "Titre")).filter((item: any) => item.id && item.title !== "Sans titre");
      tracks.push(...fallback);
    }
    return res.status(200).json({ provider: "Catalogue musical via RapidAPI", results: { tracks, artists, albums, playlists } });
  } catch (error) {
    return res.status(502).json({ error: error instanceof Error ? error.message : "Impossible de joindre le catalogue musical." });
  }
}
