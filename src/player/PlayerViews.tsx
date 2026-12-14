import { useState } from "react";
import { Cover, TrackList } from "../components";
import { Icon } from "../icons";
import { formatTime } from "../types";
import type { Player } from "./usePlayer";

type Props = { player: Player; liked: boolean; onLike: () => void };

export function MiniPlayer({ player, liked, onLike, onOpen }: Props & { onOpen: () => void }) {
  const { track, playing, time, duration } = player;
  if (!track) return null;
  return (
    <div className="mini">
      <button className="mini-main" onClick={onOpen} aria-label="Ouvrir le lecteur">
        <Cover src={track.image} seed={track.title} />
        <span><b>{track.title}</b><small>{track.source === "deezer" ? "Extrait · " : ""}{track.artist}</small></span>
      </button>
      <button className={liked ? "liked" : ""} onClick={onLike} aria-pressed={liked} aria-label="Favori"><Icon name="heart" size={20} filled={liked} /></button>
      <button className="side" onClick={player.previous} aria-label="Précédent"><Icon name="previous" size={18} /></button>
      <button onClick={player.toggle} aria-label={playing ? "Pause" : "Lire"}><Icon name={playing ? "pause" : "play"} size={24} /></button>
      <button onClick={player.next} aria-label="Suivant"><Icon name="next" size={18} /></button>
      <i style={{ width: `${duration ? (time / duration) * 100 : 0}%` }} />
    </div>
  );
}

function Progress({ player }: { player: Player }) {
  const { time, duration } = player;
  const percent = duration ? (time / duration) * 100 : 0;
  return (
    <input className="progress" type="range" min={0} max={duration || 1} step={1} value={Math.min(time, duration || 1)}
      style={{ background: `linear-gradient(90deg, var(--accent) ${percent}%, rgba(255,255,255,.2) ${percent}%)` }}
      onChange={(e) => player.seek(Number(e.target.value))} aria-label="Position dans le titre" />
  );
}

const SLEEP = [0, 15, 30, 60];

export function FullPlayer({ player, liked, onLike, onClose, sleep, onSleep }: Props & { onClose: () => void; sleep: number; onSleep: (minutes: number) => void }) {
  const [showQueue, setShowQueue] = useState(false);
  const { track, playing, time, duration } = player;
  if (!track) return null;
  const origin = { audius: "Audius", jamendo: "Jamendo", deezer: "Deezer", local: "" }[track.source];
  return (
    <div className="full" role="dialog" aria-label="Lecteur">
      {track.image && <img className="backdrop" src={track.image} alt="" />}
      <div className="full-inner">
        <header>
          <button onClick={onClose} aria-label="Fermer le lecteur"><Icon name="down" /></button>
          <span>{track.source === "deezer" ? "Extrait de 30 secondes" : "En écoute"}</span>
          <button onClick={() => setShowQueue((v) => !v)} aria-label="File d'attente"><Icon name="list" /></button>
        </header>

        {!showQueue && <div className={playing ? "artwork playing" : "artwork"}><Cover src={track.image} seed={track.title} /></div>}

        <div className="now">
          <span><h2>{track.title}</h2><p>{track.artist}</p></span>
          <button className={liked ? "liked" : ""} onClick={onLike} aria-pressed={liked} aria-label="Favori"><Icon name="heart" filled={liked} /></button>
        </div>
        {player.error && <p className="notice" role="alert">{player.error}</p>}

        {showQueue ? (
          <div className="queue">
            <TrackList tracks={player.queue} current={track} onPlay={player.jump} />
          </div>
        ) : (
          <>
            <Progress player={player} />
            <div className="times"><span>{formatTime(time)}</span><span>{formatTime(duration)}</span></div>
          </>
        )}

        <div className="controls">
          <button className={player.shuffle ? "on" : ""} onClick={player.toggleShuffle} aria-pressed={player.shuffle} aria-label="Aléatoire"><Icon name="shuffle" /></button>
          <button onClick={player.previous} aria-label="Précédent"><Icon name="previous" size={28} /></button>
          <button className="big" onClick={player.toggle} aria-label={playing ? "Pause" : "Lire"}><Icon name={playing ? "pause" : "play"} size={30} /></button>
          <button onClick={player.next} aria-label="Suivant"><Icon name="next" size={28} /></button>
          <button className={player.repeat ? "on" : ""} onClick={player.toggleRepeat} aria-pressed={player.repeat} aria-label="Répéter"><Icon name="repeat" /></button>
        </div>

        <footer>
          <button className={showQueue ? "pill on" : "pill"} onClick={() => setShowQueue((v) => !v)}>File d'attente</button>
          <button className={sleep ? "pill on" : "pill"} onClick={() => onSleep(SLEEP[(SLEEP.indexOf(sleep) + 1) % SLEEP.length])}>
            {sleep ? `Arrêt dans ${sleep} min` : "Minuteur"}
          </button>
          {track.url && origin && track.source !== "deezer" && <a className="pill" href={track.url} target="_blank" rel="noreferrer">Sur {origin}</a>}
        </footer>
      </div>
    </div>
  );
}

