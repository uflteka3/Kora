// Extraits officiels de 30 secondes. Les adresses des extraits expirent : on les redemande à la lecture.
const BASE = "https://api.deezer.com";

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") return res.status(405).json({ error: "Méthode non autorisée." });
  const q = String(req.query.q || "").trim().slice(0, 100);
  const artist = String(req.query.artist || "");
  const track = String(req.query.track || "");
  if ((artist && !/^\d+$/.test(artist)) || (track && !/^\d+$/.test(track))) return res.status(400).json({ error: "Demande invalide." });

  const path = track ? `/track/${track}`
    : artist ? `/artist/${artist}/top?limit=30`
    : q ? `/search?limit=25&q=${encodeURIComponent(q)}`
    : "/chart/0/tracks?limit=20";
  try {
    const response = await fetch(BASE + path);
    const body: any = await response.json();
    if (!response.ok || body?.error) throw new Error("Les extraits sont indisponibles pour le moment.");
    res.setHeader("Cache-Control", track ? "no-store" : "s-maxage=600");
    return res.status(200).json({ tracks: track ? [body] : body.data || [] });
  } catch (error) {
    return res.status(502).json({ error: error instanceof Error ? error.message : "Extraits indisponibles." });
  }
}
