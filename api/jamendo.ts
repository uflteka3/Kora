// Catalogue Jamendo (titres complets). L'identifiant d'application n'est pas un secret.
const BASE = "https://api.jamendo.com/v3.0/";

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") return res.status(405).json({ error: "Méthode non autorisée." });
  const clientId = (globalThis as any).process?.env?.JAMENDO_CLIENT_ID || "db96b74c";
  const value = (name: string) => String(req.query[name] || "").trim().slice(0, 100);
  const id = value("id"), q = value("q"), tag = value("tag"), artist = value("artist"), album = value("album");

  const call = async (path: string, params: Record<string, string>) => {
    const url = new URL(BASE + path + "/");
    Object.entries({ client_id: clientId, format: "json", ...params }).forEach(([name, v]) => url.searchParams.set(name, v));
    const response = await fetch(url.toString());
    const body: any = await response.json();
    if (!response.ok || body?.headers?.status !== "success") throw new Error(body?.headers?.error_message || "Jamendo indisponible.");
    return body.results || [];
  };

  try {
    const audio = { audioformat: "mp32", limit: "20", imagesize: "400" };
    let tracks: any[] = [], artists: any[] = [], albums: any[] = [];
    if (id) tracks = await call("tracks", { ...audio, id });
    else if (album) tracks = await call("tracks", { ...audio, album_id: album, limit: "50" });
    else if (artist) {
      [tracks, albums] = await Promise.all([
        call("tracks", { ...audio, artist_id: artist, order: "popularity_total", limit: "30" }),
        call("albums", { artist_id: artist, limit: "20", imagesize: "400" })
      ]);
    } else if (q) {
      [tracks, artists] = await Promise.all([
        call("tracks", { ...audio, search: q, boost: "popularity_total" }),
        call("artists", { namesearch: q, limit: "6" })
      ]);
    } else tracks = await call("tracks", { ...audio, order: "popularity_month", ...(tag ? { tags: tag } : {}) });

    res.setHeader("Cache-Control", "s-maxage=900, stale-while-revalidate=3600");
    return res.status(200).json({ tracks, artists, albums });
  } catch (error) {
    return res.status(502).json({ error: error instanceof Error ? error.message : "Jamendo indisponible." });
  }
}
