import { useState, type ReactNode } from "react";
import { Icon } from "./icons";
import { SOURCE_LABEL, formatTime, trackKey, type Artist, type Track } from "./types";

// Pochette avec une image de remplacement colorée quand il n'y en a pas.
export function Cover({ src, seed, className = "" }: { src?: string; seed: string; className?: string }) {
  const [broken, setBroken] = useState("");
  const hue = [...seed].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 4;
  if (src && broken !== src) return <img className={`cover ${className}`} src={src} alt="" loading="lazy" onError={() => setBroken(src)} />;
  return <span className={`cover blank tone-${hue} ${className}`} aria-hidden="true"><Icon name="music" /></span>;
}

export function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <section className="section">
      <header>
        <h2>{title}</h2>
        {action && <button className="link" onClick={onAction}>{action}</button>}
      </header>
      {children}
    </section>
  );
}

type ListProps = {
  tracks: Track[];
  current?: Track;
  onPlay: (index: number) => void;
  onRemove?: (track: Track) => void;
  onArtist?: (track: Track) => void;
};

export function TrackList({ tracks, current, onPlay, onRemove, onArtist }: ListProps) {
  return (
    <ul className="tracks">
      {tracks.map((track, i) => (
        <li key={trackKey(track)} className={current && trackKey(current) === trackKey(track) ? "current" : ""}>
          <button className="track-main" onClick={() => onPlay(i)}>
            <Cover src={track.image} seed={track.title} />
            <span><b>{track.title}</b><small>{track.artist}</small></span>
          </button>
          {onArtist && track.artistId
            ? <button className="chip" onClick={() => onArtist(track)} aria-label={`Voir ${track.artist}`}><Icon name="user" size={16} /></button>
            : <span className="tag">{SOURCE_LABEL[track.source]}</span>}
          {onArtist && track.source === "deezer" && <span className="tag">Extrait</span>}
          <time>{track.duration ? formatTime(track.duration) : ""}</time>
          {onRemove && <button className="chip" onClick={() => onRemove(track)} aria-label={`Supprimer ${track.title}`}><Icon name="trash" size={16} /></button>}
        </li>
      ))}
    </ul>
  );
}

export function ArtistRow({ artists, onOpen }: { artists: Artist[]; onOpen: (artist: Artist) => void }) {
  return (
    <div className="scroller">
      {artists.map((artist) => (
        <button key={artist.id} className="artist-tile" onClick={() => onOpen(artist)}>
          <Cover src={artist.image} seed={artist.name} />
          <small>{artist.name}</small>
        </button>
      ))}
    </div>
  );
}

export function Shelf({ tracks, current, onPlay }: { tracks: Track[]; current?: Track; onPlay: (index: number) => void }) {
  return (
    <div className="scroller">
      {tracks.map((track, i) => (
        <button key={trackKey(track)} className={current && trackKey(current) === trackKey(track) ? "card current" : "card"} onClick={() => onPlay(i)}>
          <span className="art-wrap"><Cover src={track.image} seed={track.title} /><i><Icon name="play" size={18} /></i></span>
          <b>{track.title}</b><small>{track.artist}</small>
        </button>
      ))}
    </div>
  );
}
