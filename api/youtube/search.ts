// Recherche YouTube (clé gardée côté serveur). Quota par défaut : 100 recherches par jour.
export default async function handler(req: any, res: any) {
  if (req.method !== "GET") return res.status(405).json({ error: "Méthode non autorisée." });
  const q = String(req.query.q || "").trim().slice(0, 100);
  if (q.length < 2) return res.status(400).json({ error: "Saisis au moins deux caractères." });
  const key = (globalThis as any).process?.env?.YOUTUBE_API_KEY;
  if (!key) return res.status(503).json({ error: "YouTube n'est pas encore configuré : ajoute YOUTUBE_API_KEY dans Vercel puis redéploie." });
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  const params = { part: "snippet", type: "video", videoCategoryId: "10", videoEmbeddable: "true", maxResults: "20", q, key };
  Object.entries(params).forEach(([name, value]) => url.searchParams.set(name, value));
  try {
    const upstream = await fetch(url.toString());
    const body: any = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const quota = body?.error?.errors?.some((e: any) => String(e.reason).toLowerCase().includes("quota")) || upstream.status === 429;
      return res.status(quota ? 429 : 502).json({ error: quota ? "Quota YouTube du jour atteint. Réessaie demain." : "YouTube a refusé la recherche. Vérifie la clé API." });
    }
    const items = (body.items || []).filter((item: any) => item?.id?.videoId).map((item: any) => ({
      id: item.id.videoId,
      title: item.snippet?.title || "Sans titre",
      artist: String(item.snippet?.channelTitle || "").replace(/ - Topic$/, ""),
      image: item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.medium?.url || ""
    }));
    res.setHeader("Cache-Control", "s-maxage=21600, stale-while-revalidate=43200");
    return res.status(200).json({ items });
  } catch {
    return res.status(502).json({ error: "Impossible de joindre YouTube." });
  }
}
