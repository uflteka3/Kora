import { useLayoutEffect, useState } from "react";
import { Cover, TrackList } from "../components";
import { Icon } from "../icons";
import { formatTime } from "../types";
import type { Player } from "./usePlayer";

type Props = { player: Player; liked: boolean; onLike: () => void };

export function MiniPlayer({ player, onOpen }: { player: Player; onOpen: () => void }) {
  const { track, playing, time, duration } = player;
  if (!track) return null;
  return (
    <div className="mini">
      <button className="mini-main" onClick={onOpen} aria-label="Ouvrir le lecteur">
        <Cover src={track.image} seed={track.title} />
        <span><b>{track.title}</b><small>{track.artist}</small></span>
      </button>
      <button onClick={player.previous} aria-label="Précédent"><Icon name="previous" size={18} /></button>
      {track.source !== "spotify" && <button onClick={player.toggle} aria-label={playing ? "Pause" : "Lire"}><Icon name={playing ? "pause" : "play"} size={20} /></button>}
      <button onClick={player.next} aria-label="Suivant"><Icon name="next" size={18} /></button>
      <i style={{ width: `${duration ? (time / duration) * 100 : 0}%` }} />
    </div>
  );
}

// Barres décoratives, propres à chaque titre, qui se colorent avec la lecture.
function Wave({ seed, progress }: { seed: string; progress: number }) {
  let n = [...seed].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7);
  return (
    <div className="wave" aria-hidden="true">
      {Array.from({ length: 48 }, (_, i) => {
        n = (n * 137 + 29) % 9973;
        return <i key={i} className={i / 48 < progress ? "done" : ""} style={{ height: `${18 + (n % 82)}%` }} />;
      })}
    </div>
  );
}

export function FullPlayer({ player, liked, onLike, onClose }: Props & { onClose: () => void }) {
  const [showQueue, setShowQueue] = useState(false);
  const { track, playing, time, duration } = player;
  if (!track) return null;
  const video = track.source === "youtube";
  return (
    <div className="full" role="dialog" aria-label="Lecteur">
      <div className="full-inner">
        <header>
          <button onClick={onClose} aria-label="Fermer le lecteur"><Icon name="down" /></button>
          <span>{video ? "Lecture vidéo" : track.source === "spotify" ? "Spotify" : "Lecture audio"}</span>
          <button onClick={() => setShowQueue((v) => !v)} aria-label="File d'attente"><Icon name="list" /></button>
        </header>

        {showQueue && !video ? null : (
          video ? <div className="video-slot" id="video-slot" />
          : track.source === "spotify"
            ? <iframe className="spotify" title="Lecteur Spotify" src={`https://open.spotify.com/embed/track/${encodeURIComponent(track.id)}?theme=0`} allow="autoplay; encrypted-media" />
            : <div className="art"><Cover src={track.image} seed={track.title} /></div>
        )}

        <div className="now">
          <span><h2>{track.title}</h2><p>{track.artist}</p></span>
          <button className={liked ? "liked" : ""} onClick={onLike} aria-pressed={liked} aria-label="Favori"><Icon name="heart" filled={liked} /></button>
        </div>
        {player.error && <p className="notice" role="alert">{player.error}</p>}

        {showQueue ? (
          <div className="queue">
            <TrackList tracks={player.queue} current={track} onPlay={player.jump} />
          </div>
        ) : track.source !== "spotify" && (
          <>
            {!video && <Wave seed={track.title} progress={duration ? time / duration : 0} />}
            <input type="range" min={0} max={duration || 1} step={1} value={Math.min(time, duration || 1)}
              onChange={(e) => player.seek(Number(e.target.value))} aria-label="Position dans le titre" />
            <div className="times"><span>{formatTime(time)}</span><span>{formatTime(duration)}</span></div>
          </>
        )}

        <div className="controls">
          <button className={player.shuffle ? "on" : ""} onClick={player.toggleShuffle} aria-pressed={player.shuffle} aria-label="Aléatoire"><Icon name="shuffle" /></button>
          <button onClick={player.previous} aria-label="Précédent"><Icon name="previous" size={28} /></button>
          <button className="big" disabled={track.source === "spotify"} onClick={player.toggle} aria-label={playing ? "Pause" : "Lire"}><Icon name={playing ? "pause" : "play"} size={30} /></button>
          <button onClick={player.next} aria-label="Suivant"><Icon name="next" size={28} /></button>
          <button className={player.repeat ? "on" : ""} onClick={player.toggleRepeat} aria-pressed={player.repeat} aria-label="Répéter"><Icon name="repeat" /></button>
        </div>

        <footer>
          <button className={showQueue ? "pill on" : "pill"} onClick={() => setShowQueue((v) => !v)}>File d'attente</button>
          {track.url && <a className="pill" href={track.url} target="_blank" rel="noreferrer">Page d'origine</a>}
        </footer>
      </div>
    </div>
  );
}

// Un seul lecteur YouTube, toujours visible (200 × 200 minimum) : dans le grand lecteur ou en vignette.
export function VideoDock({ player, expanded }: { player: Player; expanded: boolean }) {
  const active = player.track?.source === "youtube";
  const [box, setBox] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const slot = expanded ? document.getElementById("video-slot") : null;
      const rect = slot?.getBoundingClientRect();
      setBox(rect ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height } : null);
    };
    measure();
    window.addEventListener("resize", measure);
    document.addEventListener("scroll", measure, true);
    return () => { window.removeEventListener("resize", measure); document.removeEventListener("scroll", measure, true); };
  }, [expanded, player.track, player.error]);
  return (
    <div ref={player.youtubeHost} className={`video-dock${active ? "" : " off"}${box ? " in-player" : ""}`}
      style={box && active ? box : undefined} />
  );
}
